# A5 可印刷旅遊手冊

`okinawa-booklet-a5.pdf` 是用 `../trip.html` 裡的行程、航班、住宿、交通、訂位、優惠券、日語和行李清單自動產生的 A5（148×210 mm）手冊。

## 訂位確認號碼
這個 repo 是公開的，所以確認號碼和訂位名不放在 `trip.html`。把它們寫在 `booklet/private.json`（已 gitignore），格式：`[{"match":"店名關鍵字","text":"確認號碼 …"}]`，產生的 PDF 才會印出來。產生的 PDF 也不提交到 repo。

## 重新產生
行程改了之後，在 repo 根目錄執行：

```
node booklet/build.mjs
```

需要 Node 18+ 和 Playwright（Chromium）。字型（粉圓 Huninn、Kalam）會從 Google Fonts 下載只含用到字元的子集，存到 `booklet/fonts/`（不提交到 repo）；離線時會沿用本機舊的子集。最後放 1 頁「旅行筆記」（`MAX_MEMO` 可調）。

注意：App 裡大家同步修改的行程存在雲端資料庫，不在 `trip.html`；手冊只用 `trip.html` 內建的預設行程。

## 列印
- 一般 A5 紙：直接以「實際大小 / 100%」列印。
- 用 A4 紙做成對折小冊子：在 Adobe Reader 列印選「小冊子（Booklet）」、雙面、短邊翻轉，印完對折、中間釘起來即可。
- 送印刷廠：檔案沒有出血，背景是滿版米色，建議跟店家說「A5、無出血、可裁切 2mm 內」或選白邊印刷。

## 每日路線地圖

每天行程後面會加一頁路線示意圖，程式在 `booklet/maps.mjs`：

- `PLACES`：各地點的約略座標（用名稱／地址關鍵字比對行程），新增地點時在這裡加一筆。
- `DAYS`：每天要畫哪幾張圖、框住哪些地點、哪張是市區放大圖。
- 海岸線資料 `booklet/land.json` 取自 OpenStreetMap（© OpenStreetMap contributors，ODbL，經 geo-maps countries-land-100m 簡化）。
- 路線是直線連接，只表示順序，不是實際道路。
