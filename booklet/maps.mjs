// 每日路線示意圖：每天行程後面一頁
// 海岸線：booklet/land.json（© OpenStreetMap contributors，ODbL；來源 geo-maps countries-land-100m）
// 地點座標是約略位置，路線用直線連接，只表示順序和方向，不是實際道路。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const LAND = JSON.parse(fs.readFileSync(path.join(here, "land.json"), "utf8")).rings;
const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* 地點：re 比對行程的名稱＋地址；ll = [緯度, 經度]；side = 標籤放哪一邊；approx = 位置約略 */
export const PLACES = {
  ishAir: { re: /新石垣空港|NH1770|IT736/, ll: [24.3966, 124.2449], label: "新石垣機場", side: "r" },
  toyoko: { re: /東橫INN/, ll: [24.3368, 124.1520], label: "東橫INN", side: "l" },
  market: { re: /公設市場/, ll: [24.3407, 124.1573], label: "公設市場", side: "t" },
  port: { re: /離島碼頭|離島ターミナル/, ll: [24.3363, 124.1566], label: "離島碼頭", side: "b" },
  ushigaki: { re: /USHIGAKI/, ll: [24.3418, 124.1598], label: "USHIGAKI", side: "r", approx: true },
  mirais: { re: /Mirais|314 Okawa/, ll: [24.3443, 124.1556], label: "Mirais 租車", side: "l" },
  adan: { re: /あだん亭/, ll: [24.3420, 124.1598], label: "あだん亭", side: "b" },
  maxvalu: { re: /MaxValu|マックスバリュ/, ll: [24.3418, 124.1708], label: "MaxValu", side: "r" },
  kabira: { re: /川平灣/, ll: [24.4555, 124.1445], label: "川平灣", side: "t" },
  seaside: { re: /Seaside|海景飯店/, ll: [24.4478, 124.1262], label: "石垣海景飯店", side: "l" },
  art: { re: /藝術飯店|Art Hotel/, ll: [24.3431, 124.1611], label: "藝術飯店", side: "r" },
  tamatori: { re: /玉取崎/, ll: [24.4885, 124.2770], label: "玉取崎展望台", side: "l" },
  yaima: { re: /八重山村|Yaima/, ll: [24.3876, 124.1318], label: "八重山村", side: "l" },
  cave: { re: /鍾乳洞/, ll: [24.3555, 124.1680], label: "鍾乳洞", side: "r" },
  sana: { re: /サンエー|San-A|真榮里/, ll: [24.3450, 124.1745], label: "San-A 石垣シティ", side: "r" },
  shunya: { re: /旬家/, ll: [24.3405, 124.1560], label: "旬家", side: "l", approx: true },
  nahaAir: { re: /那霸機場|NH1770|MM92/, ll: [26.2063, 127.6513], label: "那霸機場", side: "b" },
  omo5: { re: /OMO5/, ll: [26.2165, 127.6772], label: "OMO5", side: "l" },
  naminoue: { re: /波上宮/, ll: [26.2213, 127.6710], label: "波上宮", side: "l" },
  ushi: { re: /琉球之牛/, ll: [26.2148, 127.6858], label: "琉球之牛", side: "b" },
  kokusai: { re: /國際通/, ll: [26.2162, 127.6895], label: "國際通", side: "r" },
  potama: { re: /牧志|Potama|ポークたまご/, ll: [26.2140, 127.6905], label: "Potama", side: "b" },
  daruma: { re: /達摩寺|達磨/, ll: [26.2152, 127.7230], label: "達摩寺", side: "r" },
  izumo: { re: /出雲大社/, ll: [26.2370, 127.7005], label: "出雲大社", side: "r" },
  kouri: { re: /古宇利/, ll: [26.7000, 128.0230], label: "古宇利島", side: "r" },
  sbux: { re: /星巴克/, ll: [26.5935, 127.9735], label: "星巴克 名護", side: "r" },
  genki: { re: /元氣村|元気村/, ll: [26.6560, 127.9120], label: "本部元氣村", side: "l" },
  murasaki: { re: /むら咲むら/, ll: [26.4010, 127.7240], label: "むら咲むら", side: "l" },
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
    extra: [{ from: "port", to: "taketomi", mode: "ship" }, { from: "port", to: "hamajima", mode: "ship" }],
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
      { title: "沖繩本島包車路線", h: 60, fit: ["omo5", "kouri", "genki", "murasaki", "parco"], inset: 1 },
      { title: "那霸市區（放大）", h: 38, fit: ["omo5", "potama", "daruma", "izumo", "parco"], pad: 0.25 },
    ],
  },
  "12/22": {
    start: "omo5",
    panels: [{ title: "那霸：OMO5 → 機場", h: 50, fit: ["omo5", "nahaAir"], pad: 0.5, plain: true }],
    flight: "那霸機場 → 桃園",
  },
};

const W = 128; // mm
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

function panelSvg(cfg, panel, all, segs, P, hideBox) {
  const { h } = panel;
  const inside = ([x, y]) => x > -2 && x < W + 2 && y > -2 && y < h + 2;
  const hidden = k => hideBox && (([x, y]) => x > hideBox[0] && x < hideBox[2] && y > hideBox[1] && y < hideBox[3])(P(PLACES[k].ll));
  const land = panel.plain ? `M0,0H${W}V${h}H0Z` : LAND.map(r => ringPath(P, r)).join("");
  const lines = segs.map(([a, b, mode]) => {
    const pa = P(PLACES[a].ll), pb = P(PLACES[b].ll);
    if (!inside(pa) && !inside(pb)) return "";
    if (hidden(a) && hidden(b)) return "";
    return `<path class="rt ${mode}" d="${curve(pa, pb)}"/>`;
  }).join("");
  const marks = Object.entries(all).filter(([k]) => inside(P(PLACES[k].ll)) && !hidden(k)).map(([k, nums]) => {
    const pl = PLACES[k], [x, y] = P(pl.ll), lab = nums.length ? nums.join("・") : "";
    const r = 2.5, bw = Math.max(r * 2, lab.length * 1.55 + 2.2);
    const tw = [...pl.label].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2.9 : 1.6), 0);
    let side = pl.side || "r";
    if (side == "r" && x + bw / 2 + 1.2 + tw > W - 1.5) side = "l";
    else if (side == "l" && x - bw / 2 - 1.2 - tw < 1.5) side = "r";
    else if ((side == "t" || side == "b") && x + tw / 2 > W - 1.5) side = "l";
    else if ((side == "t" || side == "b") && x - tw / 2 < 1.5) side = "r";
    if (side == "t" && y - r - 4.5 < 0) side = "b";
    if (side == "b" && y + r + 4.5 > h) side = "t";
    const [tx, ty, an] = { r: [x + bw / 2 + 1.2, y + 1.1, "start"], l: [x - bw / 2 - 1.2, y + 1.1, "end"], t: [x, y - r - 1.6, "middle"], b: [x, y + r + 3.6, "middle"] }[side];
    const badge = lab ? `<rect class="mk${pl.approx ? " ap" : ""}" x="${(x - bw / 2).toFixed(2)}" y="${(y - r).toFixed(2)}" width="${bw.toFixed(2)}" height="${r * 2}" rx="${r}"/><text class="mn" x="${x.toFixed(2)}" y="${(y + 1).toFixed(2)}">${e(lab)}</text>`
      : `<circle class="mk2" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.6"/>`;
    return `<g>${badge}<text class="ml" x="${tx.toFixed(2)}" y="${ty.toFixed(2)}" text-anchor="${an}">${e(pl.label)}${pl.approx ? "≈" : ""}</text></g>`;
  }).join("");
  const box = hideBox ? `<rect class="ibox" x="${hideBox[0].toFixed(2)}" y="${hideBox[1].toFixed(2)}" width="${(hideBox[2] - hideBox[0]).toFixed(2)}" height="${(hideBox[3] - hideBox[1]).toFixed(2)}" rx="1"/><text class="il" x="${((hideBox[0] + hideBox[2]) / 2).toFixed(2)}" y="${(hideBox[3] + 3.4).toFixed(2)}">市區 見放大圖</text>` : "";
  return `<figure class="mp"><figcaption>${e(panel.title)}</figcaption><svg viewBox="0 0 ${W} ${h}" style="height:${h}mm"><rect class="sea" width="${W}" height="${h}"/><path class="land" d="${land}"/>${lines}${box}${marks}${scaleBar(P, W, h, panel.sb)}<g class="np" transform="translate(6,8)"><path d="M0 -4L1.6 1H-1.6Z"/><text y="4.6">N</text></g></svg></figure>`;
}

/* 地圖頁要用到的字（字型子集用） */
export const MAP_TEXT = Object.values(PLACES).map(p => p.label).join("") + Object.values(DAYS).map(d => d.panels.map(p => p.title).join("") + (d.flight || "")) .join("") + "市區見放大圖≈路線示意圖位置約略直線連接順序不是實際道路米色底的只標相對地圖資料；©OpenStreetMapcontributors開車計程車步行搭船飛機km0123456789N・→";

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
    return panelSvg(cfg, p, all, segs, frames[i], hide);
  }).join("");

  const legend = stops.map(st => `<li class="${st.k ? "" : "no"}"><b>${st.k ? st.i : "–"}</b><span class="lt">${e(st.s.t)}</span><span class="ln">${e(st.s.n.replace(/（[^）]*）/g, ""))}</span></li>`).join("");
  return `<article class="day mapday">
  ${header}
  ${svgs}
  ${cfg.flight ? `<div class="mflight">✈ ${e(cfg.flight)}</div>` : ""}
  <ol class="mlg">${legend}</ol>
  <div class="mkey"><span><i class="k car"></i>開車／計程車</span><span><i class="k walk"></i>步行</span>${(cfg.extra || []).some(x => x.mode == "ship") ? `<span><i class="k ship"></i>搭船</span>` : ""}<span>≈ 位置約略</span><span class="src">示意圖：直線只表示順序，不是實際道路；米色底的圖只標相對位置・地圖 © OpenStreetMap contributors</span></div>
</article>`;
}

export const MAP_CSS = `
.mapday{page-break-before:always}
.mapday .mp{margin:0 0 1.8mm;border:1.4px solid var(--line);border-radius:3mm;overflow:hidden;background:#e4f1ef}
.mapday .mp figcaption{font-size:10.5pt;color:var(--red);padding:1mm 3mm;background:#fff7ef;border-bottom:1.2px dashed var(--line)}
.mapday .mp svg{display:block;width:100%}
.mapday .sea{fill:#e4f1ef}.mapday .land{fill:#f7ecd6;stroke:#cdb58c;stroke-width:.35;stroke-linejoin:round}
.mapday .rt{fill:none;stroke:var(--red);stroke-width:.75;stroke-linecap:round}
.mapday .rt.walk{stroke-dasharray:.2 1.4;stroke-width:.95}
.mapday .rt.ship{stroke:var(--sea);stroke-dasharray:2 1.3}
.mapday .mk{fill:var(--red);stroke:#fff;stroke-width:.5}.mapday .mk.ap{fill:var(--pink)}
.mapday .mk2{fill:#fff;stroke:var(--sea);stroke-width:.7}
.mapday .mn{font:700 3.1px "Kalam",cursive;fill:#fff;text-anchor:middle}
.mapday .ml{font:2.9px "Huninn",sans-serif;fill:var(--tx);paint-order:stroke;stroke:#fffaf2;stroke-width:.9px;stroke-linejoin:round}
.mapday .ibox{fill:none;stroke:var(--mu);stroke-width:.4;stroke-dasharray:1.2 .8}
.mapday .il{font:2.5px "Huninn",sans-serif;fill:var(--mu);text-anchor:middle;paint-order:stroke;stroke:#fffaf2;stroke-width:.7px}
.mapday .sb path{fill:none;stroke:var(--mu);stroke-width:.35}.mapday .sb text{font:2.4px "Kalam",cursive;fill:var(--mu);text-anchor:middle}
.mapday .np path{fill:var(--mu)}.mapday .np text{font:700 2.8px "Kalam",cursive;fill:var(--mu);text-anchor:middle}
.mapday .mflight{font-size:10pt;color:var(--sea);margin:-.6mm 0 1.6mm 1mm}
.mapday .mlg{list-style:none;margin:0;padding:0;columns:2;column-gap:4mm;font-size:9pt;line-height:1.2}
.mapday .mlg li{display:flex;gap:1.4mm;align-items:baseline;break-inside:avoid;margin-bottom:.6mm}
.mapday .mlg b{flex:none;min-width:4.4mm;height:4.4mm;border-radius:2.2mm;background:var(--red);color:#fff;font:700 8pt/4.6mm "Kalam",cursive;text-align:center}
.mapday .mlg li.no b{background:var(--soft)}
.mapday .mlg .lt{flex:none;color:var(--red);font-size:8.5pt}.mapday .mlg .ln{color:var(--tx)}
.mapday .mkey{display:flex;flex-wrap:wrap;gap:.6mm 3mm;font-size:7.5pt;color:var(--mu);margin-top:1.2mm;border-top:1px dashed var(--line);padding-top:1mm}
.mapday .mkey .k{display:inline-block;width:6mm;height:0;border-top:1.6px solid var(--red);vertical-align:middle;margin-right:1mm}
.mapday .mkey .k.walk{border-top-style:dotted}.mapday .mkey .k.ship{border-top:1.6px dashed var(--sea)}
`;
