// 每日路線示意圖：每天行程後面一頁
// 海岸線：booklet/land.json（© OpenStreetMap contributors，ODbL；來源 geo-maps countries-land-100m）
// 地點座標是約略位置，路線用直線連接，只表示順序和方向，不是實際道路。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const GMAP = process.env.GMAP != "0" ? JSON.parse(fs.readFileSync(path.join(here, "gmaps.json"), "utf8")) : null;
const GQP = fs.existsSync(path.join(here, "gqr_places.json")) ? JSON.parse(fs.readFileSync(path.join(here, "gqr_places.json"), "utf8")) : {};
const GQR = GMAP ? JSON.parse(fs.readFileSync(path.join(here, "gqr.json"), "utf8")) : null;
const LAND = JSON.parse(fs.readFileSync(path.join(here, "land.json"), "utf8")).rings;
const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* 地點：re 比對行程的名稱＋地址；ll = [緯度, 經度]；side = 標籤放哪一邊；approx = 位置約略 */
export const PLACES = {
  ishAir: { re: /新石垣空港|NH1770|IT736/, ll: [24.3966, 124.2449], label: "新石垣機場", side: "r" },
  toyoko: { re: /東橫INN/, ll: [24.3368, 124.1520], label: "東橫INN", side: "l" },
  market: { re: /公設市場/, ll: [24.3407, 124.1573], label: "公設市場", side: "l" },
  port: { re: /離島碼頭|離島ターミナル/, ll: [24.3363, 124.1566], label: process.env.BIG == "1" ? "離島碼頭→竹富島" : "石垣港離島碼頭（搭船往竹富島）", side: "b" },
  ushigaki: { re: /USHIGAKI/, ll: [24.3418, 124.1598], label: "USHIGAKI", side: "r", approx: true },
  mirais: { re: /Mirais|314 Okawa/, ll: [24.3443, 124.1556], label: "Mirais 租車", side: "l" },
  adan: { re: /あだん亭/, ll: [24.3420, 124.1598], label: "あだん亭", side: "b" },
  maxvalu: { re: /MaxValu|マックスバリュ/, ll: [24.3418, 124.1708], label: "MaxValu", side: "r" },
  kabira: { re: /川平灣/, ll: [24.4555, 124.1445], label: "川平灣", side: "t" },
  seaside: { re: /Seaside|海景飯店/, ll: [24.4478, 124.1262], label: "石垣海景飯店", side: "l" },
  art: { re: /藝術飯店|Art Hotel/, ll: [24.3431, 124.1611], label: "藝術飯店", side: "r" },
  tamatori: { re: /玉取崎/, ll: [24.4885, 124.2770], label: "玉取崎展望台", side: "l" },
  yaima: { re: /八重山村|Yaima/, ll: [24.3876, 124.1318], label: "八重山村", side: "l" },
  cave: { re: /鐘乳洞|鍾乳洞/, ll: [24.3555, 124.1680], label: "鐘乳洞", side: "r" },
  sana: { re: /サンエー|San-A|真榮里/, ll: [24.3450, 124.1745], label: "San-A 石垣シティ", side: "r" },
  shunya: { re: /旬家/, ll: [24.3405, 124.1560], label: "旬家", side: "l", approx: true },
  zanpa: { re: /殘波岬/, ll: [26.4405, 127.7135], label: "殘波岬", side: "l" },
  nahaAir: { re: /那霸機場|NH1770|MM92/, ll: [26.2063, 127.6513], label: "那霸機場", side: "b" },
  omo5: { re: /OMO5/, ll: [26.2165, 127.6772], label: "OMO5", side: "l" },
  naminoue: { re: /波上宮/, ll: [26.2213, 127.6710], label: "波上宮", side: "l" },
  ushi: { re: /琉球之牛/, ll: [26.2148, 127.6858], label: "琉球之牛", side: "b" },
  kokusai: { re: /國際通/, ll: [26.2162, 127.6895], label: "國際通", side: "r" },
  potama: { re: /牧志|Potama|ポークたまご/, ll: [26.2140, 127.6905], label: "Potama", side: "b" },
  daruma: { re: /達摩寺|達磨/, ll: [26.2152, 127.7230], label: "達摩寺", side: "r" },
  izumo: { re: /出雲大社/, ll: [26.2370, 127.7005], label: "出雲大社", side: "r" },
  uni: { re: /しらさ/, ll: [26.6984, 128.0268], label: "白沙食堂（海膽蓋飯）", side: "r" },
  otower: { re: /海洋塔|オーシャンタワー/, ll: [26.7004, 128.0242], label: "古宇利島海洋塔", side: "l" },
  sbux: { re: /星巴克/, ll: [26.5935, 127.9735], label: "星巴克 名護", side: "r" },
  murasaki: { re: /むら咲むら/, ll: [26.4010, 127.7240], label: "村咲村", side: "l" },
  parco: { re: /PARCO/, ll: [26.2525, 127.7045], label: "PARCO CITY", side: "l" },
  taketomi: { ll: [24.3275, 124.0880], label: "竹富島", side: "t" },
  hamajima: { ll: [24.2755, 124.0405], label: "幻影島", side: "b" },
};

/* 每天的地圖設定：panels 由上到下；fit = 這張圖要框住的地點；inset = 另一張放大圖（主圖畫成虛線框） */
const DAYS = {
  "12/18": {
    panels: [
      { title: "石垣島南部・竹富島", h: 60, fit: ["ishAir", "toyoko", "taketomi", "hamajima"], inset: 1, sb: "bl" },
      { title: "石垣市區（放大）", h: 34, fit: ["toyoko", "market", "port", "ushigaki"], pad: 0.3, plain: true },
    ],
    extra: [{ from: "port", to: "taketomi", mode: "ship" }],
  },
  "12/19": {
    panels: [
      { title: "石垣島自駕路線", h: 66, fit: ["kabira", "tamatori", "yaima", "cave", "toyoko", "seaside"], inset: 1 },
      { title: "石垣市區（放大）", h: 30, fit: ["toyoko", "mirais", "adan", "maxvalu"], pad: 0.25, plain: true },
    ],
  },
  "12/20": {
    panels: [
      { title: "石垣島：川平 → 市區 → 機場", h: 50, fit: ["seaside", "sana", "ishAir"], pad: 0.16 },
      { title: "那霸：機場 → OMO5 → 波上宮 → 國際通", h: 48, fit: ["nahaAir", "omo5", "naminoue", "kokusai"], pad: 0.2, plain: true },
    ],
    extra: [{ from: "nahaAir", to: "omo5", mode: "car" }],
    flight: "石垣 → 那霸 搭飛機約 1 小時",
  },
  "12/21": {
    start: "omo5",
    panels: [
      { title: "沖繩本島包車路線", h: 60, fit: ["omo5", "uni", "otower", "sbux", "murasaki", "parco"], inset: 1 },
      { title: "那霸市區（放大）", h: 33, fit: ["omo5", "potama", "daruma", "izumo", "parco"], pad: 0.25 },
    ],
  },
  "12/22": {
    start: "omo5",
    panels: [{ title: "那霸：OMO5 → 機場", h: 50, fit: ["omo5", "nahaAir"], pad: 0.5, plain: true }],
    flight: "那霸機場 → 桃園",
  },
};

const W = 128; // mm
if (process.env.GMAP != "0") {
  // Google 版：每天一張完整路線圖，不放市區放大圖（12/20 石垣、那霸兩個島各一張）
  DAYS["12/18"].panels = [{ title: "DAY 1 路線：機場 → 市區 → 竹富島", h: 104, fit: ["ishAir", "toyoko", "taketomi"], pad: 0.14 }];
  DAYS["12/19"].panels = [{ title: "DAY 2 路線：石垣島自駕", h: 96, fit: ["kabira", "yaima", "cave", "toyoko", "seaside", "maxvalu"], pad: 0.12 }];
  DAYS["12/20"].panels = [{ title: "石垣島：川平 → 旬家 → 機場", h: 46, fit: ["seaside", "ishAir", "shunya"], pad: 0.2 }, { title: "那霸：機場 → OMO5 → 波上宮 → 國際通", h: 42, fit: ["nahaAir", "omo5", "naminoue", "kokusai"], pad: 0.3 }];
  DAYS["12/21"].panels = [{ title: "DAY 4 路線：沖繩本島包車", h: 100, fit: ["potama", "uni", "otower", "sbux", "murasaki", "parco", "daruma"], pad: 0.1 }];
  DAYS["12/22"].panels = [{ title: "DAY 5 路線：OMO5 → 那霸機場", h: 90, fit: ["omo5", "nahaAir"], pad: 0.6 }];
}
const findPlace = s => Object.keys(PLACES).find(k => PLACES[k].re && PLACES[k].re.test(`${s.n} ${s.a || ""}`));
const modeOf = tr => /步行/.test(tr || "") && !/計程車|開車|車程/.test(tr || "") ? "walk" : /船/.test(tr || "") ? "ship" : "car";

/* 經緯度 → 這張圖的 mm 座標（等距圓柱投影，經度乘 cos(緯度)） */
function frame(keys, w, h, pad = 0.12) {
  const pts = keys.map(k => PLACES[k].ll);
  const lat0 = pts.reduce((a, p) => a + p[0], 0) / pts.length, k = Math.cos(lat0 * Math.PI / 180);
  let x0 = Math.min(...pts.map(p => p[1] * k)), x1 = Math.max(...pts.map(p => p[1] * k));
  let y0 = Math.min(...pts.map(p => p[0])), y1 = Math.max(...pts.map(p => p[0]));
  const dx = (x1 - x0) || 0.01, dy = (y1 - y0) || 0.01;
  x0 -= dx * pad; x1 += dx * pad; y0 -= dy * pad; y1 += dy * pad;
  const s = Math.min(w / (x1 - x0), h / (y1 - y0));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const P = ([la, lo]) => [w / 2 + (lo * k - cx) * s, h / 2 - (la - cy) * s];
  P.inv = ([x, y]) => [cy - (y - h / 2) / s, (cx + (x - w / 2) / s) / k];
  P.kmPerMm = 111.32 / s;
  P.params = { cx, cy, s, k, w, h };
  return P;
}

const ringPath = (P, ring) => "M" + ring.map(c => P([c[1], c[0]]).map(v => v.toFixed(2)).join(",")).join("L") + "Z";

function scaleBar(P, w, h, pos = "tr") {
  const km = P.kmPerMm * 26, nice = [0.2, 0.5, 1, 2, 5, 10, 20].reduce((a, b) => Math.abs(b - km) < Math.abs(a - km) ? b : a);
  const len = nice / P.kmPerMm;
  return `<g class="sb" transform="translate(${pos == "bl" ? 5 : w - len - 5},${pos == "bl" ? h - 4 : 6})"><path d="M0 -1.2V0H${len.toFixed(2)}V-1.2"/><text x="${(len / 2).toFixed(2)}" y="-2">${nice < 1 ? nice * 1000 + "m" : nice + "km"}</text></g>`;
}

function curve(a, b, bend = 0.12) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  return `M${a[0].toFixed(2)},${a[1].toFixed(2)}Q${(mx - dy * bend).toFixed(2)},${(my + dx * bend).toFixed(2)} ${b[0].toFixed(2)},${b[1].toFixed(2)}`;
}

/* ---------- 插畫風：小圖示、樹、浪、指北針 ---------- */
const MI = {
  air: `<path d="M21 14.5v-1.6l-7.6-4.6V3.6a1.4 1.4 0 0 0-2.8 0v4.7L3 12.9v1.6l7.6-2.2v4.6l-1.9 1.4V20l3.3-.9 3.3.9v-1.7l-1.9-1.4v-4.6z" fill="#7cb7e0" stroke="#3f7fae" stroke-width=".8"/>`,
  hotel: `<rect x="5" y="5" width="14" height="16" rx="1" fill="#f6b7b2" stroke="#c9565f" stroke-width=".9"/><path d="M4 6l8-3.5L20 6" fill="#e07b82" stroke="#c9565f" stroke-width=".9"/><path d="M8 9h2.5M13.5 9H16M8 13h2.5M13.5 13H16" stroke="#fff" stroke-width="1.6"/><rect x="10.3" y="16.5" width="3.4" height="4.5" fill="#c9565f"/>`,
  food: `<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z" fill="#f7c873" stroke="#c08a25" stroke-width=".9"/><path d="M7 9c1-2 3-2 4 0M12 9c1-2 3-2 4 0" stroke="#e07b82" stroke-width="1.3" fill="none"/><path d="M15 3l-3 7M18 4l-4 6" stroke="#8a7469" stroke-width="1.1"/>`,
  shrine: `<path d="M2.5 5.5c4.6 1.6 14.4 1.6 19 0l-.6 2.2c-4.4 1-13.4 1-17.8 0z" fill="#e0564f"/><rect x="4.5" y="9.6" width="15" height="1.8" fill="#e0564f"/><rect x="6.3" y="7.4" width="1.9" height="14" fill="#e0564f"/><rect x="15.8" y="7.4" width="1.9" height="14" fill="#e0564f"/>`,
  cave: `<path d="M2 21c0-9 4-15 10-15s10 6 10 15z" fill="#c9a27a" stroke="#8a6a4a" stroke-width=".9"/><path d="M8 21c0-5 1.8-8 4-8s4 3 4 8z" fill="#5c4636"/><path d="M10 13v2M13 13.5v1.5" stroke="#e8d8c0" stroke-width=".8"/>`,
  ship: `<path d="M3 14h18l-2.6 5.5H5.6z" fill="#fff" stroke="#3f7fae" stroke-width=".9"/><path d="M7 14V9.5h10V14" fill="#7cb7e0" stroke="#3f7fae" stroke-width=".9"/><path d="M12 9.5V4l4.5 3H12" fill="#e07b82" stroke="#c9565f" stroke-width=".8"/>`,
  cart: `<path d="M5 8h14l-1.2 13H6.2z" fill="#f5a6b8" stroke="#c9565f" stroke-width=".9"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10" fill="none" stroke="#c9565f" stroke-width="1.1"/><circle cx="12" cy="15" r="2" fill="#fff"/>`,
  dolphin: `<path d="M3 15c2-6 8-9 14-8l2-3 .5 3.6c1.4.8 2.2 2 2.5 3.4h-3c-3-1-7 0-9.5 3.5l1.5 3.5-3.4-2.6z" fill="#7cb7e0" stroke="#3f7fae" stroke-width=".8"/><circle cx="17.5" cy="9.5" r=".7" fill="#234"/>`,
  lantern: `<path d="M9 3.5h6M12 3.5V5M12 19v2" stroke="#8a7469" stroke-width="1"/><ellipse cx="12" cy="12" rx="6" ry="7" fill="#f7a35c" stroke="#c9565f" stroke-width=".9"/><path d="M6.5 9.5h11M6.5 14.5h11" stroke="#c9565f" stroke-width=".7"/><rect x="9" y="4.5" width="6" height="1.6" fill="#c9565f"/><rect x="9" y="17.9" width="6" height="1.6" fill="#c9565f"/>`,
  coffee: `<path d="M4.5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z" fill="#fff" stroke="#3a8a6a" stroke-width="1"/><path d="M16.5 10.5h1.6a2.2 2.2 0 0 1 0 4.4h-1.8" fill="none" stroke="#3a8a6a" stroke-width="1"/><circle cx="10.5" cy="13" r="2.2" fill="#3a8a6a"/><path d="M8 3.5c-1 1.5 1 2 0 3.5M12 3.5c-1 1.5 1 2 0 3.5" stroke="#b9a48f" stroke-width=".9" fill="none"/>`,
  light: `<path d="M9 21l1.2-13h3.6L15 21z" fill="#fff" stroke="#6b7a8a" stroke-width=".9"/><path d="M9.6 15h4.8M10 11.5h4" stroke="#e0564f" stroke-width="1.6"/><rect x="9.6" y="4.5" width="4.8" height="3.5" fill="#f7d36b" stroke="#6b7a8a" stroke-width=".8"/><path d="M9 4.5L12 2l3 2.5z" fill="#e0564f"/><path d="M7 21h10" stroke="#6b7a8a" stroke-width="1.2"/>`,
  view: `<rect x="3" y="7" width="18" height="12.5" rx="2.5" fill="#8fc8c6" stroke="#3a8a8a" stroke-width=".9"/><circle cx="12" cy="13.2" r="3.8" fill="#fff" stroke="#3a8a8a" stroke-width=".9"/><circle cx="12" cy="13.2" r="1.8" fill="#3a8a8a"/><rect x="8" y="4.5" width="5" height="2.6" rx=".8" fill="#3a8a8a"/>`,
  bridge: `<path d="M1.5 15h21" stroke="#6b7a8a" stroke-width="1.6"/><path d="M3 15c3-5 6-5 9 0 3-5 6-5 9 0" fill="none" stroke="#6b7a8a" stroke-width="1"/><path d="M6 15v5M12 15v5M18 15v5" stroke="#6b7a8a" stroke-width="1.2"/><path d="M1.5 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1" stroke="#7cb7e0" stroke-width="1" fill="none"/>`,
  car: `<path d="M3 16.5v-4l2.2-5h13.6l2.2 5v4z" fill="#f08a8a" stroke="#c9565f" stroke-width=".9"/><path d="M6.5 8.5l-1.3 3.8h13.6l-1.3-3.8z" fill="#dff1f7"/><circle cx="7.3" cy="17.3" r="1.9" fill="#4a3f3a"/><circle cx="16.7" cy="17.3" r="1.9" fill="#4a3f3a"/>`,
};
const ICON_OF = {
  ishAir: "air", nahaAir: "air", toyoko: "hotel", seaside: "hotel", art: "hotel", omo5: "hotel",
  market: "food", ushigaki: "food", adan: "food", shunya: "food", uni: "food", otower: "view", ushi: "food", potama: "food",
  port: "ship", taketomi: "ship", hamajima: "ship", mirais: "car", maxvalu: "cart", sana: "cart", kokusai: "cart", parco: "cart",
  kabira: "view", tamatori: "view", yaima: "view", cave: "cave", naminoue: "shrine", daruma: "shrine", izumo: "shrine",
  sbux: "coffee", murasaki: "lantern", zanpa: "light",
};
const mini = (k, x, y, s = 4.6) => `<g transform="translate(${(x - s / 2).toFixed(2)},${(y - s / 2).toFixed(2)}) scale(${(s / 24).toFixed(4)})" stroke-linecap="round" stroke-linejoin="round">${MI[k] || ""}</g>`;

// 偽隨機（每次輸出一樣）
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function inPoly(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) != (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const palm = (x, y, s = 1) => `<g transform="translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${s})"><path d="M0 0c.3-1.6.2-3-.4-4.4" stroke="#a27a52" stroke-width=".55" fill="none"/><path d="M-.4-4.4c-1-.8-2.2-.6-2.8.2 1-.2 1.9 0 2.8-.2zM-.4-4.4c.9-.9 2.2-.8 2.9 0-1-.3-2 0-2.9 0zM-.4-4.4c-.4-1-1.4-1.5-2.3-1.1.9.2 1.6.6 2.3 1.1zM-.4-4.4c.5-1 1.5-1.4 2.4-1-.9.2-1.7.5-2.4 1z" fill="#6fb36a"/></g>`;
const tree = (x, y, s = 1) => `<g transform="translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${s})"><path d="M0 0v-1.4" stroke="#a27a52" stroke-width=".5"/><circle cy="-2.6" r="1.5" fill="#8cc47a"/><circle cx="-.7" cy="-2" r=".9" fill="#7ab868"/></g>`;
const wave = (x, y) => `<path class="wv" d="M${(x - 2).toFixed(2)},${y.toFixed(2)}q1-1 2 0t2 0"/>`;
const compass = (x, y) => `<g transform="translate(${x},${y})"><circle r="4.2" fill="#fffaf2" stroke="#b9a48f" stroke-width=".3"/><path d="M0-3.8L.9 0 0 3.8-.9 0z" fill="#8a7469"/><path d="M0-3.8L.9 0H-.9z" fill="#e0564f"/><path d="M-3.8 0L0 .6 3.8 0 0-.6z" fill="#b9a48f"/><text y="-4.9" class="cpn">N</text></g>`;

function panelSvg(cfg, panel, all, segs, P, hideBox, G) {
  if (G) return gPanel(cfg, panel, all, segs, P, hideBox, G);
  const { h } = panel;
  const inside = ([x, y]) => x > -2 && x < W + 2 && y > -2 && y < h + 2;
  const hidden = k => hideBox && (([x, y]) => x > hideBox[0] && x < hideBox[2] && y > hideBox[1] && y < hideBox[3])(P(PLACES[k].ll));
  const rings = LAND.map(r => r.map(c => P([c[1], c[0]])));
  const land = panel.plain ? "" : rings.map(r => "M" + r.map(p => p.map(v => v.toFixed(2)).join(",")).join("L") + "Z").join("");
  const onLand = p => panel.plain || rings.some(r => inPoly(p, r));
  const pts = Object.keys(all).map(k => P(PLACES[k].ll));
  const far = (p, d) => pts.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > d);
  // 裝飾：海上浪花、陸上椰子樹
  const R = rng(panel.title.length * 7919 + h);
  let deco = "", nw = 0, nt = 0;
  for (let i = 0; i < 400 && (nw < 9 || nt < 8); i++) {
    const p = [6 + R() * (W - 12), 7 + R() * (h - 12)];
    if (!far(p, 9) || (hideBox && p[0] > hideBox[0] - 3 && p[0] < hideBox[2] + 3 && p[1] > hideBox[1] - 3 && p[1] < hideBox[3] + 6)) continue;
    if (p[0] < 13 && p[1] < 14) continue; // 指北針
    if (p[0] > W - 40 && p[1] < 11) continue; // 比例尺
    if (onLand(p)) { if (nt < 8 && (panel.plain || onLand([p[0], p[1] + 2.5]))) { deco += (R() < .5 ? palm : tree)(p[0], p[1], .9 + R() * .3); nt++; } }
    else if (nw < 9) { deco += wave(p[0], p[1]); nw++; }
  }
  // 市區放大圖：畫幾條淡淡的路
  let roads = "";
  if (panel.plain) {
    const R2 = rng(h * 31 + 7);
    for (let i = 0; i < 4; i++) { const y = h * (i + .6) / 4.2 + (R2() - .5) * 4; roads += `<path class="road" d="M-2,${y.toFixed(1)}C${W / 3},${(y + (R2() - .5) * 10).toFixed(1)} ${W * 2 / 3},${(y + (R2() - .5) * 10).toFixed(1)} ${W + 2},${(y + (R2() - .5) * 6).toFixed(1)}"/>`; }
    for (let i = 0; i < 5; i++) { const x = W * (i + .5) / 5 + (R2() - .5) * 8; roads += `<path class="road" d="M${x.toFixed(1)},-2C${(x + (R2() - .5) * 10).toFixed(1)},${h / 2} ${(x + (R2() - .5) * 10).toFixed(1)},${h / 2} ${(x + (R2() - .5) * 8).toFixed(1)},${h + 2}"/>`; }
  }
  const lines = segs.map(([a, b, mode]) => {
    const pa = P(PLACES[a].ll), pb = P(PLACES[b].ll);
    if (!inside(pa) && !inside(pb)) return "";
    if (hidden(a) && hidden(b)) return "";
    const d = curve(pa, pb);
    return `<path class="rtb ${mode}" d="${d}"/><path class="rt ${mode}" d="${d}"/>`;
  }).join("");
  const marks = Object.entries(all).filter(([k]) => inside(P(PLACES[k].ll)) && !hidden(k)).map(([k, nums]) => {
    const pl = PLACES[k], [x, y] = P(pl.ll), lab = nums.length ? nums.join("・") : "";
    const r = 2.4, bw = Math.max(r * 2, lab.length * 1.5 + 2.2);
    const tw = [...pl.label + (pl.approx ? "≈" : "")].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2.75 : 1.5), 0) + 6.6;
    const ch = 5.4;
    let side = pl.side || "r";
    if (side == "r" && x + bw / 2 + 1 + tw > W - 1) side = "l";
    else if (side == "l" && x - bw / 2 - 1 - tw < 1) side = "r";
    else if ((side == "t" || side == "b") && x + tw / 2 > W - 1) side = "l";
    else if ((side == "t" || side == "b") && x - tw / 2 < 1) side = "r";
    if (side == "t" && y - r - ch - 1 < 0) side = "b";
    if (side == "b" && y + r + ch + 1 > h) side = "t";
    const cx0 = { r: x + bw / 2 + 1, l: x - bw / 2 - 1 - tw, t: x - tw / 2, b: x - tw / 2 }[side];
    const cy0 = { r: y - ch / 2, l: y - ch / 2, t: y - r - ch - .8, b: y + r + .8 }[side];
    const chip = `<rect class="chip${pl.approx ? " ap" : ""}" x="${cx0.toFixed(2)}" y="${cy0.toFixed(2)}" width="${tw.toFixed(2)}" height="${ch}" rx="${ch / 2}"/>${mini(ICON_OF[k], cx0 + 3.2, cy0 + ch / 2, 4.2)}<text class="ml" x="${(cx0 + 5.8).toFixed(2)}" y="${(cy0 + ch / 2 + 1).toFixed(2)}">${e(pl.label)}${pl.approx ? "≈" : ""}</text>`;
    const badge = lab ? `<rect class="mk${pl.approx ? " ap" : ""}" x="${(x - bw / 2).toFixed(2)}" y="${(y - r).toFixed(2)}" width="${bw.toFixed(2)}" height="${r * 2}" rx="${r}"/><text class="mn" x="${x.toFixed(2)}" y="${(y + 1).toFixed(2)}">${e(lab)}</text>`
      : `<circle class="mk2" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.7"/>`;
    return `<g>${chip}${badge}</g>`;
  }).join("");
  const box = hideBox ? `<rect class="ibox" x="${hideBox[0].toFixed(2)}" y="${hideBox[1].toFixed(2)}" width="${(hideBox[2] - hideBox[0]).toFixed(2)}" height="${(hideBox[3] - hideBox[1]).toFixed(2)}" rx="1.2"/><text class="il" x="${((hideBox[0] + hideBox[2]) / 2).toFixed(2)}" y="${(hideBox[3] + 3.4).toFixed(2)}">市區 見放大圖</text>` : "";
  return `<figure class="mp${panel.plain ? " town" : ""}"><figcaption>${e(panel.title)}</figcaption><svg viewBox="0 0 ${W} ${h}" style="height:${h}mm"><rect class="${panel.plain ? "tland" : "sea"}" width="${W}" height="${h}"/>${roads}<path class="land" d="${land}"/>${deco}${lines}${box}${marks}${scaleBar(P, W, h, panel.sb)}${compass(7, 9)}</svg></figure>`;
}

/* 地圖頁要用到的字（字型子集用） */
export const MAP_TEXT = Object.values(PLACES).map(p => p.label).join("") + Object.values(DAYS).map(d => d.panels.map(p => p.title).join("") + (d.flight || "")) .join("") + "市區見放大圖≈路線示意圖位置約略直線連接順序不是實際道路米色底的只標相對地圖資料；©OpenStreetMapcontributors開車計程車步行搭船飛機km0123456789N・→";

function daySegs(d, cfg) {
  const stops = d.i.map((s, i) => ({ s, i: i + 1, k: findPlace(s) }));
  const all = {};
  if (cfg.start) all[cfg.start] = [];
  for (const st of stops) if (st.k) (all[st.k] ||= []).push(st.i);
  for (const x of cfg.extra || []) { all[x.from] ||= []; all[x.to] ||= []; }
  const seq = [];
  if (cfg.start) seq.push([cfg.start, "car"]);
  for (const st of stops) if (st.k && (!seq.length || seq[seq.length - 1][0] !== st.k)) seq.push([st.k, modeOf(st.s.tr)]);
  const segs = [];
  for (let i = 1; i < seq.length; i++) { const [a] = seq[i - 1], [b, m] = seq[i]; if (Math.abs(PLACES[a].ll[0] - PLACES[b].ll[0]) > 1) continue; segs.push([a, b, m]); }
  for (const x of cfg.extra || []) segs.push([x.from, x.to, x.mode]);
  return { stops, all, segs, seq };
}
export function mapSpecs(D) {
  return D.filter(d => DAYS[d.k]).map(d => { const cfg = DAYS[d.k], { segs, all, seq } = daySegs(d, cfg);
    return { k: d.k, segs, seq: seq.map(x => x[0]), places: Object.fromEntries(Object.keys(all).map(k => [k, PLACES[k].ll])), names: Object.fromEntries(Object.keys(all).map(k => [k, PLACES[k].label])),
      panels: cfg.panels.map(p => frame(p.fit, W, p.h, p.pad).params) }; });
}
export function mapPage(d, n, header) {
  const cfg = DAYS[d.k];
  if (!cfg) return "";
  // 每一站對到地點
  const stops = d.i.map((s, i) => ({ s, i: i + 1, k: findPlace(s) }));
  const all = {};
  if (cfg.start) all[cfg.start] = [];
  for (const st of stops) if (st.k) (all[st.k] ||= []).push(st.i);
  for (const x of cfg.extra || []) { all[x.from] ||= []; all[x.to] ||= []; }
  // 路線段：依順序連起來，同一地點連續的合併
  const seq = [];
  if (cfg.start) seq.push([cfg.start, "car"]);
  for (const st of stops) if (st.k && (!seq.length || seq[seq.length - 1][0] !== st.k)) seq.push([st.k, modeOf(st.s.tr)]);
  const segs = [];
  for (let i = 1; i < seq.length; i++) {
    const [a] = seq[i - 1], [b, m] = seq[i];
    if (Math.abs(PLACES[a].ll[0] - PLACES[b].ll[0]) > 1) continue; // 飛機段不畫
    segs.push([a, b, m]);
  }
  for (const x of cfg.extra || []) segs.push([x.from, x.to, x.mode]);

  const frames = cfg.panels.map(p => frame(p.fit, W, p.h, p.pad));
  const svgs = cfg.panels.map((p, i) => {
    let hide = null;
    if (p.inset != null) {
      const Q = frames[p.inset], ip = cfg.panels[p.inset];
      const c1 = frames[i](Q.inv([0, 0])), c2 = frames[i](Q.inv([W, ip.h]));
      hide = [Math.min(c1[0], c2[0]), Math.min(c1[1], c2[1]), Math.max(c1[0], c2[0]), Math.max(c1[1], c2[1])];
      const m = 1.2; hide = [hide[0] - m, hide[1] - m, hide[2] + m, hide[3] + m];
    }
    return panelSvg(cfg, p, all, segs, frames[i], hide, GMAP && GMAP[d.k + "#" + i]);
  }).join("");

  const legend = stops.map(st => `<li class="${st.k ? "" : "no"}"><b>${st.k ? st.i : "–"}</b><span class="lt">${e(st.s.t)}</span><span class="ln">${e(st.s.n.replace(/（[^）]*）/g, ""))}</span></li>`).join("");
  return `<article class="day mapday">
  ${header}
  ${svgs}
  ${cfg.flight ? `<div class="mflight">✈ ${e(cfg.flight)}</div>` : ""}
  ${GQR && GQR[d.k] ? `<div class="g-qrs">${GQR[d.k].map(q => `<div class="g-qr">${q.svg}<span><b>用 Google 地圖開啟</b>${e(q.label)}</span></div>`).join("")}</div>` : ""}
  <ol class="mlg">${legend}</ol>
  <div class="mkey">${GMAP ? "" : `<span><i class="k car"></i>開車／計程車</span><span><i class="k walk"></i>步行</span>`}${!GMAP && (cfg.extra || []).some(x => x.mode == "ship") ? `<span><i class="k ship"></i>搭船</span>` : ""}${GMAP ? "" : "<span>≈ 位置約略</span>"}<span class="src">${GMAP ? "藍線依實際道路計算（OpenStreetMap／Overture 道路資料），地點為約略位置，導航請掃 QR code 用 Google 地圖・© OpenStreetMap contributors" : "示意圖：直線只表示順序，不是實際道路；米色底的圖只標相對位置・地圖 © OpenStreetMap contributors"}</span></div>
</article>`;
}

/* ---------- 不用地圖：地點卡（每個地點一張卡，附 Google 地圖 QR code） ---------- */
export function placePage(d, n, header) {
  const cards = [];
  d.i.forEach((s, i) => {
    const k = findPlace(s); if (!k) return;
    const c = cards.find(c => c.k == k);
    if (c) { c.nums.push(i + 1); c.times.push(s.t); return; }
    cards.push({ k, nums: [i + 1], times: [s.t], s });
  });
  const nm = c => c.k == "port" ? "石垣港離島碼頭（搭船往竹富島）" : PLACES[c.k].label;
  const from = c => (c.s.tr || "").replace(/（預估）/g, "");
  const li = c => `<li><div class="pq">${GQP[c.k] ? GQP[c.k].svg : ""}</div><div class="pb"><div class="pt"><b>${c.nums.join("・")}</b><span>${e(c.times.join("／"))}</span></div><div class="pn">${e(nm(c))}</div></div>${from(c) ? `<div class="pf">${e(from(c))}</div>` : ""}</li>`;
  return `<article class="day mapday placeday">
  ${header.replace("路線地圖", "地點卡")}
  <p class="pi">掃 QR code 用 Google 地圖打開・號碼同時間表</p>
  <ol class="pc">${cards.map(li).join("")}</ol>
</article>`;
}
export const PLACE_CSS = `
article.placeday p.pi{margin:0 0 1.6mm;color:var(--mu);font-size:12pt !important}
.placeday .pc{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:1.6mm}
.placeday .pc li{display:grid;grid-template-columns:14mm 1fr;gap:.6mm 1.6mm;align-items:start;background:#fffaf6;border:1.2px solid #f1d2c8;border-radius:3mm;padding:1.4mm;break-inside:avoid}
.placeday .pq svg{width:14mm;height:14mm;display:block}
.placeday .pt{display:flex;align-items:center;gap:1.2mm;flex-wrap:wrap}
article.placeday .pc .pt b{flex:none;min-width:6.4mm;height:6.4mm;padding:0 1.2mm;border-radius:3.2mm;background:#e0564f;color:#fff;font:700 12pt/6.6mm "Kalam",cursive !important;text-align:center}
article.placeday .pc .pt span{color:#3f8fc0;font-size:15pt !important}
article.placeday .pc .pn{font-size:18pt !important;line-height:1.15 !important;margin-top:.4mm}
article.placeday .pc .pf{grid-column:1/-1;color:var(--mu);font-size:12pt !important;line-height:1.15 !important;border-top:1px dashed #f1d2c8;padding-top:.6mm}
`;

export const MAP_CSS = `
.mapday{page-break-before:always}
.mapday .mp{margin:0 0 1.8mm;border:1.6px solid #b9d7e4;border-radius:4mm;overflow:hidden;background:#d6edf5;box-shadow:0 .6mm 0 #e8d9c4}
.mapday .mp.town{border-color:#e6cfa8}
.mapday .mp figcaption{font-size:10.5pt;color:#fff;padding:1mm 3.2mm;background:#7cb7e0;letter-spacing:.04em}
.mapday .mp.town figcaption{background:#e9a46a}
.mapday .mp svg{display:block;width:100%}
.mapday .sea{fill:#d6edf5}.mapday .tland{fill:#fbf1de}
.mapday .land{fill:#d4e8b8;stroke:#a9cf8e;stroke-width:.6;stroke-linejoin:round}
.mapday .road{fill:none;stroke:#fff;stroke-width:1.6;opacity:.9}
.mapday .wv{fill:none;stroke:#8fc4dc;stroke-width:.35;stroke-linecap:round}
.mapday .rtb{fill:none;stroke:#fff;stroke-width:1.5;stroke-linecap:round;opacity:.85}
.mapday .rt{fill:none;stroke:#e46a6a;stroke-width:.7;stroke-linecap:round;stroke-dasharray:1.6 1}
.mapday .rt.walk{stroke-dasharray:.1 1.2;stroke-width:1}
.mapday .rt.ship,.mapday .rtb.ship{stroke-dasharray:2 1.3}.mapday .rt.ship{stroke:#3f8fc0}
.mapday .chip{fill:#fffdf8;stroke:#e8c9a8;stroke-width:.3}.mapday .chip.ap{stroke-dasharray:.8 .5}
.mapday .mk{fill:#e0564f;stroke:#fff;stroke-width:.55}.mapday .mk.ap{fill:#f08a7a}
.mapday .mk2{fill:#fff;stroke:#3f8fc0;stroke-width:.7}
.mapday .mn{font:700 3px "Kalam",cursive;fill:#fff;text-anchor:middle}
.mapday .ml{font:2.65px "Huninn",sans-serif;fill:#4a3a33}
.mapday .cpn{font:700 2.4px "Kalam",cursive;fill:#8a7469;text-anchor:middle}
.mapday .ibox{fill:#fffaf2;fill-opacity:.35;stroke:#e9a46a;stroke-width:.45;stroke-dasharray:1.2 .8}
.mapday .il{font:2.5px "Huninn",sans-serif;fill:#b0703a;text-anchor:middle;paint-order:stroke;stroke:#fffaf2;stroke-width:.7px}
.mapday .sb path{fill:none;stroke:#8a7469;stroke-width:.35}.mapday .sb text{font:2.4px "Kalam",cursive;fill:#8a7469;text-anchor:middle}
.mapday .mflight{font-size:10pt;color:#3f8fc0;margin:-.6mm 0 1.6mm 1mm}
.mapday .mlg{list-style:none;margin:0;padding:1.6mm 2.2mm 1mm;columns:2;column-gap:4mm;font-size:9pt;line-height:1.2;background:#fffaf2;border:1.2px dashed #e8c9a8;border-radius:3mm}
.mapday .mlg li{display:flex;gap:1.4mm;align-items:baseline;break-inside:avoid;margin-bottom:.6mm}
.mapday .mlg b{flex:none;min-width:4.4mm;height:4.4mm;border-radius:2.2mm;background:#e0564f;color:#fff;font:700 8pt/4.6mm "Kalam",cursive;text-align:center}
.mapday .mlg li.no b{background:var(--soft)}
.mapday .mlg .lt{flex:none;color:#3f8fc0;font-size:8.5pt}.mapday .mlg .ln{color:var(--tx)}
.mapday .mkey{display:flex;flex-wrap:wrap;gap:.6mm 3mm;font-size:7.5pt;color:var(--mu);margin-top:1.2mm;padding-top:.6mm}
.mapday .mkey .k{display:inline-block;width:6mm;height:0;border-top:1.6px dashed #e46a6a;vertical-align:middle;margin-right:1mm}
.mapday .mkey .k.walk{border-top-style:dotted}.mapday .mkey .k.ship{border-top:1.6px dashed #3f8fc0}
`;

/* ---------- Google 地圖風格（底圖與路線由 gmaps.py 用 OpenStreetMap／Overture 道路資料算好） ---------- */
function gPanel(cfg, panel, all, segs, P, hideBox, G) {
  const PS = process.env.BIG == "1" ? 2.6 : 1;
  const { h } = panel;
  const inside = ([x, y]) => x > -2 && x < W + 2 && y > -2 && y < h + 2;
  const hidden = k => hideBox && (([x, y]) => x > hideBox[0] && x < hideBox[2] && y > hideBox[1] && y < hideBox[3])(P(PLACES[k].ll));
  const routes = segs.map(([a, b, mode]) => {
    const d = G.routes[`${a}|${b}`];
    if (mode == "ship" || !d) { const pa = P(PLACES[a].ll), pb = P(PLACES[b].ll); return `<path class="g-ship" d="M${pa[0].toFixed(2)},${pa[1].toFixed(2)}L${pb[0].toFixed(2)},${pb[1].toFixed(2)}"/>`; }
    return mode == "walk" ? `<path class="g-walk" d="${d}"/>` : `<path class="g-rc" d="${d}"/><path class="g-r" d="${d}"/>`;
  }).join("");
  // 太近的圖釘不合併：每個地點各自一個編號，擠在一起的用引線拉到旁邊分開標示
  const pts = Object.entries(all).filter(([k]) => inside(P(PLACES[k].ll)) && !hidden(k)).map(([k, nums]) => ({ k, p: P(PLACES[k].ll), nums: [...new Set(nums)].sort((a, b) => a - b) }));
  const cl = [];
  for (const q of pts) {
    const c = cl.find(c => c.some(o => Math.hypot(o.p[0] - q.p[0], o.p[1] - q.p[1]) < 12 * (PS > 1 ? 2.2 : 1)));
    if (c) c.push(q); else cl.push([q]);
  }
  const numTxt = n => n.length > 3 ? `${n[0]}–${n[n.length - 1]}` : n.join("・");
  const twOf = t => [...t].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2.7 : 1.5), 0) * (process.env.BIG == "1" ? 2.45 : 1);
  const pinAt = (x, y, lab) => lab
    ? `<g transform="translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${PS})"><path class="g-pin" d="M0 0C-.9-1.6-3.1-3.3-3.1-5.6a3.1 3.1 0 0 1 6.2 0C3.1-3.3.9-1.6 0 0z"/><text class="g-pn" y="-4.75" style="font-size:${lab.length > 2 && PS == 1 ? 2.2 : 2.5}px">${e(lab)}</text></g>`
    : `<circle class="g-dot" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.3"/>`;
  const single = ({ k, p: [x, y], nums }) => {
    const pl = PLACES[k], label = pl.label + (pl.approx ? "≈" : ""), tw = twOf(label);
    let side = pl.side || "r";
    if (side == "r" && x + 3.4 * PS + tw > W - 1) side = "l"; else if (side == "l" && x - 3.4 * PS - tw < 1) side = "r";
    if ((side == "t" || side == "b") && (x + tw / 2 > W - 1 || x - tw / 2 < 1)) side = x > W / 2 ? "l" : "r";
    const [tx, ty, an] = { r: [x + 3.4 * PS, y - 3.6 * PS, "start"], l: [x - 3.4 * PS, y - 3.6 * PS, "end"], t: [x, y - 8 * PS, "middle"], b: [x, y + 4.5, "middle"] }[side];
    return `${pinAt(x, y, numTxt(nums))}<text class="g-lb" x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" text-anchor="${an}">${e(label)}</text>`;
  };
  const marks = cl.map(c => {
    if (c.length == 1) return single(c[0]);
    const cx = c.reduce((a, q) => a + q.p[0], 0) / c.length, cy = c.reduce((a, q) => a + q.p[1], 0) / c.length;
    const labs = c.map(q => PLACES[q.k].label + (PLACES[q.k].approx ? "≈" : ""));
    const maxw = Math.max(...labs.map(twOf));
    // 試幾個位置，挑不出界、不壓到其他圖釘的那一欄
    const n = c.length, L = Math.max(...c.map(q => numTxt(q.nums).length)), step = PS > 1 && L > 3 ? 3.4 * PS * 2 + 1 : 5.4 * (PS > 1 ? 1.85 : 1);
    const others = pts.filter(q => !c.includes(q));
    const obox = others.map(q => { const t = twOf(PLACES[q.k].label); return [q.p[0] - 4 * PS - t, q.p[0] + 4 * PS + t, q.p[1] - 8 * PS, q.p[1] + (PLACES[q.k].side == "b" ? 4.5 + 7 * (PS > 1 ? 1.3 : 1) : 3)]; });
    const RR = (PS > 1 ? 3.4 : 2.4) * PS + 1;
    const cands = [];
    for (const dy of [0, 12, -12, 20, -20, 30, -30]) for (const [rt, off] of [[true, 22], [false, 22], [true, 15], [false, 15], [true, 10], [false, 10], ...(PS > 1 ? [[true, 6], [false, 6]] : [])]) {
      let y0 = cy + dy - (n - 1) * step / 2; y0 = Math.max(5, Math.min(y0, h - 3 - (n - 1) * step));
      const bx = rt ? cx + off : cx - off;
      const x0 = rt ? bx - RR : bx - RR - maxw, x1 = rt ? bx + RR + maxw : bx + RR, ya = y0 - 3, yb = y0 + (n - 1) * step + 3;
      const out = x0 < (PS > 1 ? -3 : 1) || x1 > W - 1;
      const hit = obox.filter(([a, b, c, d]) => a < x1 && b > x0 && c < yb && d > ya).length;
      cands.push({ rt, bx, y0, score: (out ? 100 : 0) + hit * 10 + Math.abs(dy) * .3 });
    }
    const best = cands.reduce((m, x) => x.score < m.score ? x : m); const y0 = best.y0;
    const right = best.rt, bx = best.bx;
    const order = [...c].sort((a, b) => a.p[1] - b.p[1] || a.nums[0] - b.nums[0]);
    return order.map((q, i) => {
      const [x, y] = q.p, by = y0 + i * step, lab = numTxt(q.nums), label = PLACES[q.k].label + (PLACES[q.k].approx ? "≈" : "");
      const r = (lab.length > 3 && PS > 1 ? 3.4 : lab.length > 2 ? (PS > 1 ? 2.8 : 2.4) : 1.9) * PS;
      return `<path class="g-lead" d="M${x.toFixed(2)},${y.toFixed(2)}L${bx.toFixed(2)},${by.toFixed(2)}"/><circle class="g-pt" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".85"/>` +
        `<circle class="g-bd" cx="${bx.toFixed(2)}" cy="${by.toFixed(2)}" r="${r}"/><text class="g-pn" x="${bx.toFixed(2)}" y="${(by + .75 * PS).toFixed(2)}" style="font-size:${(lab.length > 2 && PS == 1 ? 2.2 : 2.5) * PS}px">${e(lab)}</text>` +
        `<text class="g-lb" x="${(right ? bx + r + 1 : bx - r - 1).toFixed(2)}" y="${(by + 1).toFixed(2)}" text-anchor="${right ? "start" : "end"}">${e(label)}</text>`;
    }).join("");
  }).join("");
  const box = hideBox ? `<rect class="g-box" x="${hideBox[0].toFixed(2)}" y="${hideBox[1].toFixed(2)}" width="${(hideBox[2] - hideBox[0]).toFixed(2)}" height="${(hideBox[3] - hideBox[1]).toFixed(2)}" rx=".8"/>` : "";
  return `<figure class="mp gm"><figcaption>${e(panel.title)}</figcaption><svg viewBox="0 0 ${W} ${h}" style="height:${h}mm"><defs><clipPath id="c${h}${panel.title.length}"><rect width="${W}" height="${h}"/></clipPath></defs><g clip-path="url(#c${h}${panel.title.length})">${G.base}${routes}${box}${marks}</g>${scaleBar(P, W, h, "bl")}${G.qr ? "" : ""}</svg></figure>`;
}
export const GMAP_CSS = `
.mapday .mp.gm{border:1px solid #dadce0;border-radius:2.4mm;box-shadow:0 .4mm 1mm rgba(60,64,67,.18);background:#aadaff}
.mapday .mp.gm figcaption{background:#fff;color:#3c4043;border-bottom:1px solid #dadce0;font-size:10pt}
.g-land{fill:#f5f3f0}.g-water{fill:#aadaff}.g-green{fill:#c8e6c0}.g-sand{fill:#f7efd9}
.g-r0{fill:none;stroke:#fff;stroke-linecap:round;stroke-linejoin:round}
.g-c0{fill:none;stroke:#d6d3cf;stroke-linecap:round;stroke-linejoin:round}
.g-r1{fill:none;stroke:#fde293;stroke-linecap:round;stroke-linejoin:round}.g-c1{fill:none;stroke:#f2c25a;stroke-linecap:round;stroke-linejoin:round}
.g-rc{fill:none;stroke:#1967d2;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
.g-r{fill:none;stroke:#4285f4;stroke-width:1.05;stroke-linecap:round;stroke-linejoin:round}
.g-walk{fill:none;stroke:#4285f4;stroke-width:.9;stroke-dasharray:.05 1.25;stroke-linecap:round}
.g-ship{fill:none;stroke:#4285f4;stroke-width:.7;stroke-dasharray:1.6 1.1}
.g-pin{fill:#ea4335;stroke:#b31412;stroke-width:.3}.g-pn{fill:#fff;font-family:"Kalam",cursive;font-weight:700;text-anchor:middle}
.g-dot{fill:#fff;stroke:#1967d2;stroke-width:.6}.g-lead{fill:none;stroke:#b31412;stroke-width:.3}.g-pt{fill:#ea4335;stroke:#fff;stroke-width:.35}.g-bd{fill:#ea4335;stroke:#b31412;stroke-width:.3}
.g-lb{font:2.75px "Huninn",sans-serif;fill:#3c4043;paint-order:stroke;stroke:#fff;stroke-width:.85px;stroke-linejoin:round}
.g-box{fill:none;stroke:#5f6368;stroke-width:.4;stroke-dasharray:1.2 .8}
.g-qrs{display:flex;gap:3mm;margin:0 0 1.4mm}.g-qr{display:flex;gap:2mm;align-items:center;font-size:8pt;color:#5f6368}.g-qr svg{width:22mm;height:22mm;flex:none}.g-qr b{display:block;color:#1a73e8;font-weight:400;font-size:9pt}
`;
