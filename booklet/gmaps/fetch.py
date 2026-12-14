import sys, re, io, json, requests, pyarrow.parquet as pq, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
BASE="https://overturemaps-us-west-2.s3.amazonaws.com/"
S=requests.Session()
class RF(io.RawIOBase):
    def __init__(s,url,size): s.url=url;s.size=size;s.pos=0;s.cache={}
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0):
        s.pos = o if w==0 else (s.pos+o if w==1 else s.size+o); return s.pos
    def readinto(s,b):
        n=min(len(b), s.size-s.pos)
        if n<=0: return 0
        r=S.get(s.url,headers={"Range":f"bytes={s.pos}-{s.pos+n-1}"},timeout=120); d=r.content
        b[:len(d)]=d; s.pos+=len(d); return len(d)
def keys(prefix):
    t=S.get(BASE,params={"list-type":"2","prefix":prefix}).text
    return re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',t)
BOXES=json.loads(sys.argv[3])
def hit(rg,meta,names):
    st={}
    for c in range(rg.num_columns):
        col=rg.column(c); p=col.path_in_schema
        if p in ("bbox.xmin","bbox.xmax","bbox.ymin","bbox.ymax") and col.statistics and col.statistics.has_min_max:
            st[p]=(col.statistics.min,col.statistics.max)
    if len(st)<4: return False
    for (x0,y0,x1,y1) in BOXES:
        if st["bbox.xmin"][0]<=x1 and st["bbox.xmax"][1]>=x0 and st["bbox.ymin"][0]<=y1 and st["bbox.ymax"][1]>=y0: return True
    return False
def proc(ks):
    k,size=ks; f=pq.ParquetFile(io.BufferedReader(RF(BASE+k,int(size)),buffer_size=1<<20))
    md=f.metadata; rgs=[i for i in range(md.num_row_groups) if hit(md.row_group(i),md,None)]
    if not rgs: return None
    cols=[c for c in sys.argv[4].split(",")]
    t=f.read_row_groups(rgs,columns=cols)
    return t
prefix=sys.argv[1]; out=sys.argv[2]
ks=keys(prefix); print(len(ks),"files",flush=True)
tabs=[]
with ThreadPoolExecutor(16) as ex:
    for i,t in enumerate(ex.map(proc,ks)):
        if t is not None: tabs.append(t); print("hit",i,t.num_rows,flush=True)
t=pa.concat_tables(tabs) if tabs else None
if t is not None: pq.write_table(t,out); print("rows",t.num_rows)
