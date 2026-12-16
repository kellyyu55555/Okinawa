# 每個地點一個 QR code：掃了直接在 Google 地圖打開那個地點（大字版「地點卡」用）
import json, os, sys, urllib.parse
import importlib.util
_sp = importlib.util.spec_from_file_location("bkqr", os.path.join(os.path.dirname(os.path.abspath(__file__)), "qr.py"))
_m = importlib.util.module_from_spec(_sp); _sp.loader.exec_module(_m)
Q, svg, BK = _m.Q, _m.svg, _m.BK
out = {}
for k, q in Q.items():
    u = "https://www.google.com/maps/search/?" + urllib.parse.urlencode({"api": "1", "query": q})
    out[k] = {"url": u, "svg": svg(u)}
json.dump(out, open(BK + "/gqr_places.json", "w"), ensure_ascii=False)
print(len(out), "個地點")
