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
import { mapPage, MAP_CSS, MAP_TEXT, GMAP_CSS, placePage, PLACE_CSS } from "./maps.mjs";
import { spotPage, SPOT_CSS, SPOT_TEXT } from "./spots.mjs";
const SPOT_PAGES = { "12/18": [[["taketomi"], "竹富島 攻略", "紅瓦村落 × 水牛車"]], "12/20": [[["naminoue"], "波上宮 攻略", "蓋在海邊懸崖上的神社"], [["kokusai"], "國際通 攻略", "那霸最熱鬧的商店街"]], "12/21": [[["kouri"], "古宇利島 攻略", "海膽蓋飯 × 海洋塔"], [["parco"], "PARCO CITY 攻略", "包車終點的晚餐購物"]] };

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
  if (/竹富|離島碼頭/.test(n)) return "ship";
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
  "12/18": ["石垣島", "抵達石垣・竹富島水牛車"],
  "12/19": ["石垣島", "自駕：鐘乳洞・八重山村・川平灣"],
  "12/20": ["石垣 → 那霸", "飛往沖繩本島・波上宮・國際通"],
  "12/21": ["沖繩本島北部", "包車：古宇利島・海洋塔・琉球燈籠節"],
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
    <div class="dl"><div class="dayno">${IC.spark}DAY ${n}${IC.spark}</div><div class="swash"></div><div class="place">${e(sub2 || place)}<span>${e(sub2 ? (sub2 == "路線地圖" ? "ROUTE MAP" : "TIMETABLE") : sub)}</span></div></div>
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
.day .ck li,.day .ck li.sub,.day .ck li.num{font-size:13pt;line-height:1.27;margin:0}
.day .stop{padding-bottom:.8mm}.day .leg{margin:.8mm 0 .4mm}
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
/* ================= 騎馬釘版面（預覽）：每天一個跨頁 ================= */
// 左頁：原本時間表（時間、地點、交通）＋要注意／調整的地方（⚠）；右頁：A／B 方案與怎麼選（只是備註，不改時間表）
const MARKS = {
  "12/18": [[/寄放行李/, "交通二選一（見右頁 ①）"], [/水牛車/, "12 月風大可能停航，前一天看業者通知"], [/USHIGAKI/, "走路或計程車（見右頁 ③）"]],
  "12/19": [[/租車取車/, "東橫INN→市內店約 1 公里，拖行李建議計程車"], [/鐘乳洞/, "09:00 取車要辦手續，約 09:40 才到"], [/川平灣/, "這天行程沒有排午餐（見右頁 ②）"], [/開到川平/, "入住後開回市區約 30–40 分，建議 17:00 前出發"], [/あだん亭/, "週六晚上建議先訂位；回川平的計程車先約好"]],
  "12/20": [[/早餐＋退房/, "這天沒有車，前一晚請飯店叫好計程車"], [/旬家/, "09:35 前從飯店出發（約 45–50 分），前一晚訂好大型計程車"], [/OMO5 放行李/, "看當天時間決定（見右頁 ①）"]],
  "12/21": [[/Potama/, "營業時間各來源不一，請先確認"], [/達磨峰/, "FunPass 兌換口金包（每天限 100 個）"], [/海洋塔/, "出示 FunPass App QR code 入場"], [/錦屋/, "海膽有季節限制，出發前打電話問（見右頁 ①）"], [/燈籠節/, "16:10 到、17:30 才點燈，中間約 80 分（見右頁 ②）"], [/PARCO/, "週一晚上 58 號往南可能塞車"]],
  "12/22": [[/MM921/, "那霸機場 6:00 才開門；單軌首班趕不上，前一晚預約計程車"]],
};
const OPTS = {
  "12/18": [
    ["機場 → 東橫INN（09:45）", ["計程車：從新石垣機場約 30 分、一台約 ¥3,000–3,500，4 人＋行李可能要兩台或大型車", "機場巴士：從新石垣機場到「石垣港離島ターミナル」約 35–45 分、¥500–540、只收現金，終點就在東橫INN 旁"], "行李多、想快 → A；行李少、想省錢 → B"],
    ["竹富島水牛車（13:00）", ["正常出航：照原定 13:00 集合、13:30 出發", "業者通知停航：依業者指示改期或退費，下午改走備用行程（見 DAY 1 備用行程頁）"], "前一天和當天早上看業者通知（12 月東北季風風大）"],
    ["晚餐 YAKINIKU USHIGAKI（19:00）", ["走路：從東橫INN 約 10–15 分，18:40 左右出門", "計程車：從東橫INN 約 5 分、一台約 ¥1,000 以內，請櫃台叫車"], "累了或下雨 → B"],
  ],
  "12/19": [
    ["東橫INN → Mirais 市內店（09:00）", ["計程車：從東橫INN 約 5 分（請櫃台叫車）", "走路：從東橫INN 約 1 公里，要拖著全部行李"], "有大行李 → A"],
    ["午餐（行程沒有排）", ["八重山村逛完（約 12:10）在旁邊 名蔵ドライブイン「あんぱる食堂」吃", "到川平再吃：看完川平灣約 13:35，到 15:00 入住前有空檔"], "餓了就 A；想多留時間給川平 → B；營業時間請先確認"],
    ["晚餐後回川平", ["吃完請あだん亭幫忙叫計程車（あだん亭→川平 約 30–40 分）", "先預約好計程車：あだん亭→川平 約 30–40 分、一台約 ¥5,000–6,000"], "石垣晚上叫車不容易 → 建議 B"],
  ],
  "12/20": [
    ["到那霸後（15:30 落地）", ["先搭計程車到 OMO5（約 15–20 分）放行李，再去波上宮", "不放行李：從機場直接搭計程車去波上宮，晚餐後再回 OMO5 入住"], "看當天實際下飛機的時間：16:00 前到得了 OMO5 → A；來不及 → B"],
  ],
  "12/21": [
    ["海膽蓋飯 錦屋（11:15）", ["有海膽：照原定吃海膽蓋飯", "沒有海膽：在錦屋改點其他海鮮丼，或換島上其他餐廳"], "12/20 晚上先打 080-9851-1100 問有沒有海膽"],
    ["燈籠節點燈前的空檔（16:10–17:30）", ["在村咲村 園區先逛", "附近的殘波岬看海景（從村咲村 車程約 5 分，日落約 17:45）"], "天氣好 → B；17:30 前回到燈籠節"],
    ["包車時間（09:00–約 19:30）", ["照原定：約 10.5 小時，已和司機談好以 10 小時費用計算", "塞車再延後：超過約定時間怎麼算，當天和司機確認"], "盡量照 19:30 在 PARCO CITY 結束 → A"],
  ],
  "12/22": [
    ["ANITA、小美 去機場（08:15 MM921）", ["前一晚預約計程車：OMO5→那霸機場 約 20 分", "單軌：從縣廳前站（OMO5 走約 10 分）搭，首班車可能趕不上國際線 06:15 報到"], "機場 6:00 才開門；國際線建議 06:15 前到 → A"],
    ["宜宜、Kelly 去機場（16:50 MM929）", ["計程車：OMO5→那霸機場 約 20 分", "單軌：OMO5 走約 10 分到縣廳前站，縣廳前站→那霸機場站約 13 分、¥290"], "行李多 → A；行李少 → B"],
  ],
};
function ttPage(d, n) {
  const marks = MARKS[d.k] || [];
  const rows = d.i.map(s => {
    const ty = typ(s), m = marks.filter(([re]) => re.test(s.n)).map(x => x[1]);
    const t = /^\d{1,2}:\d{2}/.test(s.t) ? `<time>${e(s.t)}</time>` : `<span class="tag">${e(s.t)}</span>`;
    return `<li class="${m.length ? "adj" : ""}"><div class="tt-t">${t}</div><div class="tt-i">${IC[ty]}</div><div class="tt-b"><b>${e(s.n)}</b>${s.tr ? `<small>${IC[mode(s.tr)] || ""}${e(s.tr)}</small>` : ""}${m.map(x => `<em>⚠ ${e(x)}</em>`).join("")}</div></li>`;
  }).join("");
  const [mm, dd] = d.k.split("/"), [place, sub] = dayTitle(d);
  return `<article class="day tt${d.i.length >= 10 ? " dense" : ""}"><header class="tth"><b>DAY ${n}</b><span class="ttd">${mm}.${dd}（${e(d.w)}）</span><span class="ttp">${e(place)}・時間表</span></header><ol class="ttl">${rows}</ol><p class="tt-f">⚠ ＝要注意或可以調整的地方・訂單號碼見「當天資訊」頁・地址電話見「地址・電話一覽」</p></article>`;
}
const BACKUP = { "12/18": { t: "竹富島停航時的備用行程（13:00–17:00，19:00 晚餐前回東橫INN）", xs: [
  ["退費／改期", "先在石垣港離島碼頭的「竹富町總合案內所」或聯絡業者確認；Klook／KKday 訂單依各平台停航規定辦理，每個人的訂單都要確認"],
  ["石垣港離島碼頭內：星ノ海天文館", "從集合處步行0分・10:30–18:00・大人約¥1,200，下雨也OK"],
  ["石垣市立八重山博物館", "從離島碼頭步行約10–15分・9:00–17:00（16:30 最後入館）・大人¥200・週一休（12/18 是週五）"],
  ["宮良殿內（傳統士族宅邸與庭園）", "從離島碼頭步行約15分・9:00–17:00・大人¥200・週二休"],
  ["Euglena Mall 商店街・公設市場・730 COURT 逛街", "從離島碼頭步行約5–10分・買伴手禮、吃冰；回東橫INN 步行約5分"],
], f: "營業時間與價格依官方公告為準，出發前再確認。" } };
const backupPage = (d, n) => `<article class="guide ab bkp"><h2 class="gh"><span>DAY ${n} 竹富島停航備用行程</span><small>${e(d.k)} PLAN B</small></h2>
  <p class="bk-lead">${IC.flag}${e(BACKUP[d.k].t)}</p>${BACKUP[d.k].xs.map(([a, b], i) => `<section class="abq bkr"><h4><b>${"①②③④⑤⑥"[i]}</b>${e(a)}</h4><p>${e(b)}</p><div class="pick"><label><i class="cb"></i>要去</label></div></section>`).join("")}
  <p class="ab-f">${e(BACKUP[d.k].f)} 時間表照原本安排，只有停航時才用這頁。</p></article>`;
function abPage(d, n) {
  const os = OPTS[d.k] || [];
  return `<article class="guide ab"><h2 class="gh"><span>DAY ${n} 方案與怎麼選</span><small>${e(d.k)} A / B</small></h2>
  ${os.map(([q, [a, b], how], i) => `<section class="abq"><h4><b>${"①②③④"[i]}</b>${e(q)}</h4><div class="abo"><div><i>A</i><p>${e(a)}</p></div><div><i>B</i><p>${e(b)}</p></div></div><div class="how"><span>怎麼選</span>${e(how)}</div><div class="pick"><label><i class="cb"></i>A</label><label><i class="cb"></i>B</label><span>當天決定：<u></u></span></div></section>`).join("")}
  <p class="ab-f">右頁都是備註，時間表照原本安排，不會因為這頁改變。</p></article>`;
}
const legsPage = sec("車程一覽", "DRIVE TIMES", D.map((d, i) => `<div class="lg"><h4>DAY ${i + 1}　${e(d.k)}</h4>${d.i.filter(s => s.tr).map(s => `<div class="lgr"><span class="lt">${e(s.t)}</span><span class="lic">${IC[mode(s.tr)] || ""}</span><span>${e(s.tr)}</span></div>`).join("")}</div>`).join(""), "legs");
const NIGHT = [
  ["出發前一晚（12/17）", ["IT736 06:35 起飛，確認去桃園 T1 的交通", "看 12/18 竹富島船班有沒有停航通知"]],
  ["12/18 晚上", ["明天 09:00 取車：台灣駕照正本＋日文譯本", "請櫃台明早幫忙叫計程車去 Mirais 市內店", "看天氣決定川平灣要不要坐玻璃船"]],
  ["12/19 晚上", ["請飯店訂好 12/20 09:35 去旬家（白保）的計程車，4 人＋行李建議大型車"]],
  ["12/20 晚上", ["打電話問錦屋有沒有海膽（080-9851-1100）", "和司機確認 09:00 達摩寺接送", "燈籠節空檔：先逛園區或去殘波岬"]],
  ["12/21 晚上", ["ANITA、小美：預約 12/22 清晨去機場的計程車", "整理行李（樂桃行李限制）"]],
];
const weatherPage = sec("天氣與每晚要決定的事", "WEATHER & TONIGHT", `<div class="wx"><div class="wxc"><b>石垣島</b><span>12 月中旬平均約 <em>20.6°C</em></span></div><div class="wxc"><b>那霸</b><span>12 月中旬平均約 <em>19.0°C</em></span></div></div>
<ul class="wxl"><li>白天短袖或薄長袖，早晚和海邊加一件薄外套</li><li>12 月吹東北季風，海上風浪大時船班可能停開</li><li>出發前三天再看一次天氣預報</li></ul>
${NIGHT.map(([t, xs]) => `<div class="nt"><h4>${IC.flag}${e(t)}</h4>${xs.map(x => `<label><i class="cb"></i>${e(x)}</label>`).join("")}</div>`).join("")}
<p class="hint">氣溫為氣象廳 12 月中旬平年值（石垣島、那霸），實際以當週預報為準。</p>`, "wxp");
const meal = (k, re) => { const d = D.find(x => x.k == k); const s = d && d.i.find(x => re.test(x.n)); return s ? `${s.t}　${s.n.replace(/^晚餐：|^午餐：/, "")}` : ""; };
const MEALS = [
  ["12/18", "—（早班機）", meal("12/18", /公設市場/), meal("12/18", /USHIGAKI/)],
  ["12/19", "東橫INN（含早餐）", "行程沒有排（見 DAY 2 右頁）", meal("12/19", /あだん亭/)],
  ["12/20", "石垣海景飯店（含不含早餐請看訂房）", meal("12/20", /旬家/), meal("12/20", /琉球之牛/)],
  ["12/21", meal("12/21", /Potama/), meal("12/21", /海膽/), meal("12/21", /PARCO/)],
  ["12/22", "—", "—", "—"],
];
const mealsPage = sec("三餐一覽", "MEALS", `<table class="ml"><thead><tr><th></th><th>早餐</th><th>午餐</th><th>晚餐</th></tr></thead><tbody>${MEALS.map(r => `<tr><th>${e(r[0])}</th>${r.slice(1).map(c => `<td>${e(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
<p class="hint">這趟沒有小孩同行，所以「孩子作息」這頁改成三餐一覽。</p>`, "mealp");
const PRE = ["台灣駕照正本＋日文譯本（12/19 自駕）", "每人買 FunPass 二合一（達摩口金包＋古宇利島海洋塔），在 App 輸入序號啟用", "島料理居酒屋 あだん亭：要不要訂位", "琉球燈籠節：入場方式與門票（線上購票較便宜）", "包車：確認司機可在達摩寺接送", "小美的 Klook 水牛車訂單：確認是否成立（12/16 前可免費取消）", "八重山村 KKday 票券：有沒有限定入場時段", "Visit Japan Web 入境資料", "網卡／eSIM", "日幣現金、信用卡", "旅平險"];
const prePage = sec("出發前清單", "BEFORE YOU GO", `<div class="pk big">${PRE.map(p => `<label><i class="cb"></i>${e(p)}</label>`).join("")}${"<label><i class=\"cb\"></i><u></u></label>".repeat(4)}</div>`, "prep");
const packingBig = sec("行李清單", "PACKING LIST", `<div class="pk big">${PACK.map(p => `<label><i class="cb"></i>${e(p)}</label>`).join("")}${"<label><i class=\"cb\"></i><u></u></label>".repeat(4)}</div>`, "packp");
const EMG = [
  ["警察", "110"], ["火警・救護車", "119"], ["海上事故", "118"],
  ["Japan Visitor Hotline（24 小時，有中文）", "050-3816-2787"],
  ["台北駐日經濟文化代表處 那霸分處", "098-862-7008"], ["那霸分處 急難救助（重大急難才撥）", "080-8056-0122"],
  ["東橫INN 沖繩石垣島（12/18）", "+81 980-88-1045"], ["石垣海景飯店（12/19）", "+81 980-88-2421"], ["OMO5 沖繩那霸（12/20–22）", "那霸市松山 1-3-16・電話見訂房信"],
  ["Mirais 租車 市內店（12/19）", "mirais.ishigakijima@bacar.jp"],
];
const ADDR = [
  ["12/18", "東橫INN 沖繩石垣島", "沖繩縣石垣市浜崎町3-2-12（〒907-0013）", "+81 980-88-1045"],
  ["12/19", "Mirais 租車 市內店", "石垣市大川314（〒907-0004）", "mirais.ishigakijima@bacar.jp"],
  ["12/19", "八重山村 Yaima Village", "石垣市名蔵967-1（〒907-0021）", ""],
  ["12/19", "島料理居酒屋 あだん亭", "石垣市大川430 1F 東", "+81 50-5484-9563"],
  ["12/19–20", "石垣海景飯店 Ishigaki Seaside Hotel", "石垣市川平154-12（〒907-0453）", "+81 980-88-2421"],
  ["12/20–22", "OMO5 沖繩那霸", "那霸市松山 1-3-16", "電話見訂房信"],
  ["12/21", "西來院 達摩寺（包車集合）", "那霸市首里", "+81-98-884-1077"],
  ["12/21", "出雲大社 沖繩分社", "那霸市古島1-16-13", "098-885-0346"],
  ["12/21", "錦屋 Nishikiya（海膽蓋飯）", "今歸仁村古宇利296", "080-9851-1100"],
  ["12/21", "體驗王國 村咲村（燈籠節）", "沖繩縣中頭郡讀谷村高志保1020-1", ""],
];
const emgPage = sec("緊急聯絡・地址電話", "EMERGENCY & ADDRESS", `<div class="em">${EMG.slice(0, 6).map(([a, b]) => `<div class="emr"><span>${e(a)}</span><b>${e(b)}</b></div>`).join("")}</div>
<h3 class="di-h">住宿・訂位・景點</h3><table class="ml ad"><tbody>${ADDR.map(r => `<tr><th>${e(r[0])}</th><td><b>${e(r[1])}</b><small>${e(r[2])}</small></td><td class="nw">${e(r[3])}</td></tr>`).join("")}</tbody></table>
`, "emp");

const addrPage = sec("地址・電話一覽", "ADDRESS BOOK", `<table class="ml ad"><tbody>${ADDR.map(r => `<tr><th>${e(r[0])}</th><td><b>${e(r[1])}</b><small>${e(r[2])}</small></td><td class="nw">${e(r[3])}</td></tr>`).join("")}</tbody></table>
<p class="hint">訂單號碼都在每天的「當天資訊」頁；其他地點用每天地圖頁的 QR code 開 Google 地圖導航。</p>`, "adp");
const sepPage = (t, en, note) => `<article class="guide sep"><div class="sep-in">${IC.spark}<h2>${e(t)}</h2><small>${e(en)}</small><p>${e(note)}</p></div></article>`;
const dayMemo = (d, n) => `<article class="guide memo"><h2 class="gh"><span>DAY ${n} 筆記</span><small>${e(d.k)} MEMO</small></h2><div class="lines">${"<i></i>".repeat(17)}</div></article>`;
const fillerPage = `<article class="guide memo"><h2 class="gh"><span>旅程筆記</span><small>MEMO</small></h2><div class="lines">${"<i></i>".repeat(17)}</div></article>`;

function html2(fontCss = "", pad = 1, fill = 0) {
  const body = [
    cover,
    overview, flights, bookings, legsPage,                         // 旅程資訊＋車程
    weatherPage,                                                   // 天氣與每晚要決定的事
    ...Array.from({ length: fill }, () => fillerPage),
    // 每天 4 頁：跨頁 1＝時間表｜路線地圖；跨頁 2＝A／B 方案｜景點攻略或當天筆記
    ...D.flatMap((d, i) => { const sp = SPOT_PAGES[d.k] || []; const [mm, dd] = d.k.split("/");
      const mh = `<header class="tth"><b>DAY ${i + 1}</b><span class="ttd">${mm}.${dd}（${e(d.w)}）</span><span class="ttp">${e(dayTitle(d)[0])}・路線地圖</span></header>`;
      return [...(PRE_FILL.includes(d.k) ? [fillerPage] : []), ttPage(d, i + 1), mapPage(d, i + 1, mh), abPage(d, i + 1), sp.length ? spotPage(...sp[0]) : dayMemo(d, i + 1)]; }),
    mealsPage, prePage, packingBig, emgPage,
    coupons, shopping, japanese,
    ...Array.from({ length: pad }, (_, i) => notesPage(i + 1)), back].join("\n");
  return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>石垣島・沖繩 旅遊手冊（A5）</title>
<style>${fontCss}</style><style>${CSS}${DETAIL_CSS}${MAP_CSS}${SPOT_CSS}${LAYOUT_CSS}${GMAP_CSS}</style></head>
<body>${body}</body></html>`;
}
const LAYOUT_CSS = `
.bk td{padding:1mm 1mm;line-height:1.32}
.tth{display:flex;align-items:baseline;gap:2.4mm;border-bottom:1.4px dashed var(--line);padding-bottom:1mm;margin-bottom:.6mm}.tth b{font:700 22pt/1 "Kalam",cursive;color:var(--pink);text-shadow:1.2px 1.2px 0 #f2c7c3}.tth .ttd{font:700 13pt "Kalam",cursive;color:var(--red)}.tth .ttp{font-size:11pt;color:var(--mu);margin-left:auto}
.ttl{list-style:none;margin:0;padding:0}
.ttl li{display:grid;grid-template-columns:15mm 7mm 1fr;gap:1.6mm;align-items:start;padding:.9mm 0;border-bottom:1px dashed #ecd6cc;break-inside:avoid}
.ttl li.adj{background:#fff4e2;border-radius:2mm}
.tt-t time{font:700 14pt/1.1 "Kalam",cursive;color:var(--red)}.tt-t .tag{display:inline-block;font-size:10pt;color:#fff;background:var(--pink);border-radius:2mm;padding:.2mm 1.6mm}
.tt-i .i{width:6mm;height:6mm;color:var(--red)}
.tt-b b{display:block;font-weight:400;font-size:13pt;line-height:1.25;color:var(--tx)}
.tt-b small{display:flex;gap:1mm;align-items:center;font-size:10pt;color:var(--mu);margin-top:.4mm}.tt-b small .i{width:4mm;height:4mm;flex:none}
.tt-b em{display:block;font-style:normal;font-size:10.5pt;color:#c46a1c;margin-top:.5mm}
.tt.dense .tt-b b{font-size:12pt;line-height:1.2}.tt.dense .tt-b small{font-size:9.4pt}.tt.dense .tt-b em{font-size:10pt}.tt.dense .ttl li{padding:.6mm 0}
.tt-f{font-size:8pt;color:var(--mu);margin:1.6mm 0 0}
.ab .abq{border:1.4px solid #f0d3c8;border-radius:3mm;background:#fffaf2;padding:1.8mm 2.4mm;margin-bottom:2.6mm;break-inside:avoid}
.ab h4{display:flex;gap:1.6mm;align-items:center;margin:0 0 1.4mm;font-size:12.5pt;font-weight:400;color:var(--red)}
.ab h4 b{font-weight:400}
.abo{display:grid;grid-template-columns:1fr 1fr;gap:2mm}
.abo>div{display:flex;gap:1.4mm;align-items:flex-start;background:#fff;border-radius:2mm;padding:1.2mm 1.6mm;font-size:10.5pt;line-height:1.35}
.abo i{flex:none;font:700 12pt/1 "Kalam",cursive;font-style:normal;color:#fff;background:#7cb7e0;border-radius:50%;width:6mm;height:6mm;text-align:center;line-height:6.4mm}
.abo>div+div i{background:#e9a46a}.abo p{margin:0}
.how{margin-top:1.4mm;font-size:10.5pt;color:var(--tx)}.how span{display:inline-block;background:var(--red);color:#fff;border-radius:2mm;padding:0 1.8mm;margin-right:1.6mm;font-size:9.5pt}
.pick{display:flex;gap:3mm;align-items:center;margin-top:1.2mm;font-size:10pt;color:var(--mu)}.pick label{display:flex;gap:1mm;align-items:center}.pick u{display:inline-block;width:30mm;border-bottom:1px solid #d9b9ad}
.ab-f{font-size:8.5pt;color:var(--mu)}.bk-lead{display:flex;gap:1.6mm;align-items:center;font-size:11pt;color:var(--red);margin:0 0 2.4mm}.bk-lead .i{width:5mm;height:5mm;flex:none}.bkr p{margin:0;font-size:11pt;line-height:1.4}.bkp .abq{margin-bottom:2.2mm}
.legs .lg{margin-bottom:2mm;break-inside:avoid}.legs h4{margin:0 0 .6mm;font-size:11.5pt;color:var(--red);font-weight:400}
.lgr{display:grid;grid-template-columns:13mm 5mm 1fr;gap:1mm;font-size:9.6pt;line-height:1.3;margin-bottom:.4mm}.lgr .lt{color:var(--red)}.lgr .i{width:4mm;height:4mm}
.wx{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-bottom:2mm}.wxc{background:#e9f4fa;border-radius:3mm;padding:2mm 3mm;text-align:center}.wxc b{display:block;font-weight:400;font-size:13pt;color:#3f8fc0}.wxc em{font:700 15pt "Kalam",cursive;font-style:normal;color:var(--red)}
.wxl{margin:0 0 2mm;padding-left:5mm;font-size:11pt;line-height:1.45}
.nt{margin-bottom:2mm}.nt h4{display:flex;gap:1.4mm;align-items:center;margin:0 0 .6mm;font-size:12pt;font-weight:400;color:var(--red)}.nt h4 .i{width:4.6mm;height:4.6mm}
.nt label,.pk.big label{display:flex;gap:2mm;align-items:flex-start;font-size:11.5pt;line-height:1.35;margin:0 0 1.2mm 1mm}
.pk.big{display:block;columns:1}.pk.big label{font-size:12.5pt;margin-bottom:2.2mm}.pk.big u{flex:1;border-bottom:1px solid #d9b9ad;height:5mm}
.nt .cb,.pk.big .cb,.pick .cb{flex:none;width:4.2mm;height:4.2mm;margin-top:.6mm}
.ml{width:100%;border-collapse:collapse;font-size:11pt;line-height:1.35}.ml th,.ml td{border-bottom:1px dashed #e3c3b8;padding:2.2mm 1.4mm;text-align:left;vertical-align:top}.ml thead th{color:var(--red);font-weight:400}.ml tbody th{color:var(--red);font-weight:400;white-space:nowrap}
.ad td,.ad th{padding:.8mm 1mm;font-size:9.6pt;line-height:1.25}.ad td b{display:block;font-weight:400;font-size:10.5pt}.ad td small{color:var(--mu);font-size:9pt}.ad td.nw{white-space:nowrap;font-size:9.4pt;color:var(--red)}
.em .emr{display:flex;justify-content:space-between;gap:3mm;align-items:baseline;border-bottom:1px dashed #e3c3b8;padding:2mm .5mm;font-size:11.5pt}.em .emr b{font:700 13pt "Kalam",cursive;color:var(--red);white-space:nowrap}
.sep{display:flex;align-items:center;justify-content:center}.sep-in{text-align:center;margin-top:60mm}.sep-in .spark{width:10mm;height:10mm}.sep-in h2{font-size:26pt;color:var(--red);font-weight:400;margin:2mm 0}.sep-in small{font:700 12pt "Kalam",cursive;color:var(--mu)}.sep-in p{font-size:10.5pt;color:var(--mu);margin-top:6mm;padding:0 10mm}
`;


/* 每日分類：當天的天氣、三餐、訂位、車程、今晚要確認的事 */
const WX = { "12/18": [["石垣島", "20.6"]], "12/19": [["石垣島", "20.6"]], "12/20": [["石垣島", "20.6"], ["那霸", "19.0"]], "12/21": [["那霸", "19.0"]], "12/22": [["那霸", "19.0"]] };
const WXTIP = { "12/18": "竹富島船班：海上風浪大時可能停開，出發前看港口公告", "12/19": "川平灣海邊風大，帶一件薄外套", "12/20": "那霸比石垣涼一點，傍晚逛國際通帶外套", "12/21": "古宇利島、燈籠節在戶外，晚上海風涼，帶外套", "12/22": "清晨出門較涼" };
function dayInfo(d, n) {
  const bk = BK.filter(b => b[2].startsWith(d.k));
  const legs = d.i.filter(s => s.tr);
  const ml = MEALS.find(r => r[0] == d.k);
  const nt = NIGHT.find(([t]) => t.startsWith(d.k));
  return `<article class="guide di"><h2 class="gh"><span>DAY ${n} 當天資訊</span><small>${e(d.k)} INFO</small></h2>
  <div class="di-wx">${WX[d.k].map(([a, t]) => `<div class="wxc"><b>${e(a)}</b><span>12 月中旬平均約 <em>${t}°C</em></span></div>`).join("")}</div>
  <p class="di-tip">${IC.flag}${e(WXTIP[d.k])}</p>
  ${ml && ml.slice(1).some(x => x && x != "—") ? `<h3 class="di-h">三餐</h3><div class="di-ml">${["早餐", "午餐", "晚餐"].map((k, i) => `<div><span>${k}</span>${e(ml[i + 1] || "—")}</div>`).join("")}</div>` : ""}
  ${bk.length ? `<h3 class="di-h">訂位</h3><table class="bk"><tbody>${bk.map(b => `<tr><td><i class="cb${/^已訂位/.test(b[4]) ? " on" : ""}"></i></td><td class="nw">${e(b[2].replace(d.k, "").trim() || "")}<small>${e(b[1])}</small></td><td><b>${e(b[3])}</b><div class="${/⚠️/.test(b[4]) ? "wn" : ""}">${e(b[4].replace(/⚠️\s*/g, ""))}</div>${priv(b[3]).map(t => `<small class="cf">${e(t)}</small>`).join("")}</td></tr>`).join("")}</tbody></table>` : ""}
  ${legs.length ? `<h3 class="di-h">車程</h3><div class="legs">${legs.map(s => `<div class="lgr"><span class="lt">${e(s.t)}</span><span class="lic">${IC[mode(s.tr)] || ""}</span><span>${e(s.tr)}</span></div>`).join("")}</div>` : ""}
  ${nt ? `<h3 class="di-h">今晚要確認</h3><div class="nt">${nt[1].map(x => `<label><i class="cb"></i>${e(x)}</label>`).join("")}</div>` : ""}
  </article>`;
}
// 列印版：頁面底色改白色，原本白色的卡片改成淡粉米色＋細框，在白紙上看得出層次
const WHITE_CSS = `
:root{--bg:#fff}html,body{background:#fff}@page{background:#fff}
.abo>div{background:#fdf1ec;border:1px solid #f1d2c8}
.ab .abq,.di-ml div{background:#fffaf6}
.mapday .mp.gm figcaption{background:#fdf1ec;border-bottom:1px solid #f1d2c8}
`;
// 大字版：主要文字 16pt、細項 13pt（地圖內的字不動）
const BIG_CSS = `
article:not(.cover):not(.back) :not(svg):not(svg *){font-size:15pt !important;line-height:1.22 !important}
article .gh span,article h3,article h4,article .tt-b b,article .tth b,article .ab h4,article .di-h,article .bkr h4,article .emr span,article .emr b,article .pk.big label,article .nt label,article .ml td b,article .jp .zh,article .jp .ja,article .flt .fh b,article .spot .sh .st span,article .spot .cn{font-size:18pt !important}
article .tth b{font-size:22pt !important}article .tt-t time{font-size:18pt !important}
article .gh small,article .tth .ttd,article .tth .ttp{font-size:15pt !important}
.ttl li{grid-template-columns:22mm 7mm 1fr}
.abo{grid-template-columns:1fr}
.di-ml{grid-template-columns:1fr}
.spot .art{height:26mm}.spot.one img.art,.spot.one .art{height:40mm}
.pk.big label:has(u),.fill{display:none}
article .tt-f{display:none}
.mapday .mp.gm svg{width:66% !important;height:auto !important;margin:0 auto;display:block}
.mapday .mkey,.mapday .gkey,.mapday p.mk{display:none}
.g-lb{font-size:6.5px !important;stroke-width:1.4px}
.mapday .mlg li,.mapday .mlg li *{font-size:12pt !important;line-height:1.2 !important}.g-qr span,.g-qr b{font-size:12pt !important}
.spot .tip li{font-size:15pt !important}.spot .card{padding-bottom:1mm}
.spot .art{height:18mm}.spot.one img.art,.spot.one .art{height:24mm}.spot .sh{margin-bottom:1.5mm}
.flt .fm,.flt .fr{font-size:12pt !important}
article.cover .ctop,article.cover .cday,article.cover .members span,article.back .bk-in small,article.back .bk-in span{font-size:12pt !important}article.back .bk-in span{font-size:14pt !important}
article li,article tr,article .card,article .abo>div,article .di-ml div,article .bkr,article .emr,article .tip,article .jp>div,article .ml tr,article .pk label,article figure,article .wxc{break-inside:avoid}
article h2,article h3,article h4,article .di-h{break-after:avoid}
.mapday svg .sb{display:none}
.spot .body,.spot.one .body{display:block !important}.spot .sc{height:auto !important}article .ab-f{display:none}
.bkp .bkr{position:relative}.bkp .bkr .pick{position:absolute;top:1.4mm;right:2.4mm;margin:0}.bkp .bkr h4{max-width:calc(100% - 20mm)}.bkp .abq{margin-bottom:1.4mm}
`;
const DI_CSS = `
.emp .em .emr{padding:1.1mm .5mm;font-size:10.5pt}.emp .em .emr b{font-size:12pt}.emp .di-h{margin-top:2.4mm}.emp .ad td,.emp .ad th{padding:.7mm 1mm}

.di .di-wx{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:2.4mm;margin-bottom:1.2mm}.di .wxc{background:#e9f4fa;border-radius:3mm;padding:.8mm 2.4mm;text-align:center}.di .wxc b{display:inline;font-weight:400;font-size:11pt;color:#3f8fc0;margin-right:2mm}.di .wxc span{font-size:10pt}.di .wxc em{font:700 14pt "Kalam",cursive;font-style:normal;color:var(--red)}
.di-tip{display:flex;gap:1.4mm;align-items:center;font-size:10pt;color:var(--mu);margin:0 0 1.2mm}.di-tip .i{width:4.4mm;height:4.4mm;color:var(--red);flex:none}
.di-h{font-size:11.5pt;font-weight:400;color:var(--red);margin:1.6mm 0 .6mm;border-bottom:1.2px dashed var(--line);padding-bottom:.4mm}
.di-ml{display:grid;grid-template-columns:repeat(3,1fr);gap:1.6mm}.di-ml div{background:#fffaf2;border:1px solid #f0d3c8;border-radius:2mm;padding:.8mm 1.4mm;font-size:9.4pt;line-height:1.25}.di-ml span{display:block;color:var(--red);font-size:9pt}
.di table.bk{font-size:8.6pt}.di .bk td{padding:.7mm 1mm;line-height:1.24}.di .bk td small.cf{display:block;line-height:1.2}.di .bk td .wn{color:var(--red)}.di .bk td b{font-weight:400;color:var(--tx);font-size:10pt}
.di .nt label{font-size:10.5pt;margin-bottom:.6mm}.di .lgr{font-size:8.8pt;line-height:1.2;margin-bottom:0}.di .lgr .i{width:3.6mm;height:3.6mm}
`;

/* ---------- 照片風格（THEME=clean）：白底、圓體粗標題＋星星、每天一個顏色的日期圓章、圓角標籤、時間軸、圓形照片、彩色虛線 ---------- */
const DC = ["#ef7a7a", "#f5a25d", "#eebb3a", "#86c06a", "#64b3dd"], DL = ["#fbd8d6", "#fde3cc", "#fbedc0", "#dcefcf", "#d3eaf7"];
const THEME = process.env.THEME == "clean";
const dayTint = i => h => THEME ? h.replace(/<article class="/g, `<article style="--dc:${DC[i]};--dl:${DL[i]}" class="`) : h;
const CN = "一二三四五六七";
const themeCover = () => `<article class="cover cv2">
  <div class="c2-top">TRAVEL BOOK</div>
  <h1><i>★</i>石垣島・沖繩<i>★</i></h1>
  <p class="c2-en">ISHIGAKI &amp; OKINAWA　${YEAR}</p>
  <div class="c2-days">${D.map((d, i) => { const [m, dd] = d.k.split("/"); return `<div style="--dc:${DC[i]};--dl:${DL[i]}"><b>${m}/${dd}</b><span>${e(dayTitle(d)[0])}</span></div>`; }).join("")}</div>
  <svg class="c2-fly" viewBox="0 0 120 30"><path d="M4 26C30 4 70 2 108 12" fill="none" stroke="#bbb" stroke-width=".8" stroke-dasharray="2.4 2"/><path d="M108 12l-5.5-4.2 1.3-.3 6.6 2.2 4.1-1.1c.9-.2 1.5.2 1.6.7.1.5-.3 1-1.1 1.3l-4.1 1.1-3.8 5.8-1.3.4 1.6-5.2z" fill="#f08c9c"/></svg>
  <div class="members">${MEMBERS.map((m, i) => `<span style="--dc:${DC[i % 5]}">${e(m)}</span>`).join("")}</div>
</article>`;
const themeBack = () => `<article class="back cv2b"><div class="bk-in"><div class="c2-dots">${DC.map(c => `<i style="background:${c}"></i>`).join("")}</div><p><i>★</i>めんそーれ！<i>★</i></p><span>石垣島・沖繩　${YEAR}.12.18 — 12.22</span><small>行程時間與車程多為預估，請以當天地圖 App 與店家公告為準。</small></div></article>`;
function themeHtml(h) {
  if (!THEME) return h;
  return h
    .replace(/<b>DAY (\d)<\/b><span class="ttd">(\d+)\.(\d+)（(.)）<\/span>/g, (m, n, mm, dd, w) => `<b class="dc">${mm}/${dd}</b><span class="ttd">第${CN[n - 1]}天・星期${w}</span>`)
    .replace(/<h2 class="gh"><span>DAY (\d) ([^<]*)<\/span><small>(\d+\/\d+)[^<]*<\/small><\/h2>/g, (m, n, t, k) => `<h2 class="gh dh"><b class="dc">${k}</b><span>${t}</span><em>第${CN[n - 1]}天</em></h2>`)
    .replace(/<h2 class="gh"([^>]*)><span>DAY (\d) ([^<]*)<\/span><small>[^<]*<\/small><\/h2>/g, (m, a, n, t) => `<h2 class="gh dh"${a}><b class="dc">DAY ${n}</b><span>${t}</span></h2>`)
    .replace(/"Kalam"/g, '"Noto Sans TC"').replace(/font-family:"Noto Sans TC";(font-weight:[^;]*;src:url\("fonts\/Kalam)/g, 'font-family:"Kalam";$1');
}
const THEME_CSS = `
:root{--bg:#fff;--red:#ef7a7a;--pink:#f08c8c;--soft:#e9e9e9;--tx:#4d4d4d;--mu:#9a9a9a;--line:#e6e6e6;--dc:#ef7a7a;--dl:#fbd8d6}
html,body{background:#fff;color:var(--tx)}@page{background:#fff;@bottom-center{color:#b5b5b5;font-family:"Noto Sans TC"}}
article h2,article h3,article h4,.tth,.gh span,.ttd,.dc,.tt-t time,.c2-days b{font-family:"Noto Sans TC","Huninn",sans-serif}
/* 標題：置中粗體＋黃色星星 */
.gh{justify-content:center;align-items:center;border:0 !important;gap:2.4mm;margin:0 0 4mm !important;padding:0 !important}
.gh span{color:#3d3d3d !important;font-weight:900;letter-spacing:.14em}
.gh::before,.gh::after{content:"★";color:#f6c445;font-size:20pt;line-height:1}
.gh small{display:none}
.gh.dh{justify-content:flex-start}.gh.dh::before,.gh.dh::after{content:none}
.gh.dh em{font-style:normal;color:var(--dc);margin-left:auto;font-size:15pt !important;font-weight:700;font-family:"Noto Sans TC"}
.gh.dh span{color:var(--dc) !important;letter-spacing:.08em}
/* 日期圓章 */
b.dc{flex:none;display:inline-flex;align-items:center;justify-content:center;width:14.5mm;height:14.5mm;border-radius:50%;background:var(--dc);color:#fff !important;font-weight:700;font-size:12pt !important;letter-spacing:0;text-shadow:none !important;line-height:1 !important}
.tth{align-items:center !important;border:0 !important;padding:0 0 1.6mm !important;margin-bottom:2mm !important;background:linear-gradient(var(--dl),var(--dl)) no-repeat 0 100%/100% 1.6px}
.tth .ttd{color:var(--dc) !important;font-weight:700;letter-spacing:.1em}
.tth .ttp{color:#9a9a9a !important}
/* 時間表：一條直線串起每一站 */
.ttl{position:relative;background:linear-gradient(var(--dl),var(--dl)) no-repeat 27mm 2mm/1.8px calc(100% - 4mm)}
.ttl li{border:0 !important;background:none !important}
.ttl li.adj{background:none !important}
.tt-t time{color:var(--dc) !important;font-weight:700}
.tt-t .tag,.tag{background:var(--dc) !important;border-radius:99px !important;padding:.3mm 2.4mm !important;color:#fff !important}
.tt-i{position:relative;z-index:1}.tt-i .i,.tt-i svg{background:#fff;border-radius:50%;box-shadow:0 0 0 1.2mm #fff}
.tt-b b{color:#3d3d3d}
.tt-b small{color:#9a9a9a}
.tt-b em{color:#e2775f}
/* 圓角彩色標籤 */
.abq h4,.di-h,.bkr h4{display:inline-block;background:var(--dc);color:#fff !important;border:0 !important;border-radius:4mm;padding:.6mm 4mm !important;margin:0 0 1.6mm !important;font-weight:700}
.abq h4 b,.bkr h4 b{color:#fff !important}
.abq,.bkr{background:none !important;border:0 !important;padding:0 !important;margin-bottom:3.2mm !important}
.abo>div,.ab .abq,.di-ml div{background:#f7f7f7 !important;border:0 !important;border-radius:3mm}
.abo>div i{background:var(--dc) !important;color:#fff}
.how span{background:none !important;color:var(--dc) !important;border:1.4px solid var(--dc);border-radius:99px}
.bk th{color:var(--dc) !important;border-bottom:1.6px solid var(--dl) !important}
.bk td{border-bottom:1px dashed #e6e6e6 !important}
.bk-lead{color:var(--dc) !important}
.di .wxc{background:var(--dl) !important}.di .wxc b,.di .wxc em{color:#5a5a5a !important}
.mapday .mlg,.placeday .pc li{background:#fff !important;border:1.6px dashed var(--dl) !important}
.placeday .pt b{background:var(--dc) !important}.placeday .pt span{color:var(--dc) !important}
.placeday .pc .pf{border-top:1px dashed #e6e6e6 !important}
/* 景點頁：照片裁成圓形 */
.spot .sh .st span{color:#3d3d3d !important;font-family:"Noto Sans TC";font-weight:900;letter-spacing:.14em}
.spot .st .fl{display:none}.spot .sh .st::before,.spot .sh .st::after{content:"★";color:#f6c445;font-size:20pt}
.spot .ss{background:var(--dl) !important;color:#5a5a5a !important;border-radius:99px !important;transform:none !important}
.spot .sc{background:none !important;border:0 !important}
.spot .sch{color:var(--dc) !important;border-bottom:1.6px solid var(--dl) !important}
.spot img.art,.spot .art{display:block;width:24mm !important;height:24mm !important;border-radius:50% !important;object-fit:cover;margin:0 auto 1.4mm !important}.spot .sh{margin-bottom:1mm !important}.spot svg.art text{display:none}.spot .sch{margin-bottom:1mm !important}.spot .tip{margin-top:1mm !important}
.spot .tip{background:none !important;border:1.6px dashed var(--dl) !important;border-radius:3mm !important}.spot .tip h5{display:inline-block;background:var(--dc) !important;color:#fff !important;border-radius:99px;padding:0 3mm;font-weight:700}
.ttl li{padding:.3mm 0 !important}.placeday .pc{gap:1.2mm !important}.placeday p.pi{margin-bottom:1mm !important}
/* 筆記：彩色虛線＋小圓點 */
.lines i{border-bottom:2.2px dashed #f6b48a !important;position:relative;margin-left:6mm}
.lines i::before{content:"";position:absolute;left:-6mm;bottom:-1.6mm;width:3.4mm;height:3.4mm;border-radius:50%;background:#ececec}
.lines i:nth-child(4n+2){border-color:#a9d38f !important}.lines i:nth-child(4n+3){border-color:#f4a6b5 !important}.lines i:nth-child(4n){border-color:#8fc7e6 !important}
.pk label i.cb,.cb{border-color:var(--dc) !important;border-radius:1mm}
/* 封面、封底 */
.cv2{padding:34mm 14mm 0 !important;background:#fff}
.cv2 .c2-top{letter-spacing:.5em;color:#b5b5b5;font:700 12pt "Noto Sans TC"}
.cv2 h1{margin:7mm 0 0;font:900 28pt/1.2 "Noto Sans TC";color:#3d3d3d;letter-spacing:.12em;display:flex;align-items:center;gap:3mm}
.cv2 h1 i,.cv2b p i{font-style:normal;color:#f6c445;font-size:20pt}
.cv2 .c2-en{margin:3mm 0 0;letter-spacing:.3em;color:#9a9a9a;font:700 12pt "Noto Sans TC"}
.cv2 .c2-days{display:flex;gap:4mm;margin-top:16mm}
.cv2 .c2-days div{display:flex;flex-direction:column;align-items:center;gap:2mm;width:20mm}
.cv2 .c2-days b{display:flex;align-items:center;justify-content:center;width:15mm;height:15mm;border-radius:50%;background:var(--dc);color:#fff;font-size:12.5pt}
.cv2 .c2-days span{color:#666;font-size:12pt;line-height:1.3;text-align:center}
.cv2 .c2-fly{width:110mm;margin-top:10mm}
.cv2 .members{bottom:18mm}.cv2 .members span{border:0 !important;background:var(--dc);color:#fff !important;font-size:12pt !important}
.cv2b{background:#fff}.cv2b .bk-in p{font:900 26pt "Noto Sans TC" !important;color:#3d3d3d !important;letter-spacing:.1em;display:flex;gap:3mm;align-items:center}
.cv2b .bk-in span{color:#9a9a9a !important}.cv2b .c2-dots{display:flex;gap:3mm}.cv2b .c2-dots i{width:5mm;height:5mm;border-radius:50%}
`;
const PRE_FILL = [];
function html3(fontCss = "", pad = 2, fill = []) {
  const body = [
    (THEME ? themeCover() : cover), flights, prePage, ...(process.env.BIG == "1" ? [packingBig] : []),
    ...D.flatMap((d, i) => { const sp = SPOT_PAGES[d.k] || []; const [mm, dd] = d.k.split("/");
      const mh = `<header class="tth"><b>DAY ${i + 1}</b><span class="ttd">${mm}.${dd}（${e(d.w)}）</span><span class="ttp">${e(dayTitle(d)[0])}・路線地圖</span></header>`;
      return [...(PRE_FILL.includes(d.k) ? [fillerPage] : []), ttPage(d, i + 1), (process.env.ROUTE == "1" ? placePage : mapPage)(d, i + 1, mh), ...(d.k == process.env.MERGE ? [abPage(d, i + 1).replace('class="guide ab"', 'class="guide ab di"').replace(/<\/article>$/, dayInfo(d, i + 1).replace(/^[\s\S]*?<\/h2>/, '<h2 class="gh" style="margin-top:4mm"><span>DAY ' + (i + 1) + ' 當天資訊</span><small>' + d.k + ' INFO</small></h2>').replace(/<\/article>\s*$/, '') + '</article>')] : [abPage(d, i + 1), dayInfo(d, i + 1)]), ...(BACKUP[d.k] ? [backupPage(d, i + 1)] : []), ...sp.map(a => spotPage(...a)), ...(fill.includes(d.k) ? [notesPage(fill.indexOf(d.k) + 1)] : [])].map(dayTint(i)); }),
    ...(process.env.BIG == "1" ? [] : [packingBig]), emgPage,
    coupons, shopping, japanese,
    ...Array.from({ length: pad }, (_, i) => notesPage(fill.length + i + 1)), (THEME ? themeBack() : back)].join("\n").replace(/見右頁/g, process.env.BIG == "1" ? "見方案頁" : "見右頁").replace(/見 DAY (\d) 右頁/g, (m, n) => process.env.BIG == "1" ? `見 DAY ${n} 方案頁` : m);
  return themeHtml(`<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>石垣島・沖繩 旅遊手冊（A5）</title>
<style>${fontCss}</style><style>${CSS}${DETAIL_CSS}${MAP_CSS}${SPOT_CSS}${LAYOUT_CSS}${GMAP_CSS}${DI_CSS}${process.env.WHITE == "1" ? WHITE_CSS : ""}${process.env.BIG == "1" ? BIG_CSS : ""}${process.env.ROUTE == "1" ? PLACE_CSS : ""}${THEME ? THEME_CSS : ""}</style>${process.env.BIG == "1" ? "<style>@page{@bottom-center{font-size:12pt}}</style>" : ""}</head>
<body>${body}</body></html>`);
}

function html(fontCss = "", pad = 0) {
  const body = [cover, overview, ...D.flatMap((d, i) => [dayPage(d, i + 1), mapPage(d, i + 1, dayHeader(d, i + 1, "路線地圖")), ...(SPOT_PAGES[d.k] || []).map(a => spotPage(...a))]), flights, transport, bookings, coupons, shopping, japanese, packing,
    ...Array.from({ length: pad }, (_, i) => notesPage(i + 1)), back].join("\n");
  return `<!DOCTYPE html>
<html lang="zh-Hant"><head><meta charset="utf-8"><title>石垣島・沖繩 旅遊手冊（A5）</title>
<style>${fontCss}</style><style>${CSS}${DETAIL_CSS}${MAP_CSS}${SPOT_CSS}</style></head>
<body>${body}</body></html>`;
}

/* 字型子集：Huninn（粉圓）＋ Kalam，只下載用到的字 */
async function fonts(text) {
  const dir = path.join(here, "fonts");
  fs.mkdirSync(dir, { recursive: true });
  const chars = [...new Set(text)].filter(c => c.codePointAt(0) > 31).sort().join("");
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36";
  const out = [];
  for (const [fam, w] of [["Huninn", "400"], ["Kalam", "700"], ...(THEME ? [["Noto Sans TC", "700"]] : [])]) {
    const sub = fam == "Kalam" ? chars.replace(/[^\x20-\x7e·・—]/g, "") : chars;
    const h = crypto.createHash("md5").update(sub).digest("hex").slice(0, 8);
    const fn = fam.replace(/ /g, ""), sdir = path.join(dir, `${fn}-${w}-${h}`), idx = path.join(sdir, "faces.json");
    // Google Fonts 現在會把字型切成很多片（每片有 unicode-range），全部下載下來
    if (!fs.existsSync(idx)) {
      try {
        const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${fam.replace(/ /g, "+")}:wght@${w}&text=${encodeURIComponent(sub)}`, { headers: { "User-Agent": UA } })).text();
        const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map(m => ({ url: (m[1].match(/url\((https:[^)]+)\)/) || [])[1], range: (m[1].match(/unicode-range:\s*([^;]+);/) || [])[1] })).filter(f => f.url);
        if (!faces.length) throw new Error("no font url");
        fs.mkdirSync(sdir, { recursive: true });
        await Promise.all(faces.map(async (f, i) => { f.file = `${i}.woff2`; fs.writeFileSync(path.join(sdir, f.file), Buffer.from(await (await fetch(f.url)).arrayBuffer())); }));
        fs.writeFileSync(idx, JSON.stringify(faces.map(({ file, range }) => ({ file, range }))));
        for (const f of fs.readdirSync(dir)) if (f.startsWith(`${fn}-${w}-`) && f !== path.basename(sdir)) fs.rmSync(path.join(dir, f), { recursive: true });
      } catch (x) {
        const old = fs.readdirSync(dir).find(f => f.startsWith(`${fn}-${w}-`) && fs.existsSync(path.join(dir, f, "faces.json")));
        console.warn(`⚠️ 無法下載 ${fam} 字型（${x.message}）${old ? "，改用舊的子集" : "，改用系統字型"}`);
        if (!old) continue;
        for (const f of JSON.parse(fs.readFileSync(path.join(dir, old, "faces.json"), "utf8"))) out.push(`@font-face{font-family:"${fam}";font-weight:100 900;src:url("fonts/${old}/${f.file}") format("woff2")${f.range ? `;unicode-range:${f.range}` : ""}}`);
        continue;
      }
    }
    for (const f of JSON.parse(fs.readFileSync(idx, "utf8"))) out.push(`@font-face{font-family:"${fam}";font-weight:100 900;src:url("fonts/${path.basename(sdir)}/${f.file}") format("woff2")${f.range ? `;unicode-range:${f.range}` : ""}}`);
  }
  return out.join("\n");
}

async function main() {
  const { chromium } = require("playwright");
  const textOf = h => h.replace(/<style>[\s\S]*?<\/style>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"') + "0123456789MEMO " + MAP_TEXT + SPOT_TEXT;
  const fontCss = await fonts(textOf(html3("", 4, D.map(d => d.k))));
  const htmlFile = path.join(here, "booklet.html"), pdfFile = path.join(here, "okinawa-booklet-a5.pdf");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (pad, fill) => {
    fs.writeFileSync(htmlFile, html3(fontCss, pad, fill));
    await page.emulateMedia({ media: "print" });
    await page.goto("file://" + htmlFile, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    return page.pdf({ path: pdfFile, preferCSSPageSize: true, printBackground: true });
  };
  const count = b => (b.toString("latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  const { execFileSync } = require("node:child_process");
  const where = () => JSON.parse(execFileSync("python3", ["-c", `import pypdfium2 as p,json,sys
d=p.PdfDocument(sys.argv[1]);print(json.dumps([i+1 for i in range(len(d)) if '・時間表' in d[i].get_textpage().get_text_range()[:60]]))`, pdfFile]).toString());
  let fill = (process.env.FILL ?? "").split(",").filter(Boolean), pad = +(process.env.PAD ?? 2);
  let n = count(await render(pad, fill)); let tt = where();
  if (process.env.BIG == "1") {  // 大字版：每天的時間表都從左頁開始，不夠就補一頁筆記
    for (let k = 0; k < 6; k++) {
      const multi = JSON.parse(execFileSync("python3", ["-c", `import pypdfium2 as p,json,sys
d=p.PdfDocument(sys.argv[1]);t=[d[i].get_textpage().get_text_range()[:80] for i in range(len(d))];print(json.dumps([('・路線地圖' not in t[i] and '・地點卡' not in t[i]) for i in range(len(d))]))`, pdfFile]).toString());
      const odd = tt.findIndex(p => p % 2 == 1 && multi[p]); if (odd < 0) break;  // 只有跨兩頁的時間表才需要從左頁開始
      PRE_FILL.push(D[odd].k); n = count(await render(pad, fill)); tt = where();
    }
    { const base = n - pad; pad = (4 - base % 4) % 4; if (pad + PRE_FILL.length < 2) pad += 4; }  // 筆記總數盡量只留 2 頁
    n = count(await render(pad, fill)); tt = where();
  }
  await browser.close();
  const bad = [];
  console.log(`✅ ${path.relative(process.cwd(), pdfFile)}：${n} 頁（含 ${pad + PRE_FILL.length} 頁筆記）・時間表在第 ${tt.join("、")} 頁${bad.length ? "　⚠️ 跨頁沒對齊：" + bad.join("、") : ""}`);
}
main().catch(x => { console.error(x); process.exit(1); });
