// 產生 A5 可印刷旅遊手冊：node booklet/build.mjs
// 1. 從 ../trip.html 讀取行程與指南資料
// 2. 產生 booklet.html（A5 版面）
// 3. 下載只含用到字元的字型子集（需要網路；離線時改用系統字型）
// 4. 用 Playwright（Chromium）輸出 okinawa-booklet-a5.pdf
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { extract } from "./extract.mjs";
import { mapPage, MAP_CSS, MAP_TEXT } from "./maps.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const src = fs.readFileSync(path.join(here, "..", "trip.html"), "utf8");
const { D, FL, HT, JP, BK, CP, DT, GT, PACK, BUY } = extract();
const IMM = (src.match(/const IMM=`([\s\S]*?)`;/) || [, ""])[1];
const MEMBERS = ["ANITA", "Kelly", "小美", "宜宜"];
const YEAR = 2026;
// 確認號碼等不放進公開 repo：寫在 booklet/private.json（已 gitignore），格式 [{"match":"店名關鍵字","text":"確認號碼 …"}]
const PRIV = (() => { try { return JSON.parse(fs.readFileSync(path.join(here, "private.json"), "utf8")); } catch { return []; } })();
const priv = name => PRIV.filter(p => name.includes(p.match)).map(p => p.text);

const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- 圖示（手繪感線條） ---------- */
const S = (body, extra = "") => `<svg viewBox="0 0 24 24" class="i" ${extra} fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const IC = {
  pin: S(`<path d="M12 22s7-7.1 7-12.6A7 7 0 0 0 5 9.4C5 14.9 12 22 12 22z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="9.4" r="2.6" fill="currentColor"/>`),
  cart: S(`<path d="M2.5 4h2.6l2.3 11h10.9l2.3-8.2H6.2"/><path d="M8.6 7v8M12 7v8M15.4 7v8M6.8 11h13"/><circle cx="9.3" cy="19.2" r="1.5"/><circle cx="17" cy="19.2" r="1.5"/>`),
  food: S(`<path d="M6 3v6.5a2.2 2.2 0 0 0 4.4 0V3M8.2 3v18"/><path d="M17.8 3c-2.4 2-3 6.2-3 9.4h3V21"/>`),
  hotel: S(`<rect x="5" y="3" width="14" height="18" rx="1" fill="currentColor" fill-opacity=".14"/><path d="M8.3 6.5h2M13.7 6.5h2M8.3 10h2M13.7 10h2M8.3 13.5h2M13.7 13.5h2M10.5 21v-3.5h3V21"/>`),
  air: S(`<path d="M21 15.5v-1.8l-8-5V3.6a1.4 1.4 0 0 0-2.8 0v5.1l-8 5v1.8l8-2.4v5l-2 1.5V21l3.4-1 3.4 1v-1.4l-2-1.5v-5z" fill="currentColor" fill-opacity=".18"/>`),
  ship: S(`<path d="M3 14.5h18l-2.6 5H5.6z" fill="currentColor" fill-opacity=".18"/><path d="M7 14.5V10h10v4.5M12 10V4.5M12 4.5l4.5 3H12"/><path d="M2.5 22c1.5 0 1.5-.8 3-.8s1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8 1.5-.8 3-.8 1.5.8 3 .8"/>`),
  shrine: S(`<path d="M2.8 5.5c4.5 1.4 13.9 1.4 18.4 0" stroke-width="2.4"/><path d="M5 9.3h14M7 6.4V21M17 6.4V21M12 6.8v2.5"/>`),
  car: S(`<path d="M3 16.5v-4l2.2-5h13.6l2.2 5v4z" fill="currentColor" fill-opacity=".16"/><path d="M3 12.5h18"/><circle cx="7.3" cy="17.5" r="1.8" fill="#fbf3e6"/><circle cx="16.7" cy="17.5" r="1.8" fill="#fbf3e6"/>`),
  walk: S(`<circle cx="13.5" cy="3.8" r="1.9" fill="currentColor"/><path d="M13 7.5l-1.8 6 3 3V21M11.2 13.5L8.5 21M13 7.5l3.2 3.6 2.6.9M13 7.5l-3.6 2.6-.8 3"/>`),
  train: S(`<rect x="5.5" y="3" width="13" height="13.5" rx="3"/><path d="M5.5 10h13M9 20l-1.6 1.8M15 20l1.6 1.8M8.5 16.5 7.6 20h8.8l-.9-3.5"/><circle cx="9" cy="13.3" r=".9" fill="currentColor"/><circle cx="15" cy="13.3" r=".9" fill="currentColor"/>`),
  flag: S(`<path d="M5 21V3.5"/><path d="M5 4h12l-2.4 4 2.4 4H5" fill="currentColor" fill-opacity=".2"/>`),
  dolphin: S(`<path d="M3 15c2-6 8-9 14-8l2-3 .5 3.6c1.4.8 2.2 2 2.5 3.4h-3c-3-1-7 0-9.5 3.5l1.5 3.5-3.4-2.6z" fill="currentColor" fill-opacity=".18"/>`),
  lantern: S(`<path d="M9 3h6M12 3v2M8 5h8M8 19h8M12 19v2"/><path d="M8 5c-3 4-3 10 0 14h8c3-4 3-10 0-14z" fill="currentColor" fill-opacity=".18"/><path d="M12 5c-1.4 4-1.4 10 0 14"/>`),
  coffee: S(`<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="currentColor" fill-opacity=".16"/><path d="M17 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/>`),
  check: S(`<path d="M4 12.5l4.6 4.8L20 5.5"/>`),
  arrow: `<svg viewBox="0 0 60 10" class="arr" preserveAspectRatio="none"><path d="M1 5h55" stroke="currentColor" stroke-width="1.4"/><path d="M52 1.5 58 5l-6 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
  spark: `<svg viewBox="0 0 30 30" class="spark"><path d="M15 2v7M15 21v7M2 15h7M21 15h7M6 6l4 4M20 20l4 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`,
};

function typ(s) {
  const n = s.n, all = n + (s.x || "");
  if (/航|NH1770|IT736|MM9/.test(n)) return "air";
  if (s.t == "住宿" || /寄放|入住|放行李/.test(n)) return "hotel";
  if (/海豚/.test(n)) return "dolphin";
  if (/燈籠/.test(n)) return "lantern";
  if (/星巴克|咖啡/.test(n)) return "coffee";
  if (/包車|租車|自駕/.test(n)) return "car";
  if (/幻影島|竹富|離島碼頭/.test(n)) return "ship";
  if (/宮|寺|大社|神社/.test(n) && !/飯/.test(n)) return "shrine";
  if (/國際通|PARCO|市場|Mall|購物|MaxValu|超市|逛街/.test(n) && !/餐/.test(n)) return "cart";
  if (/餐|飯|冰|燒肉|茶屋|旬家|YAKINIKU|居酒屋|亭|午|晚/.test(n)) return "food";
  if (/國際通|PARCO|市場|Mall|購物|MaxValu|超市|逛街/.test(n)) return "cart";
  return "pin";
}
const mode = t => /步行|走/.test(t) && !/單軌|計程車|車程/.test(t) ? "walk" : /單軌/.test(t) ? "train" : /船/.test(t) ? "ship" : "car";

/* 轉乘框：「A→B 說明」拆成 A ──說明──> B */
function leg(tr, addr = "") {
  const ad = addr ? `<span class="la">${IC.pin}${e(addr)}</span>` : "";
  if (!tr) return addr ? `<div class="addr">${IC.pin}${e(addr)}</div>` : "";
  const m = tr.match(/^([^\s→，、（]{1,12})→([^\s，、（]{1,14})\s*(.*)$/);
  if (m) {
    const [, a, b, rest] = m;
    const short = rest.length <= 12;
    return `<div class="leg">${IC[mode(tr)]}<span class="pl">${e(a)}</span><span class="ar">${short ? `<small>${e(rest)}</small>` : ""}${IC.arrow}</span><span class="pl">${e(b)}</span>${ad}${short ? "" : `<div class="lr">${e(rest)}</div>`}</div>`;
  }
  return `<div class="leg">${IC[mode(tr)]}<span class="lt">${e(tr)}</span>${ad}</div>`;
}
/* 備註拆成勾選點 */
function notes(x) {
  if (!x) return "";
  return `<ul class="ck">${x.split(/；/).map(p => p.trim()).filter(Boolean).map(p => {
    if (/^－/.test(p)) return `<li class="sub"><i></i><span>${e(p.replace(/^－\s*/, ""))}</span></li>`;
    const m = p.match(/^([①-⑳])\s*(.*)$/);
    if (m) return `<li class="num"><b>${m[1]}</b><span>${e(m[2])}</span></li>`;
    return `<li class="${/⚠️|請先確認|需預約|要訂位/.test(p) ? "warn" : ""}">${IC.check}<span>${e(p.replace(/^⚠️\s*/, ""))}</span></li>`;
  }).join("")}</ul>`;
}

const WK = { "日": ["日", "Sun"], "一": ["月", "Mon"], "二": ["火", "Tue"], "三": ["水", "Wed"], "四": ["木", "Thu"], "五": ["金", "Fri"], "六": ["土", "Sat"] };
const TITLE = {
  "12/18": ["石垣島", "抵達石垣・幻影島＋竹富島"],
  "12/19": ["石垣島", "自駕：川平灣・玉取崎・八重山村・鍾乳洞"],
  "12/20": ["石垣 → 那霸", "飛往沖繩本島・波上宮・國際通"],
  "12/21": ["沖繩本島北部", "包車：古宇利・海豚・琉球燈籠節"],
  "12/22": ["那霸 → 桃園", "回家囉"],
};
const dayTitle = d => TITLE[d.k] || [d.k, ""];

function dayPage(d, n) {
  const stops = d.i.map(s => {
    const ty = typ(s), clock = /^\d{1,2}:\d{2}$/.test(s.t);
    return `<section class="stop ${ty}">
  <div class="ico">${IC[ty]}</div>
  <div class="bd">
    <h3>${clock ? `<time>${e(s.t)}</time>` : s.t ? `<span class="tag">${e(s.t)}</span>` : ""}<span class="nm">${e(s.n)}</span>${s.c ? `<span class="meet">${IC.flag}集合・出發</span>` : ""}</h3>
    ${leg(s.tr, s.a && !s.a.includes(s.n) && !s.n.includes(s.a) && !/地址：/.test(s.x || "") ? s.a : "")}
    ${notes(priv(s.n).length ? (s.x || "").split("；").map(p => p.replace(/[，,]?[^，,；]*請見訂(位|單)截圖/, "")).filter(Boolean).join("；") : s.x)}${priv(s.n).map(t => `<div class="conf">${IC.check}${e(t)}</div>`).join("")}
  </div>
</section>`;
  }).join("\n");
  return `<article class="day">
  ${dayHeader(d, n)}
  <div class="tl">${stops}</div>
</article>`;
}

function dayHeader(d, n, sub2) {
  const [mm, dd] = d.k.split("/");
  const [jw] = WK[d.w] || [d.w];
  const [place, sub] = dayTitle(d);
  return `<header class="dh">
    <div class="dl"><div class="dayno">${IC.spark}DAY ${n}${IC.spark}</div><div class="swash"></div><div class="place">${e(sub2 || place)}<span>${e(sub2 ? "ROUTE MAP" : sub)}</span></div></div>
    <div class="dr"><div class="date">${mm}.${dd}（${e(d.w)}）</div><div class="badges"><b>${jw}</b><b>曜</b><b>日</b></div></div>
  </header>`;
}

/* ---------- 其他頁面 ---------- */
const sec = (title, en, body, cls = "") => `<article class="guide ${cls}"><h2 class="gh"><span>${e(title)}</span><small>${e(en)}</small></h2>${body}</article>`;

const cover = `<article class="cover">
  <div class="sun"></div>
  <div class="ctop">${IC.spark}<span>TRAVEL BOOK</span>${IC.spark}</div>
  <h1><span class="en">Okinawa</span><span class="zh">石垣島・沖繩</span></h1>
  <div class="cdate">${YEAR}.12.18 — 12.22</div>
  <div class="cday">5 days ・ 4 nights</div>
  <svg class="waves" viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0 20c25 0 25-12 50-12s25 12 50 12 25-12 50-12 25 12 50 12 25-12 50-12 25 12 50 12" /><path d="M0 38c25 0 25-12 50-12s25 12 50 12 25-12 50-12 25 12 50 12 25-12 50-12 25 12 50 12"/><path d="M0 56c25 0 25-12 50-12s25 12 50 12 25-12 50-12 25 12 50 12 25-12 50-12 25 12 50 12"/></svg>
  <div class="cicons">${[IC.air, IC.ship, IC.shrine, IC.food, IC.dolphin, IC.lantern, IC.cart].join("")}</div>
  <div class="members">${MEMBERS.map(m => `<span>${e(m)}</span>`).join("")}</div>
</article>`;

const overview = sec("行程總覽", "ITINERARY", `<div class="ov">${D.map((d, i) => {
  const [mm, dd] = d.k.split("/"), [place, sub] = dayTitle(d);
  const keys = d.i.filter(s => s.t != "住宿").map(s => s.n.replace(/（.*?）|\(.*?\)/g, "").split(/[：:]/).pop().trim());
  const stay = d.i.find(s => s.t == "住宿");
  return `<div class="ovr"><div class="ovd"><b>DAY ${i + 1}</b><span>${mm}.${dd}</span><em>${WK[d.w]?.[0] || d.w}曜日</em></div>
  <div class="ovb"><div class="ovt">${e(place)}｜${e(sub)}</div><div class="ovk">${keys.map(e).join(" ・ ")}</div>${stay ? `<div class="ovs">${IC.hotel}${e(stay.n)}</div>` : ""}</div></div>`;
}).join("")}</div>
<div class="mini"><h4>${IC.hotel}住宿</h4>${HT.map(h => `<div class="kv"><b>${e(h[0])}</b><span>${e(h[1])}</span></div>`).join("")}</div>`);

const flights = sec("航班與入境", "FLIGHTS", `${FL.map(f => `<div class="flt">${IC.air}<div><div class="fh"><b>${e(f[0])}</b><span>${e(f[1])}</span></div><div class="fr">${e(f[2])}</div><div class="fm">行李 ${e(f[3])}　｜　${e(f[4])}</div></div></div>`).join("")}
<div class="box imm"><h4>${IC.flag}入境流程（參考）</h4>${IMM.replace(/<h2>.*?<\/h2>/, "").replace(/<div class="card">|<\/div>$/g, "").replace(/style="[^"]*"/g, "")}</div>`);

const transport = sec("交通建議", "TRANSPORT", `${DT.map(g => `<div class="tp"><h4>${IC[g[0].includes("通用") ? "check" : "car"]}${e(g[0])}</h4><p>${e(g[1])}</p></div>`).join("")}
<div class="box"><h4>${IC.car}地面交通</h4>${GT.map(g => `<p>${e(g[0])}</p>`).join("")}</div>`);

const bookings = sec("訂位清單", "RESERVATIONS", `<table class="bk"><thead><tr><th></th><th>日期</th><th>項目</th><th>備註</th></tr></thead><tbody>${BK.map(b => `<tr><td><i class="cb${/^已訂位/.test(b[4]) ? " on" : ""}"></i></td><td class="nw">${e(b[2])}<small>${e(b[1])}</small></td><td><b>${e(b[3])}</b></td><td class="${/⚠️/.test(b[4]) ? "wn" : ""}">${e(b[4].replace(/⚠️\s*/g, ""))}${priv(b[3]).map(t => `<small class="cf">${e(t)}</small>`).join("")}</td></tr>`).join("")}</tbody></table>
<div class="fill"><span>訂位代號 / 備註</span>${"<i></i>".repeat(Math.max(0, 10 - BK.length))}</div>`);

const coupons = sec("優惠券", "COUPONS", `${CP.map(c => `<div class="cp"><h4>${IC.cart}${e(c[0])}</h4><p>${e(c[1])}</p><p class="note">${e(c[2].replace(/^⚠️\s*/, ""))}</p></div>`).join("")}<p class="hint">優惠券需在店內掃描條碼，請帶手機原圖出示，這裡只整理重點。</p>`);

const BG = { "必買": ["cart", "必買推薦"], "店家": ["pin", "推薦店家"], "注意": ["flag", "注意事項"] };
const buyKinds = [...new Set(["必買", "店家", "注意", ...BUY.map(r => r[0] || "其他")])];
const shopping = sec("必買推薦 & 注意事項", "SHOPPING & TIPS", buyKinds.map(k => {
  const rs = BUY.filter(r => (r[0] || "其他") == k);
  if (!rs.length) return "";
  const [ic, title] = BG[k] || ["check", k];
  return `<div class="bg"><h4 class="bgh">${IC[ic]}${e(title)}</h4>${rs.map(r => `<div class="by ${k == "注意" ? "warn" : ""}"><div class="byh"><i class="cb"></i><b>${e(r[1])}</b>${r[4] ? `<span class="bd8">${e(r[4])}</span>` : ""}</div><div class="byw">${IC.pin}${e(r[2])}</div><p>${e(r[3])}</p></div>`).join("")}</div>`;
}).join("") + `<div class="fill"><span>想買的東西 / 新發現</span>${"<i></i>".repeat(4)}</div>`);

const JCAT = ["日常", "購物", "交通", "問路", "公共運輸"];
const japanese = sec("旅遊日語", "JAPANESE", JCAT.map(c => `<div class="jg"><h4>${e(c)}</h4>${JP.filter(p => (p[3] || "日常") == c).map(p => `<div class="jp"><span class="zh">${e(p[0])}</span><span class="ja">${e(p[1])}</span><span class="ro">${e(p[2])}</span></div>`).join("")}</div>`).join(""), "jpp");

const packing = sec("行李清單", "PACKING LIST", `<div class="pk">${PACK.map(p => `<label><i class="cb"></i>${e(p)}</label>`).join("")}${"<label><i class=\"cb\"></i><u></u></label>".repeat(6)}</div>
<div class="mini"><h4>${IC.flag}旅伴</h4><div class="mem">${MEMBERS.map(m => `<span>${e(m)}</span>`).join("")}</div></div>
<div class="fill"><span>緊急聯絡 / 備忘</span>${"<i></i>".repeat(6)}</div>`);

const notesPage = i => `<article class="guide memo"><h2 class="gh"><span>旅行筆記</span><small>MEMO ${i}</small></h2><div class="lines">${"<i></i>".repeat(17)}</div></article>`;
const back = `<article class="back"><div class="bk-in">${IC.spark}<p>めんそーれ！</p><span>石垣島・沖繩　${YEAR}.12.18 — 12.22</span><small>行程時間與車程多為預估，請以當天地圖 App 與店家公告為準。</small></div></article>`;

/* ---------- 樣式 ---------- */
const CSS = `
@page{size:148mm 210mm;margin:10mm;background:#fbf3e6;
  @bottom-center{content:counter(page);font:600 8.5pt "Kalam","Huninn",sans-serif;color:#c9565f;}}
@page cover{margin:0;@bottom-center{content:none}}
@page back{margin:0;@bottom-center{content:none}}
:root{--bg:#fbf3e6;--red:#c9565f;--pink:#e07b82;--soft:#f3c9c6;--tx:#3d302b;--mu:#8a7469;--gold:#c08a25;--line:#d9a3a3;--sea:#6aa9a8}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;background:var(--bg);color:var(--tx)}
body{font:9.2pt/1.5 "Huninn","WenQuanYi Zen Hei",sans-serif}
.i{width:1em;height:1em;flex:none}
article{break-before:page;width:128mm}
.cover,.back{width:148mm}
article:first-child{break-before:auto}

/* 封面 */
.cover,.back{page:cover;height:210mm;position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;text-align:center;padding:30mm 12mm 0}
.back{page:back;justify-content:center;padding:0}
.cover .sun{position:absolute;top:-30mm;right:-25mm;width:95mm;height:95mm;border-radius:50%;background:radial-gradient(circle,#f6d5cc 0 55%,#f9e4da 56% 70%,transparent 71%)}
.ctop{display:flex;align-items:center;gap:3mm;color:var(--red);font:700 10pt "Kalam",sans-serif;letter-spacing:.35em;position:relative}
.spark{width:5mm;height:5mm;color:#e7b54a}
.cover h1{margin:6mm 0 0;position:relative;line-height:1}
.cover h1 .en{display:block;font:700 46pt "Kalam",cursive;color:var(--pink);text-shadow:2px 2px 0 #f4cfcb;transform:rotate(-4deg)}
.cover h1 .zh{display:block;font-size:24pt;letter-spacing:.12em;margin-top:6mm;color:var(--tx)}
.cdate{margin-top:7mm;font:700 15pt "Kalam",sans-serif;color:var(--red);letter-spacing:.06em}
.cday{color:var(--mu);font-size:9pt;letter-spacing:.2em;margin-top:1mm}
.waves{width:118%;height:24mm;margin-top:12mm;fill:none;stroke:var(--sea);stroke-width:2.4;stroke-linecap:round;opacity:.75}
.cicons{display:flex;gap:4.5mm;color:var(--red);font-size:8mm;margin-top:9mm}
.members{position:absolute;bottom:16mm;display:flex;gap:3mm}
.members span,.mem span{border:1.4px solid var(--red);color:var(--red);border-radius:99px;padding:1mm 3.6mm;font-size:9.5pt}
.bk-in{display:flex;flex-direction:column;align-items:center;gap:3mm;padding:0 18mm}
.bk-in .spark{width:9mm;height:9mm}
.bk-in p{font:700 26pt "Kalam","Huninn",sans-serif;color:var(--pink);margin:0}
.bk-in span{color:var(--red);font-size:10pt}
.bk-in small{color:var(--mu);font-size:7.5pt;margin-top:6mm}

/* 每日頁首 */
.dh{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:3mm}
.dayno{display:flex;align-items:center;gap:1.5mm;font:700 31pt/1 "Kalam",cursive;color:var(--pink);text-shadow:1.6px 1.6px 0 #f2c7c3;letter-spacing:.04em}
.dayno .spark{width:4.4mm;height:4.4mm}
.swash{height:2.2mm;width:44mm;margin:1mm 0 0 5mm;border-radius:50%;background:linear-gradient(90deg,transparent,#f0b8b6 15%,#f0b8b6 85%,transparent);transform:rotate(-2deg)}
.place{margin:2mm 0 0 5mm;font-size:11pt;font-weight:700}
.place span{display:block;font-size:8.3pt;font-weight:400;color:var(--mu)}
.dr{text-align:right;padding-top:1mm}
.date{font:700 15pt "Kalam","Huninn",sans-serif;color:var(--red);font-style:italic}
.badges{display:flex;gap:1.6mm;justify-content:flex-end;margin-top:1.5mm}
.badges b{width:8.6mm;height:8.6mm;border-radius:50%;background:var(--red);color:#fdf3e8;display:grid;place-items:center;font-size:11pt;box-shadow:inset 0 0 0 .7mm #e3868c}

/* 時間軸 */
.tl{position:relative}
.stop{display:flex;gap:2.6mm;position:relative;break-inside:avoid;padding-bottom:2.4mm}
.stop::before{content:"";position:absolute;left:4.1mm;top:9mm;bottom:-.4mm;border-left:1.3mm solid var(--soft);border-radius:1mm}
.stop:last-child::before{display:none}
.ico{width:8.4mm;height:8.4mm;flex:none;color:var(--red);display:grid;place-items:center;font-size:7.8mm;position:relative;z-index:1}
.bd{flex:1;min-width:0;padding-top:.6mm}
h3{margin:0;font-size:16pt;line-height:1.3;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 2mm}
h3 time{font:700 16pt "Kalam","Huninn",sans-serif;color:var(--tx);letter-spacing:.02em}
.tag{font-size:10pt;color:#fff;background:var(--pink);border-radius:99px;padding:.2mm 2.2mm;align-self:center}
.meet{display:inline-flex;align-items:center;gap:.8mm;font-size:7.4pt;color:var(--red);border:1px solid var(--red);border-radius:99px;padding:0 1.8mm;align-self:center;font-weight:400}
.leg{margin:1mm 0 .6mm;border:1.2px dashed #c9a49c;border-radius:2.2mm;padding:1mm 2.4mm;display:flex;flex-wrap:wrap;align-items:center;gap:1mm 1.6mm;font-size:8.4pt;color:var(--tx);background:rgba(255,255,255,.35)}
.leg>.i{font-size:4.6mm;color:var(--red)}
.leg .pl{font-weight:700}
.leg .ar{display:inline-flex;flex-direction:column;align-items:center;color:var(--mu);min-width:11mm}
.leg .ar small{font-size:6.8pt;line-height:1;color:var(--gold);white-space:nowrap}
.arr{width:12mm;height:2.2mm}
.leg .lr{flex-basis:100%;font-size:7.6pt;color:var(--mu);padding-left:6.2mm;line-height:1.4}
.leg .lt{flex:1;line-height:1.4}
.la{margin-left:auto;display:inline-flex;align-items:center;gap:.8mm;font-size:6.9pt;color:var(--mu);padding-left:2mm}.la .i{font-size:3mm;color:#d5a09f}
.ck{list-style:none;margin:.6mm 0 0;padding:0}
.ck li{display:flex;gap:1.3mm;font-size:7.9pt;line-height:1.4;color:#5b4a42;margin:.2mm 0}
.ck .i{color:#9bb08a;margin-top:.5mm;font-size:3.4mm}
.ck li.warn span{color:var(--red)}
.ck li.warn .i{color:var(--red)}
.ck li.num{padding-left:4.6mm;font-weight:700;color:var(--tx)}.ck li.num b{color:var(--red);font-weight:700;width:3.6mm}
.ck li.sub{padding-left:9mm;font-size:7.6pt;color:var(--mu)}.ck li.sub i{width:1.2mm;height:1.2mm;border-radius:50%;background:var(--pink);margin-top:1.8mm;flex:none}
.addr{display:flex;align-items:center;gap:1mm;font-size:7.2pt;color:var(--mu);margin-top:.8mm}
.addr .i{font-size:3.2mm;color:#d5a09f}

/* 指南頁 */
.gh{display:flex;align-items:baseline;gap:3mm;margin:0 0 4mm;border-bottom:1.4px dashed var(--line);padding-bottom:1.5mm}
.gh span{font-size:17pt;color:var(--red)}
.gh small{font:700 10pt "Kalam",sans-serif;color:var(--pink);letter-spacing:.2em}
h4{display:flex;align-items:center;gap:1.6mm;margin:0 0 1.2mm;font-size:10pt;color:var(--tx)}
h4 .i{color:var(--red);font-size:4.6mm}
.box,.mini{border:1.2px dashed #c9a49c;border-radius:3mm;padding:2.6mm 3.2mm;margin-top:4mm;background:rgba(255,255,255,.35);break-inside:avoid}
.box p{margin:.6mm 0;font-size:8.4pt}
.imm{font-size:8.4pt}.imm ol{margin:1.5mm 0 1.5mm 5mm;padding:0}.imm li{margin:.5mm 0}.imm .mu{color:var(--mu);font-size:8pt}
.kv{display:flex;gap:3mm;font-size:9pt;margin:.6mm 0}.kv b{color:var(--red);min-width:16mm}
.ov{display:flex;flex-direction:column;gap:2.4mm}
.ovr{display:flex;gap:3mm;break-inside:avoid}
.ovd{flex:none;width:19mm;border-radius:3mm;background:var(--red);color:#fdf3e8;text-align:center;padding:1.6mm 0;display:flex;flex-direction:column;justify-content:center}
.ovd b{font:700 11pt/1 "Kalam",sans-serif}.ovd span{font:700 10pt "Kalam",sans-serif}.ovd em{font-style:normal;font-size:7pt;opacity:.9}
.ovb{flex:1;border-bottom:1px dashed var(--line);padding-bottom:1.6mm}
.ovt{font-weight:700;font-size:9.6pt;color:var(--tx)}
.ovk{font-size:7.8pt;color:#5b4a42;line-height:1.45;margin-top:.5mm}
.ovs{display:flex;align-items:center;gap:1mm;font-size:7.6pt;color:var(--mu);margin-top:.6mm}.ovs .i{color:var(--red)}
.flt{display:flex;gap:3mm;align-items:flex-start;padding:2.2mm 0;border-bottom:1px dashed var(--line)}
.flt>.i{font-size:7mm;color:var(--red)}
.fh{display:flex;gap:2.5mm;align-items:baseline}.fh b{font:700 11pt "Kalam","Huninn",sans-serif;color:var(--red)}.fh span{font-weight:700;font-size:10pt}
.fr{font-size:9.4pt}.fm{font-size:8pt;color:var(--mu)}
.tp{margin-bottom:3mm;break-inside:avoid}.tp p{margin:0;font-size:8.4pt;line-height:1.55;padding-left:6.2mm;color:#5b4a42}
table.bk{width:100%;border-collapse:collapse;font-size:8pt}
.bk th{text-align:left;color:var(--red);font-weight:700;border-bottom:1.4px solid var(--red);padding:1mm}
.bk td{border-bottom:1px dashed var(--line);padding:1.5mm 1mm;vertical-align:top;line-height:1.4}
.bk td.wn{color:var(--red)}
.bk td small.cf{color:var(--red);font-size:7.2pt}
.cb.on{background:var(--red);box-shadow:inset 0 0 0 .6mm #fbf3e6}
.conf{display:inline-flex;align-items:center;gap:1.2mm;margin-top:.8mm;font-size:7.8pt;color:#fff;background:var(--red);border-radius:1.6mm;padding:.5mm 2.2mm}.conf .i{font-size:3.2mm}
.bk td.nw{white-space:nowrap;color:var(--red)}.bk td small{display:block;color:var(--mu);font-size:6.8pt}
.cb{display:inline-block;width:3.4mm;height:3.4mm;border:1.3px solid var(--red);border-radius:.8mm;flex:none;vertical-align:-.5mm}
.fill{margin-top:5mm}.fill span{font-size:8.4pt;color:var(--red)}.fill i{display:block;height:7mm;border-bottom:1px dashed var(--line)}
.cp{border:1.2px dashed #c9a49c;border-radius:3mm;padding:2.6mm 3.2mm;margin-bottom:3mm;background:rgba(255,255,255,.35);break-inside:avoid}
.cp p{margin:.4mm 0;font-size:8.4pt;line-height:1.55}.cp .note{color:var(--red);font-size:7.8pt}
.hint{font-size:7.8pt;color:var(--mu)}
.bg{margin-bottom:3mm}.bgh{color:var(--red);break-after:avoid}
.by{border-bottom:1px dashed var(--line);padding:1.4mm 0 1.6mm;break-inside:avoid}
.byh{display:flex;align-items:center;gap:1.8mm;font-size:9.2pt}.byh b{flex:1}
.bd8{font:700 7.6pt "Kalam","Huninn",sans-serif;color:#fff;background:var(--pink);border-radius:99px;padding:0 2mm}
.byw{display:flex;align-items:center;gap:1mm;font-size:7.4pt;color:var(--mu);margin:.4mm 0 0 5.2mm}.byw .i{color:#d5a09f;font-size:3mm}
.by p{margin:.3mm 0 0 5.2mm;font-size:8pt;line-height:1.5;color:#5b4a42}
.by.warn p{color:var(--red)}
.jg{margin-bottom:2.6mm}.jg h4{break-after:avoid}
.jg h4{background:var(--red);color:#fdf3e8;display:inline-block;border-radius:99px;padding:.3mm 3mm;font-size:8.6pt;margin-bottom:1mm}
.jp{display:grid;grid-template-columns:31mm 1fr;column-gap:3mm;padding:.7mm 0;border-bottom:1px dashed #e6c9c4;break-inside:avoid}
.jp .zh{grid-row:span 2;font-size:8.4pt;color:#5b4a42}
.jp .ja{font-size:9.4pt;font-weight:700;font-family:"Huninn","WenQuanYi Zen Hei",sans-serif}
.jp .ro{font-size:7pt;color:var(--mu);line-height:1.2}
.pk{display:grid;grid-template-columns:1fr 1fr;gap:2.4mm 5mm}
.pk label{display:flex;align-items:center;gap:2mm;font-size:9.4pt;border-bottom:1px dashed var(--line);padding-bottom:1.2mm}
.pk u{flex:1}
.mem{display:flex;gap:2.5mm;margin-top:1mm}
.lines i{display:block;height:9mm;border-bottom:1px dashed var(--line)}
`;

/* 細項字級 13pt（Kelly 指定） */
const DETAIL_CSS = `
.day .ck li,.day .ck li.sub,.day .ck li.num{font-size:13pt;line-height:1.32;margin:0}
.day .stop{padding-bottom:1.2mm}.day .leg{margin:.8mm 0 .4mm}
.day .ck .i{font-size:5mm;margin-top:.8mm}.day .ck li.sub i{margin-top:3mm;width:1.6mm;height:1.6mm}
.day .ck li.num b{width:6mm}.day .ck li.sub{padding-left:11mm}.day .ck li.num{padding-left:6mm}
.day .leg{font-size:13pt;gap:1mm 2mm}.day .leg>.i{font-size:6mm}.day .leg .lr{font-size:13pt;padding-left:8mm}
.day .leg .ar small{font-size:10pt}.day .arr{width:14mm;height:3mm}
.day .la{font-size:13pt}.day .la .i{font-size:4.6mm}
.day .addr{font-size:13pt}.day .addr .i{font-size:4.6mm}
.day .conf{font-size:13pt;padding:.8mm 2.6mm}.day .conf .i{font-size:4.6mm}
.day .meet{font-size:10pt}
.day .dh{margin-bottom:1.5mm}.day .place{margin-top:1mm}.day .swash{margin-top:.4mm}
.day .stop{break-inside:auto}.day .stop h3{break-after:avoid}.day .stop .leg{break-inside:avoid}.day .ck li{break-inside:avoid}.day .conf{break-inside:avoid}
`;

/* ---------- 組合 ---------- */
function html(fontCss = "", pad = 0) {
  const body = [cover, overview, ...D.flatMap((d, i) => [dayPage(d, i + 1), mapPage(d, i + 1, dayHeader(d, i + 1, "路線地圖"))]), flights, transport, bookings, coupons, shopping, japanese, packing,
    ...Array.from({ length: pad }, (_, i) => notesPage(i + 1)), back].join("\n");
  return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>石垣島・沖繩 旅遊手冊（A5）</title>
<style>${fontCss}</style><style>${CSS}${DETAIL_CSS}${MAP_CSS}</style></head>
<body>${body}</body></html>`;
}

/* 字型子集：Huninn（粉圓）＋ Kalam，只下載用到的字 */
async function fonts(text) {
  const dir = path.join(here, "fonts");
  fs.mkdirSync(dir, { recursive: true });
  const chars = [...new Set(text)].filter(c => c.codePointAt(0) > 31).sort().join("");
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
  const out = [];
  for (const [fam, w] of [["Huninn", "400"], ["Kalam", "700"]]) {
    const sub = fam == "Kalam" ? chars.replace(/[^\x20-\x7e·・—]/g, "") : chars;
    const h = crypto.createHash("md5").update(sub).digest("hex").slice(0, 8);
    const file = path.join(dir, `${fam}-${w}-${h}.woff2`);
    if (!fs.existsSync(file)) {
      try {
        const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${fam}:wght@${w}&text=${encodeURIComponent(sub)}`, { headers: { "User-Agent": UA } })).text();
        const url = (css.match(/url\((https:[^)]+)\)/) || [])[1];
        if (!url) throw new Error("no font url");
        fs.writeFileSync(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
        for (const f of fs.readdirSync(dir)) if (f.startsWith(`${fam}-${w}-`) && f !== path.basename(file)) fs.unlinkSync(path.join(dir, f));
      } catch (x) {
        const old = fs.readdirSync(dir).find(f => f.startsWith(`${fam}-${w}-`));
        console.warn(`⚠️ 無法下載 ${fam} 字型（${x.message}）${old ? "，改用舊的子集" : "，改用系統字型"}`);
        if (!old) continue;
        out.push(`@font-face{font-family:"${fam}";font-weight:${w == "700" ? "100 900" : "100 900"};src:url("fonts/${old}") format("woff2")}`);
        continue;
      }
    }
    out.push(`@font-face{font-family:"${fam}";font-weight:100 900;src:url("fonts/${path.basename(file)}") format("woff2")}`);
  }
  return out.join("\n");
}

async function main() {
  const { chromium } = require("playwright");
  const textOf = h => h.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"') + "0123456789MEMO " + MAP_TEXT;
  const fontCss = await fonts(textOf(html("", 4)));
  const htmlFile = path.join(here, "booklet.html"), pdfFile = path.join(here, "okinawa-booklet-a5.pdf");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async pad => {
    fs.writeFileSync(htmlFile, html(fontCss, pad));
    await page.emulateMedia({ media: "print" });
    await page.goto("file://" + htmlFile, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // 每日行程自動縮放：剛好超出一點點的，縮小到剛好塞滿整頁
    await page.evaluate(() => {
      const mm = 96 / 25.4, H = (210 - 20) * mm;
      for (const a of document.querySelectorAll("article.day")) {
        const h = a.getBoundingClientRect().height, n = h / H;
        const target = Math.max(1, Math.round(n + 0.2));
        const z = Math.min(1, (target * H * (target > 1 ? 0.84 : 0.97)) / h);
        if (false && z < 1 && z > 0.76) /* 主標題固定 16pt，不再縮放 */ { a.style.zoom = z.toFixed(3); a.style.width = (128 / z).toFixed(2) + "mm"; }
      }
    });
    return page.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
  };
  // 先算頁數，再補筆記頁讓總頁數是 4 的倍數（方便騎馬釘裝訂）
  const { PDFDocumentCount } = { PDFDocumentCount: b => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length };
  let n = PDFDocumentCount(await render(0));
  const MAX_MEMO = 1; // Kelly 只要 1 頁旅行筆記，不再補成 4 的倍數
  const pad = MAX_MEMO;
  n = PDFDocumentCount(await render(pad));
  await browser.close();
  console.log(`✅ ${path.relative(process.cwd(), pdfFile)}：${n} 頁（含 ${pad} 頁筆記）`);
}
main().catch(x => { console.error(x); process.exit(1); });
