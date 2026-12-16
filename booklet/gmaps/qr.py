import json, urllib.parse, qrcode, qrcode.image.svg, io
import os as _os
OV=_os.environ.get("OV","/tmp/ov"); BK=_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
Q={"ishAir":"新石垣空港","toyoko":"東横INN沖縄石垣島","market":"石垣市公設市場","port":"石垣港離島ターミナル","ushigaki":"YAKINIKU USHIGAKI 石垣島","mirais":"石垣市大川314","kabira":"川平湾","tamatori":"玉取崎展望台","yaima":"石垣やいま村","cave":"石垣島鍾乳洞","seaside":"石垣シーサイドホテル","maxvalu":"マックスバリュ八重山店","adan":"島料理居酒屋 あだん亭","sana":"サンエー石垣シティ","shunya":"旬家ばんちゃん","nahaAir":"那覇空港","omo5":"OMO5沖縄那覇","naminoue":"波上宮","ushi":"琉球の牛 国際通り店","kokusai":"国際通り","potama":"ポークたまごおにぎり本店","daruma":"西来院 達磨寺","izumo":"出雲大社沖縄分社","uni":"食事処 錦屋 今帰仁村古宇利296","otower":"古宇利オーシャンタワー","sbux":"スターバックス 名護店","genki":"もとぶ元気村","murasaki":"体験王国むら咲むら","parco":"サンエー浦添西海岸パルコシティ","taketomi":"竹富港"}
def url(seq,mode="driving"):
    p={"api":"1","origin":Q[seq[0]],"destination":Q[seq[-1]],"travelmode":mode}
    if len(seq)>2: p["waypoints"]="|".join(Q[k] for k in seq[1:-1])
    return "https://www.google.com/maps/dir/?"+urllib.parse.urlencode(p)
def svg(u):
    img=qrcode.make(u,image_factory=qrcode.image.svg.SvgPathImage,box_size=10,border=1)
    b=io.BytesIO();img.save(b);s=b.getvalue().decode()
    return s[s.index("<svg"):]
if __name__=='__main__':
    specs=json.load(open(OV+'/specs.json'))
    out={}
    for sp in specs:
        seq=sp['seq']; pl=sp['places']
        parts=[[seq[0]]]
        for k in seq[1:]:
            if abs(pl[k][0]-pl[parts[-1][-1]][0])>1: parts.append([k])
            else: parts[-1].append(k)
        if len(parts)>1 and parts[1][0]!='nahaAir': parts[1].insert(0,'nahaAir'); sp['names'].setdefault('nahaAir','那霸機場')
        items=[]
        for p in parts:
            if len(p)<2: continue
            u=url(p, "walking" if sp['k']=="12/18" and False else "driving")
            items.append({"label":f"{sp['names'][p[0]]} → {sp['names'][p[-1]]}","url":u,"svg":svg(u)})
        out[sp['k']]=items
    json.dump(out,open(BK+'/gqr.json','w'),ensure_ascii=False)
    for k,v in out.items(): print(k,[ (i['label'],len(i['url'])) for i in v])
