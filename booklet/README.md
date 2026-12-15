# A5 可印刷旅遊手冊

`okinawa-booklet-a5.pdf` 是用 `../trip.html` 裡的行程、航班、住宿、交通、訂位、優惠券、日語和行李清單自動產生的 A5（148×210 mm）手冊。

## 訂位確認號碼
這個 repo 是公開的，所以確認號碼和訂位名不放在 `trip.html`。把它們寫在 `booklet/private.json`（已 gitignore），格式：`[{"match":"店名關鍵字","text":"確認號碼 …"}]`，產生的 PDF 才會印出來。產生的 PDF 也不提交到 repo。

## 重新產生
行程改了之後，在 repo 根目錄執行：

```
node booklet/build.mjs
```

需要 Node 18+ 和 Playwright（Chromium）。字型（粉圓 Huninn、Kalam）會從 Google Fonts 下載只含用到字元的子集，存到 `booklet/fonts/`（不提交到 repo）；離線時會沿用本機舊的子集。

注意：App 裡大家同步修改的行程存在雲端資料庫，不在 `trip.html`；手冊只用 `trip.html` 內建的預設行程。

## 版面
全部資料依每天分類：每天依序是「時間表｜路線地圖」「方案與怎麼選｜當天資訊（天氣、三餐、訂位、車程、今晚要確認）」，部分天再加景點攻略或備用行程。時間表都排在左頁，翻開就能和地圖對照。最後是行李、緊急聯絡、地址電話、優惠券、必買、日語和 2 頁旅行筆記。

## 列印
- 一般 A5 紙：直接以「實際大小 / 100%」列印 `okinawa-booklet-a5.pdf`。
- A4 騎馬釘：`python3 booklet/impose.py booklet/okinawa-booklet-a5.pdf 輸出.pdf` 會拼成 A4 橫向小冊子；用 A4 橫向、雙面、**長邊翻頁**列印，整疊對折、中間釘起來。列印版用白色底：`WHITE=1 node booklet/build.mjs` 再拼版。

## 每日路線地圖（Google 地圖風格）
- 底圖（道路、陸地、水域、綠地）和路線資料來自 Overture Maps（含 © OpenStreetMap contributors），路線在道路網上自己計算最短路徑，結果存在 `booklet/gmaps.json`；每天的 Google 地圖導航 QR code 存在 `booklet/gqr.json`。
- 行程地點有變動時重新產生：`booklet/gmaps/fetch.py` 下載資料（存到 `$OV`，預設 `/tmp/ov`），匯出 specs 後跑 `gmaps.py`、`qr.py`。
- 地點座標在 `booklet/maps.mjs` 的 `PLACES`；太近的地點會用引線分開標示。
- 想改回舊的插畫地圖：`GMAP=0 node booklet/build.mjs`。
- 景點攻略在 `booklet/spots.mjs`；可放自己的照片 `booklet/naminoue.jpg`（已 gitignore，不會提交）。
