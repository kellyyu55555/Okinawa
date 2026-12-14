import json, math, heapq, sys
import os as _os
OV=_os.environ.get("OV","/tmp/ov"); BK=_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
import numpy as np, pyarrow.parquet as pq
from shapely import wkb, box as sbox, clip_by_rect
from shapely.geometry import LineString, Polygon, MultiPolygon, MultiLineString, GeometryCollection
specs=json.load(open(OV+'/specs.json'))
REG={'ish':(124.0,24.2,124.4,24.66),'oki':(127.55,26.1,128.15,26.8)}
def region(lon,lat): return 'ish' if lon<126 else 'oki'
def load(f, keep):
    t=pq.read_table(f,columns=['geometry','bbox','subtype','class']).to_pylist()
    out=[]
    for r in t:
        b=r['bbox']
        if not any(b['xmax']>=x0 and b['xmin']<=x1 and b['ymax']>=y0 and b['ymin']<=y1 for x0,y0,x1,y1 in REG.values()): continue
        if not keep(r['subtype'],r['class']): continue
        out.append((r['subtype'],r['class'],wkb.loads(r['geometry'])))
    return out
print('loading',flush=True)
LAND=load(OV+'/land.parquet',lambda s,c: s in('land','forest','sand','grass') and c in('land','islet','wood','forest','beach','grassland'))
LU=load(OV+'/landuse.parquet',lambda s,c: c in('park','golf_course','nature_reserve','grass','cemetery'))
WAT=load(OV+'/water.parquet',lambda s,c: s in('water','pond','reservoir','river','lake','lagoon') )
SEG=load(OV+'/seg.parquet',lambda s,c: s=='road')
print(len(LAND),len(LU),len(WAT),len(SEG),flush=True)
DRIVE={'motorway':80,'trunk':60,'primary':50,'secondary':45,'tertiary':40,'unclassified':30,'residential':25,'living_street':15,'service':15,'track':10,'unknown':20}
# ---------- graph ----------
graphs={}
def key(x,y): return (round(x,6),round(y,6))
def build(walk):
    G={'ish':{},'oki':{}}
    for s,c,g in SEG:
        sp = 5 if walk else DRIVE.get(c)
        if sp is None: continue
        if walk and c in ('motorway','trunk'): continue
        lines = g.geoms if isinstance(g,MultiLineString) else [g]
        for ln in lines:
            cs=list(ln.coords)
            rg=region(*cs[0]); A=G[rg]
            for (x1,y1),(x2,y2) in zip(cs,cs[1:]):
                d=math.hypot((x2-x1)*math.cos(math.radians(y1))*111.32,(y2-y1)*111.32)
                t=d/sp; a=key(x1,y1); b=key(x2,y2)
                A.setdefault(a,[]).append((b,t)); A.setdefault(b,[]).append((a,t))
    out={}
    for rg,A in G.items():
        ks=list(A.keys()); arr=np.array(ks) if ks else np.zeros((0,2))
        out[rg]=(A,ks,arr)
    return out
def comp_filter(A,ks):
    # largest connected component so snapping avoids isolated bits
    seen={};best=None
    for s in ks:
        if s in seen: continue
        comp=[s];seen[s]=1;st=[s]
        while st:
            u=st.pop()
            for v,_ in A[u]:
                if v not in seen: seen[v]=1;comp.append(v);st.append(v)
        if best is None or len(comp)>len(best): best=comp
    return set(best)
print('graph',flush=True)
GD=build(False); GW=build(True)
for G in (GD,GW):
    for rg in G:
        A,ks,arr=G[rg]; big=comp_filter(A,ks); ks2=[k for k in ks if k in big]; G[rg]=(A,ks2,np.array(ks2))
def snap(G,lon,lat):
    A,ks,arr=G[region(lon,lat)]
    d=((arr[:,0]-lon)*math.cos(math.radians(lat)))**2+(arr[:,1]-lat)**2
    return ks[int(d.argmin())]
def route(G,a,b):
    A=G[region(*a)][0]; s=snap(G,*a); t=snap(G,*b)
    dist={s:0};prev={};pq_=[(0,s)]
    while pq_:
        d,u=heapq.heappop(pq_)
        if u==t: break
        if d>dist.get(u,1e9): continue
        for v,w in A[u]:
            nd=d+w
            if nd<dist.get(v,1e9): dist[v]=nd;prev[v]=u;heapq.heappush(pq_,(nd,v))
    if t not in dist: return None,None
    path=[t]
    while path[-1]!=s: path.append(prev[path[-1]])
    path.reverse()
    return [a]+path+[b], dist[t]*60
# ---------- drawing ----------
def proj(P):
    cx,cy,s,k,w,h=P['cx'],P['cy'],P['s'],P['k'],P['w'],P['h']
    return lambda lon,lat:(w/2+(lon*k-cx)*s, h/2-(lat-cy)*s)
def bboxll(P):
    cx,cy,s,k,w,h=P['cx'],P['cy'],P['s'],P['k'],P['w'],P['h']
    lon0=(cx-w/2/s)/k; lon1=(cx+w/2/s)/k; lat1=cy+h/2/s; lat0=cy-h/2/s
    m=0.08*(lon1-lon0)
    return lon0-m,lat0-m,lon1+m,lat1+m
def pathd(geom,f,tol):
    out=[]
    def ring(cs,close):
        pts=[f(x,y) for x,y in cs]
        if len(pts)>2:
            ls=LineString(pts).simplify(tol); pts=list(ls.coords)
        if len(pts)<2: return
        out.append("M"+"L".join(f"{x:.2f},{y:.2f}" for x,y in pts)+("Z" if close else ""))
    def g_(g):
        if g.is_empty: return
        if isinstance(g,Polygon):
            ring(g.exterior.coords,True)
            for r in g.interiors: ring(r.coords,True)
        elif isinstance(g,LineString): ring(g.coords,False)
        elif hasattr(g,'geoms'):
            for x in g.geoms: g_(x)
    g_(geom); return "".join(out)
RCLS=[('motorway',1),('trunk',1),('primary',0),('secondary',0),('tertiary',0),('unclassified',0),('residential',0),('living_street',0),('service',0)]
def base_svg(P):
    f=proj(P); x0,y0,x1,y1=bboxll(P); kmmm=111.32/P['s']; tol=0.12
    def clip(g): 
        try: return clip_by_rect(g,x0,y0,x1,y1)
        except Exception: return g.intersection(sbox(x0,y0,x1,y1))
    def inb(g): b=g.bounds; return b[2]>=x0 and b[0]<=x1 and b[3]>=y0 and b[1]<=y1
    parts=[f'<rect class="g-water" width="{P["w"]}" height="{P["h"]}"/>']
    land="".join(pathd(clip(g),f,tol) for s,c,g in LAND if c in('land','islet') and inb(g))
    parts.append(f'<path class="g-land" fill-rule="evenodd" d="{land}"/>')
    green="".join(pathd(clip(g),f,tol) for s,c,g in LAND if c in('wood','forest','grassland') and inb(g) and (g.area>2e-6 or kmmm<0.1))
    parts.append(f'<path class="g-green" style="opacity:.55" d="{green}"/>')
    sand="".join(pathd(clip(g),f,tol) for s,c,g in LAND if c=='beach' and inb(g))
    parts.append(f'<path class="g-sand" d="{sand}"/>')
    park="".join(pathd(clip(g),f,tol) for s,c,g in LU if inb(g) and (g.area>1e-6 or kmmm<0.1))
    parts.append(f'<path class="g-green" d="{park}"/>')
    wat="".join(pathd(clip(g),f,tol) for s,c,g in WAT if g.geom_type in('Polygon','MultiPolygon') and inb(g))
    parts.append(f'<path class="g-water" d="{wat}"/>')
    # roads by zoom
    if kmmm>0.25: show={'motorway','trunk','primary','secondary'}
    elif kmmm>0.08: show={'motorway','trunk','primary','secondary','tertiary'}
    else: show={'motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street','service'}
    W={'motorway':1.3,'trunk':1.2,'primary':1.0,'secondary':.9,'tertiary':.75,'unclassified':.55,'residential':.55,'living_street':.45,'service':.4}
    if kmmm>0.25: W={k:v*.7 for k,v in W.items()}
    groups={}
    for s,c,g in SEG:
        if c not in show or not inb(g): continue
        d=pathd(clip(g),f,0.08)
        if d: groups.setdefault(c,[]).append(d)
    order=['service','living_street','residential','unclassified','tertiary','secondary','primary','trunk','motorway']
    for c in order:
        if c in groups:
            hi=1 if c in('motorway','trunk') else 0
            parts.append(f'<path class="g-c{hi}" style="stroke-width:{W[c]+.35:.2f}" d="{"".join(groups[c])}"/>')
    for c in order:
        if c in groups:
            hi=1 if c in('motorway','trunk') else 0
            parts.append(f'<path class="g-r{hi}" style="stroke-width:{W[c]:.2f}" d="{"".join(groups[c])}"/>')
    return "".join(parts)
out={}; legs={}
for sp in specs:
    pl=sp['places']
    rts={}
    for a,b,m in sp['segs']:
        if m=='ship': continue
        G=GW if m=='walk' else GD
        A=(pl[a][1],pl[a][0]); B=(pl[b][1],pl[b][0])
        pts,mins=route(G,A,B)
        if pts: rts[(a,b)]=pts; legs[f"{sp['k']} {a}->{b}"]=round(mins)
    for i,P in enumerate(sp['panels']):
        f=proj(P)
        out[f"{sp['k']}#{i}"]={'base':base_svg(P),'routes':{f"{a}|{b}":pathd(LineString(pts),f,0.1) for (a,b),pts in rts.items()}}
        print(sp['k'],i,len(out[f"{sp['k']}#{i}"]['base'])//1024,'KB',flush=True)
json.dump(out,open(BK+'/gmaps.json','w'))
json.dump(legs,open(OV+'/legs.json','w'),ensure_ascii=False,indent=0)
print('done')
