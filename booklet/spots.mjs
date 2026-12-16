// 景點攻略頁（預覽）：只做行程裡有的景點；插圖都是原創 SVG
const e = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const SKY = (top = "#cfe9f5", bot = "#eef7fb") => `<defs><linearGradient id="sk${top.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="120" height="56" fill="url(#sk${top.slice(1)})"/>`;
const CLOUD = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff"><ellipse cx="0" cy="0" rx="6" ry="2.6"/><ellipse cx="3.5" cy="-1.6" rx="3.6" ry="2.6"/><ellipse cx="-3" cy="-1" rx="2.8" ry="2"/></g>`;
const PALM = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 0c1-6 .6-11-1.4-15" stroke="#a27a52" stroke-width="1.6" fill="none"/><path d="M-1.4-15c-3.5-2.6-7.5-2-9.5.8 3.3-.8 6.4 0 9.5-.8zM-1.4-15c3-3 7.4-2.6 9.6 0-3.4-1-6.6 0-9.6 0zM-1.4-15c-1.4-3.5-4.8-5-7.8-3.6 3 .5 5.4 2 7.8 3.6zM-1.4-15c1.6-3.4 5-4.6 8-3.2-3 .6-5.6 1.6-8 3.2z" fill="#6fb36a"/></g>`;
const HIB = (x, y, s = 1, c = "#f07a8a") => `<g transform="translate(${x},${y}) scale(${s})"><g fill="${c}">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="2.2" ry="3.4" transform="rotate(${a}) translate(0,-3)"/>`).join("")}</g><circle r="1.2" fill="#f7d36b"/></g>`;
const WAVES = y => `<path d="M0 ${y}q5-2.4 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0V56H0z" fill="#7cc4d8"/><path d="M0 ${y + 4}q5-2 10 0t10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0 10 0V56H0z" fill="#5fb0c8"/>`;

const ART = {
  shrine: `${SKY()}${CLOUD(20, 10)}${CLOUD(92, 8, .8)}${WAVES(42)}<path d="M50 56V34c4-2 14-3 26-2s22 3 26 6v18z" fill="#c9a77a"/><path d="M50 34c4-2 14-3 26-2s22 3 26 6" fill="none" stroke="#8fbf6a" stroke-width="2.4"/>
    <g transform="translate(66,16)"><path d="M-2 10h32v4H-2z" fill="#fff4e8"/><path d="M-5 10c6-6 30-6 38 0z" fill="#d9534f"/><path d="M0 14h28v8H0z" fill="#e0564f"/><path d="M4 16h4v6H4zM12 16h4v6h-4zM20 16h4v6h-4z" fill="#fff4e8"/><path d="M-4 9.5c8-4 28-4 36 0" stroke="#a83a36" stroke-width="1" fill="none"/></g>
    <g transform="translate(40,26)" fill="#e0564f"><path d="M-1 0c5 1.4 15 1.4 20 0l-.6 2c-5 1-14 1-18.8 0z"/><rect x="1" y="4" width="16" height="1.6"/><rect x="2.6" y="2" width="1.8" height="14"/><rect x="13.6" y="2" width="1.8" height="14"/></g>${HIB(10, 48, .8)}${PALM(110, 40, .9)}`,
  street: `${SKY("#ffd9b8", "#fff1e0")}${CLOUD(100, 9, .8)}<rect y="44" width="120" height="12" fill="#e8d2b4"/><path d="M0 50h120" stroke="#fff" stroke-width="1" stroke-dasharray="4 3"/>
    ${[[4, 18, "#f6b7b2"], [26, 14, "#a8d5e2"], [48, 20, "#f7d68b"], [70, 12, "#bfe0b0"], [92, 16, "#f6b7b2"]].map(([x, t, c], i) => `<rect x="${x}" y="${t}" width="20" height="${44 - t}" fill="${c}" stroke="#c9a27a" stroke-width=".5"/><rect x="${x + 2}" y="${t + 4}" width="16" height="4" rx="1" fill="#fff" opacity=".8"/><rect x="${x + 3}" y="${t + 12}" width="5" height="5" fill="#fff"/><rect x="${x + 12}" y="${t + 12}" width="5" height="5" fill="#fff"/><path d="M${x} 36h20l-2 3H${x + 2}z" fill="${["#e0564f", "#3f8fc0", "#e9a46a", "#6fb36a", "#e0564f"][i]}"/>`).join("")}
    ${[14, 36, 58, 80, 102].map(x => `<path d="M${x - 9} 33q9 3 18 0" stroke="#8a7469" stroke-width=".4" fill="none"/><ellipse cx="${x}" cy="35" rx="1.8" ry="2.3" fill="#f7a35c"/>`).join("")}${PALM(116, 46, .8)}`,
  village: `${SKY()}${CLOUD(22, 9)}${CLOUD(96, 11, .8)}<rect y="40" width="120" height="16" fill="#f3ead8"/><path d="M0 46h120" stroke="#fff" stroke-width="1.2"/>
    ${[[10, "#e0564f"], [44, "#d9534f"], [78, "#e0564f"]].map(([x, c]) => `<g transform="translate(${x},22)"><rect x="2" y="8" width="24" height="12" fill="#fff4e8" stroke="#c9a77a" stroke-width=".5"/><path d="M-2 9 14 1l16 8z" fill="${c}"/><rect x="11" y="13" width="6" height="7" fill="#a8d5e2"/></g>`).join("")}
    <path d="M0 40h120" stroke="#b9a48f" stroke-width="1.6" stroke-dasharray="3 1.5"/>${PALM(112, 40, .9)}
    <g transform="translate(40,44)"><ellipse cx="10" cy="4" rx="9" ry="4.2" fill="#7d6a5c"/><circle cx="1" cy="1.4" r="2.6" fill="#7d6a5c"/><path d="M-1-.6c-2-1.6-3-1.4-4 0M2-.6c1-2 2.6-2.4 4-1.6" stroke="#5c4636" stroke-width=".8" fill="none"/><path d="M4 8v3M16 8v3" stroke="#5c4636" stroke-width="1.2"/>
    <rect x="20" y="-4" width="20" height="8" rx="1" fill="#e9a46a"/><rect x="20" y="-6" width="20" height="2" fill="#c9565f"/><circle cx="24" cy="5" r="2.4" fill="#8a7469"/><circle cx="36" cy="5" r="2.4" fill="#8a7469"/></g>${HIB(104, 50, .7)}`,
  bridge: `${SKY()}${CLOUD(18, 9)}${CLOUD(80, 12, .9)}<rect y="30" width="120" height="26" fill="#6cc9d6"/><path d="M0 34q30-2 60 0t60 0V56H0z" fill="#4fb8c9"/><path d="M84 30c6-8 22-9 36-6v6z" fill="#8fbf6a"/><path d="M0 30c6-5 14-6 20-2v2z" fill="#8fbf6a"/>
    <path d="M14 27c26-5 50-5 76-2" stroke="#f4f4f4" stroke-width="2.4" fill="none"/>${[22, 34, 46, 58, 70, 82].map(x => `<path d="M${x} ${26 - (x > 50 ? 0 : 1)}v10" stroke="#e8e8e8" stroke-width="1.6"/>`).join("")}<path d="M10 50q4-1.4 8 0M40 46q4-1.4 8 0M70 52q4-1.4 8 0" stroke="#fff" stroke-width=".7" fill="none"/>${HIB(108, 47, .8, "#f7a35c")}`,
  lighthouse: `<defs><linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7b58a"/><stop offset=".6" stop-color="#fbd9a8"/><stop offset="1" stop-color="#fff0d6"/></linearGradient></defs><rect width="120" height="56" fill="url(#sun)"/><circle cx="34" cy="34" r="9" fill="#f58a5c"/>${WAVES(40)}<path d="M62 56V30c10-4 30-5 58-2v28z" fill="#b99a74"/><path d="M62 30c10-4 30-5 58-2" stroke="#8fbf6a" stroke-width="2.4" fill="none"/>
    <g transform="translate(88,6)"><path d="M-4 24l1.6-18h8.8L8 24z" fill="#fff" stroke="#b9a48f" stroke-width=".5"/><rect x="-3" y="1" width="10" height="5.5" fill="#f7d36b" stroke="#8a7469" stroke-width=".5"/><path d="M-4 1L2-3 8 1z" fill="#8a7469"/><path d="M-3.6 18h11.2" stroke="#e0564f" stroke-width="1.4"/></g><path d="M34 41h2M28 44h14" stroke="#fff3c4" stroke-width=".8"/>`,
  mall: `${SKY("#e6dcf7", "#f7f2ff")}${CLOUD(14, 10, .9)}${CLOUD(104, 8, .8)}<rect y="44" width="120" height="12" fill="#e8e2d6"/><rect x="18" y="16" width="84" height="28" rx="2" fill="#fff" stroke="#b9a48f" stroke-width=".6"/><rect x="18" y="16" width="84" height="7" fill="#7a8fb8"/><text x="60" y="21.6" font-size="4.6" text-anchor="middle" fill="#fff" font-family="Kalam">SHOPPING MALL</text>
    ${[24, 40, 56, 72, 88].map(x => `<rect x="${x}" y="27" width="10" height="8" fill="#cfe9f5"/>`).join("")}<rect x="52" y="36" width="16" height="8" fill="#a8d5e2"/>${PALM(10, 46, .8)}${PALM(110, 46, .8)}
    <g transform="translate(30,40)"><path d="M0 0h8l-.8 7H.8z" fill="#f5a6b8"/><path d="M2 0v-2a2 2 0 0 1 4 0v2" stroke="#c9565f" stroke-width=".6" fill="none"/></g><g transform="translate(82,40)"><path d="M0 0h8l-.8 7H.8z" fill="#f7d68b"/><path d="M2 0v-2a2 2 0 0 1 4 0v2" stroke="#c08a25" stroke-width=".6" fill="none"/></g>`,
};

const IIC = {
  pin: `<path d="M12 22s7-7.1 7-12.6A7 7 0 0 0 5 9.4C5 14.9 12 22 12 22z" fill="#f6b7b2" stroke="#c9565f"/><circle cx="12" cy="9.4" r="2.4" fill="#c9565f"/>`,
  clock: `<circle cx="12" cy="12" r="9" fill="#fde7c4" stroke="#c08a25"/><path d="M12 7v5.5l3.5 2" stroke="#c08a25" fill="none"/>`,
  time: `<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" stroke="#3f8fc0" fill="#d6edf5"/>`,
  park: `<rect x="3" y="3" width="18" height="18" rx="4" fill="#3f8fc0"/><path d="M9.5 17V7h3.5a3 3 0 0 1 0 6H9.5" stroke="#fff" stroke-width="2" fill="none"/>`,
  phone: `<rect x="7" y="2.5" width="10" height="19" rx="2.2" fill="#d4e8b8" stroke="#6fa35a"/><path d="M10.5 18.5h3" stroke="#6fa35a"/>`,
  car: `<path d="M3 16.5v-4l2.2-5h13.6l2.2 5v4z" fill="#f08a8a" stroke="#c9565f"/><circle cx="7.3" cy="17.3" r="1.9" fill="#4a3f3a"/><circle cx="16.7" cy="17.3" r="1.9" fill="#4a3f3a"/>`,
  ruler: `<rect x="2" y="8" width="20" height="8" rx="1.5" fill="#f7d68b" stroke="#c08a25"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4" stroke="#c08a25"/>`,
  info: `<circle cx="12" cy="12" r="9" fill="#e6dcf7" stroke="#7a68b8"/><path d="M12 11v6M12 7.5v.5" stroke="#7a68b8" stroke-width="2"/>`,
  next: `<circle cx="12" cy="12" r="9" fill="#d6edf5" stroke="#3f8fc0"/><path d="M9 7.5l5 4.5-5 4.5" stroke="#3f8fc0" stroke-width="2" fill="none"/>`,
};
const ii = k => `<svg viewBox="0 0 24 24" class="ii" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${IIC[k]}</svg>`;
const heart = c => `<svg viewBox="0 0 24 24" class="hb"><path d="M12 20.5S3 15 3 9.2A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2C21 15 12 20.5 12 20.5z" fill="${c}"/></svg>`;
const flower = c => `<svg viewBox="-6 -6 12 12" class="fl">${HIB(0, 0, .9, c)}</svg>`;

/* 景點資料：只放手冊行程裡有的地點；資料來源見 README／回覆 */
export const SPOTS = {
  taketomi: {
    name: "竹富島", en: "Taketomi Island", color: "#d9534f", art: "village", icon: "🐃",
    lead: "從石垣港搭船約 10–15 分就到，島上保留紅瓦屋頂、珊瑚石牆和白砂路的傳統村落，坐水牛車慢慢逛最有味道。",
    must: ["水牛車：聽車伕唱八重山民謠、慢慢繞村落", "紅瓦屋頂＋珊瑚石牆，隨手拍都好看", "白砂小路、扶桑花"],
    info: [["pin", "集合", "石垣港離島碼頭（石垣港離島ターミナル）"], ["time", "我們的時間", "13:00 集合、13:30 出發、約 17:00 回到石垣"], ["next", "交通", "來回船票已含在票券裡"]],
    tips: ["12 月東北季風大，可能停航；前一天和當天早上看業者通知", "停航的話見 DAY 1 備用行程頁", "島上日曬強、風大，帶帽子和薄外套", "回石垣後 19:00 晚餐（YAKINIKU USHIGAKI）"],
  },
  naminoue: {
    name: "波上宮", en: "Naminoue-gu", color: "#e0564f", art: "shrine", photo: "naminoue.jpg", icon: "⛩",
    lead: "蓋在海邊懸崖上的神社，朱紅色拜殿配上紅瓦屋頂，是那霸最有代表性的神社。",
    must: ["朱紅色拜殿和紅瓦屋頂", "從下面的波之上海灘往上看，神社就在懸崖上", "鳥居＋海景，拍照打卡", "御守（社務所時間請先確認）"],
    info: [["pin", "地址", "那霸市若狹 1-25-11"], ["clock", "參拜", "自由參拜、全年無休"], ["time", "我們的時間", "16:30–17:10（實際約 20–30 分，看當天時間決定）"], ["park", "停車場", "約 20 台、免費"], ["phone", "電話", "098-868-3697"]],
    tips: ["17:10 前要離開，17:30 琉球之牛已訂位", "社務所、御朱印時間請先確認", "海邊風大，帶件薄外套"],
  },
  kokusai: {
    name: "國際通", en: "Kokusai Dori", color: "#e9a46a", art: "street", icon: "🛍",
    lead: "全長約 1.6 公里、大約 600 家店，伴手禮、藥妝、美食都有，晚上燈光亮起來更熱鬧。",
    must: ["17:30 晚餐：燒肉 琉球之牛（已訂位，3F）", "沖繩限定零食、伴手禮", "藥妝、雜貨慢慢逛", "12/21 早上：牧志的 Potama 飯糰"],
    info: [["pin", "地點", "那霸市牧志（單軌縣廳前站、牧志站下車即到）"], ["ruler", "長度", "約 1.6 公里"], ["clock", "週日", "12:00–18:00 行人徒步區（12/20 是週日，我們晚上到時已結束）"], ["info", "設施", "觀光服務處、投幣置物櫃、換錢、ATM"]],
    tips: ["各店營業時間不同，想買的先看好", "走回 OMO5 約 10 分鐘", "人多，注意隨身物品"],
  },
  kouri: {
    name: "古宇利島", en: "Kouri Island", color: "#3f8fc0", art: "bridge", icon: "🌉",
    lead: "開車過古宇利大橋就到，橋全長約 1,960 公尺、免費通行，兩邊都是透明的藍綠色海。",
    must: ["午餐：錦屋 Nishikiya 海膽蓋飯，二樓露台看大橋", "古宇利島海洋塔：坐自動遊園車上塔，看大橋和海", "海洋塔裡的貝殼博物館"],
    info: [["time", "我們的時間", "11:15–13:40"], ["ruler", "海洋塔", "10:00–18:00、用 FunPass 二合一入場"], ["car", "交通", "三八旅客包車"], ["next", "下一站", "星巴克 名護海岸店（約 35–40 分）"]],
    tips: ["沖繩海膽有季節限制，出發前打 080-9851-1100 問", "錦屋 10:30–21:00，可以先訂位", "海洋塔全年無休，最後入場 17:30"],
  },
  zanpa: {
    name: "殘波岬", en: "Cape Zanpa", color: "#e46a6a", art: "lighthouse", icon: "🌅",
    lead: "讀谷村海邊的斷崖岬角，白色燈塔高 31 公尺，面向東海，是看夕陽的好地方。",
    must: ["斷崖海景", "白色燈塔", "傍晚海景（日落約 17:45）"],
    info: [["pin", "地址", "讀谷村宇座"], ["time", "我們的時間", "16:15–17:20"], ["park", "停車場", "殘波岬公園停車場，約 270 台、免費"], ["next", "下一站", "村咲村 燈籠節（車程約 5 分）"]],
    tips: ["這站是預覽新加的建議行程", "燈塔參觀時間請先確認，傍晚可能已經關", "崖邊風大，不要太靠近邊緣"],
  },
  parco: {
    name: "PARCO CITY", en: "Urasoe", color: "#7a68b8", art: "mall", icon: "🛍",
    lead: "浦添西海岸的大型購物中心，購物、餐廳、超市都在一起。這天的晚餐和包車終點都在這裡。",
    must: ["晚餐：餐廳選擇多", "サンエー超市：零食、伴手禮一次買", "逛街、藥妝"],
    info: [["pin", "地址", "浦添市西洲 3-1-1"], ["clock", "營業", "店家約 10:00–22:00（各店不同）"], ["time", "我們的時間", "約 19:20 抵達"], ["park", "停車場", "有"], ["car", "回飯店", "公車約 30 分，或計程車（預估）"]],
    tips: ["到的時間晚，餐廳最後點餐時間請先確認", "包車約 19:30 結束（已談好以 10 小時計費）", "要退稅的話記得帶護照"],
  },
};

function card(s) {
  return `<section class="sc" style="--c:${s.color}">
  <h3 class="sch"><span class="sci">${flower(s.color)}</span>${e(s.name)}<small>${e(s.en)}</small></h3>
  ${s.photo && PHOTO(s.photo) ? `<img class="art ph" src="${PHOTO(s.photo)}" alt="">` : `<svg class="art" viewBox="0 0 120 56" preserveAspectRatio="xMidYMid slice">${ART[s.art]}</svg>`}
  <p class="lead">${e(s.lead)}</p>
  <h4>必看重點</h4><ul class="must">${s.must.map(m => `<li>${heart(s.color)}${e(m)}</li>`).join("")}</ul>
  <h4>實用資訊</h4><ul class="inf">${s.info.map(([k, l, v]) => `<li>${ii(k)}<b>${e(l)}</b><span>${e(v)}</span></li>`).join("")}</ul>
  <div class="tip"><h5>小提醒</h5><ul>${s.tips.map(t => `<li>☑ ${e(t)}</li>`).join("")}</ul></div>
</section>`;
}

import fs_ from "node:fs"; import path_ from "node:path"; import url_ from "node:url";
const PHOTO = f => { const p = path_.join(path_.dirname(url_.fileURLToPath(import.meta.url)), f); return fs_.existsSync(p) ? "data:image/jpeg;base64," + fs_.readFileSync(p).toString("base64") : ""; };
export function spotPage(keys, title, sub) {
  const ss = keys.map(k => SPOTS[k]);
  return `<article class="spot${ss.length == 1 ? " one" : ""}">
  <header class="sh"><div class="st">${flower("#f07a8a")}<span>${e(title)}</span>${flower("#f7a35c")}</div><div class="ss">${e(sub)}</div></header>
  <div class="cols">${ss.map(card).join("")}</div>
</article>`;
}

export const SPOT_TEXT = Object.values(SPOTS).map(s => [s.name, s.en, s.lead, ...s.must, ...s.info.flat(), ...s.tips].join("")).join("") + "必看重點實用資訊小提醒☑攻略&・";

export const SPOT_CSS = `
.spot{page-break-before:always}
.spot .sh{text-align:center;margin:0 0 3mm}
.spot .st{display:flex;justify-content:center;align-items:center;gap:2mm;font-size:19pt;color:var(--red);letter-spacing:.06em}
.spot .st .fl{width:6.5mm;height:6.5mm}
.spot .ss{display:inline-block;margin-top:1.2mm;background:#f6b7b2;color:#fff;font-size:10pt;padding:.8mm 5mm;border-radius:1mm;transform:rotate(-1.2deg)}
.spot .cols{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
.spot.one .cols{grid-template-columns:1fr}
.spot .sc{background:#fffaf2;border:1.6px solid color-mix(in srgb,var(--c) 45%,#fff);border-radius:4mm;padding:2.2mm 2.6mm 2.4mm;font-size:8.6pt;line-height:1.38;color:var(--tx)}
.spot .sch{display:flex;align-items:center;gap:1.4mm;margin:0 0 1.6mm;font-size:15pt;font-weight:400;color:var(--c);border-bottom:1.2px dashed color-mix(in srgb,var(--c) 40%,#fff);padding-bottom:1mm}
.spot .sch small{font:700 9pt "Kalam",cursive;color:var(--mu);margin-left:auto}
.spot .sci .fl{width:5.5mm;height:5.5mm;display:block}
.spot .art{display:block;width:100%;height:30mm;border-radius:2.6mm;margin-bottom:1.6mm}
.spot.one .art{height:44mm}.spot img.art{object-fit:cover;object-position:center}.spot.one img.art{height:62mm}
.spot .lead{margin:0 0 1.6mm}
.spot h4{display:inline-block;margin:1mm 0 .8mm;font-size:9.5pt;font-weight:400;color:#fff;background:var(--c);padding:.2mm 2.6mm;border-radius:3mm}
.spot ul{list-style:none;margin:0;padding:0}
.spot .must li{display:flex;gap:1.2mm;align-items:flex-start;margin-bottom:.4mm}
.spot .hb{flex:none;width:3.4mm;height:3.4mm;margin-top:.5mm}
.spot .inf li{display:grid;grid-template-columns:4mm auto 1fr;gap:1.2mm;align-items:start;margin-bottom:.5mm}
.spot .inf b{font-weight:400;color:var(--c);white-space:nowrap}
.spot .ii{width:4mm;height:4mm;margin-top:.2mm}
.spot .tip{margin-top:1.6mm;background:#f2f8fb;border:1.2px dashed #a8cfe0;border-radius:2.6mm;padding:1mm 2mm 1.2mm}
.spot .tip h5{margin:0 0 .4mm;font-size:9pt;font-weight:400;color:#3f8fc0}
.spot .tip li{margin-bottom:.2mm}
.spot.one .sc{font-size:9.6pt}
.spot.one .body{display:grid;grid-template-columns:1fr 1fr;gap:3mm}
`;
