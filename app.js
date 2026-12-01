(() => {
"use strict";
let T = window.TRIP;
try {
  const ok = T && Array.isArray(T.days) && T.days.length && T.places && T.days.every(d => d.date && Array.isArray(d.items));
  if (ok) localStorage.setItem("ice-trip-good", JSON.stringify(T));
  else { T = JSON.parse(localStorage.getItem("ice-trip-good")); window.TRIP = T; }
} catch {}
if (!T) { document.body.innerHTML = '<p style="padding:24px">行程文件格式有误，请检查 data.js</p>'; throw new Error("data.js invalid"); }
const P = T.places, S = window.MAP_SHAPE;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DAY_COLORS = ["#7ad9f5", "#5ff0b0", "#ffc266", "#c7a4ff", "#ff8fb1", "#3fd6c8", "#a6e36a", "#b6c6d8"];

/* ---------- 时间：冰岛时间 = UTC ---------- */
function isNow() { const d = new Date(); return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() }; }
const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ""); return m ? +m[1] * 60 + +m[2] : null; };
function dayIndexForToday() {
  const { date } = isNow();
  const i = T.days.findIndex(d => d.date === date);
  if (i >= 0) return { i, phase: "during" };
  return date < T.start ? { i: 0, phase: "before" } : { i: T.days.length - 1, phase: "after" };
}
const fmtDate = d => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`;

/* ---------- 导航链接 ---------- */
const gmaps = q => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}&travelmode=driving`;
const amaps = q => `https://maps.apple.com/?daddr=${encodeURIComponent(q)}&dirflg=d`;

/* ---------- 本地存储 ---------- */
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

/* ---------- 图标：用线条小图代替文字 ---------- */
const svgI = (d, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  air: `<path d="M12 3c.8 0 1.4.7 1.4 1.6V9l7 4.2v1.8l-7-2v4.2l2 1.5V20l-3.4-1-3.4 1v-1.3l2-1.5V13l-7 2v-1.8L10.6 9V4.6C10.6 3.7 11.2 3 12 3z"/>`,
  car: `<path d="M4 16.5h16v-4.3L18 7H6l-2 5.2v4.3zM4.4 12h15.2M6 16.5v2M18 16.5v2"/><circle cx="7.6" cy="14.3" r=".7"/><circle cx="16.4" cy="14.3" r=".7"/>`,
  sight: `<path d="M4 8h3.2l1.4-2h6.8l1.4 2H20v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>`,
  food: `<path d="M7 3v6.5a2 2 0 0 0 4 0V3M9 3v18M16.5 21V3c-1.8 1.8-2.5 4.2-2.5 7.5h2.5"/>`,
  hotel: `<path d="M3 19V6M3 16h18v3M21 16v-3.5a2.5 2.5 0 0 0-2.5-2.5H10V16M6.5 13.2a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>`,
  fuel: `<path d="M5 20V5h8v15M4 20h10M7.2 8h3.6v3H7.2zM13 11.5h2a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 0 3 0V9L17 6.5"/>`,
  shop: `<path d="M3 5h2.2l2.2 9.5h9.4L19 8H6.6"/><circle cx="9" cy="18.3" r="1.2"/><circle cx="16" cy="18.3" r="1.2"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>`,
  cloud: `<path d="M7.5 18h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.2 4.4 4.4 0 0 0 7.5 18z"/>`,
  rain: `<path d="M7.5 15h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 6.2 4.4 4.4 0 0 0 7.5 15zM8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5"/>`,
  snow: `<path d="M7.5 15h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 6.2 4.4 4.4 0 0 0 7.5 15z"/><circle cx="8" cy="19" r=".8"/><circle cx="12" cy="20.5" r=".8"/><circle cx="16" cy="19" r=".8"/>`,
  fog: `<path d="M7.5 13h9.5a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 4.2 4.4 4.4 0 0 0 7.5 13zM5 16.5h14M7 20h10"/>`,
  wind: `<path d="M3 9h10.5A2.5 2.5 0 1 0 11 6.5M3 13h15.5a2.5 2.5 0 1 1-2.5 2.5M3 17h7"/>`,
  road: `<path d="M8 3 5 21M16 3l3 18M12 4v3M12 10.5v3M12 17v3"/>`,
  nav: `<path d="M20.5 3.5 3.5 10.6l7 2.9 2.9 7z"/>`
};
function skyIcon(sky) {
  const s = sky || "";
  return /雪/.test(s) ? "snow" : /雨|雷/.test(s) ? "rain" : /雾/.test(s) ? "fog" : /晴/.test(s) && !/云|阴/.test(s) ? "sun" : "cloud";
}
const bars = (n, max, cls) => `<span class="bars ${cls}" aria-hidden="true">${Array.from({ length: max }, (_, k) => `<i class="${k < n ? "on" : ""}" style="height:${7 + k * 4}px"></i>`).join("")}</span>`;

/* ---------- 实时数据：路况 / 天气 / 极光 ---------- */
const fmtTime = iso => { const d = new Date(iso); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
const liveData = () => store.get("ice-live", null);
const liveDay = date => { const L = liveData(); return L && L.days && L.days[date] || null; };
const temp = w => `${Math.round(w.tmin)}~${Math.round(w.tmax)}°`;
// 首页用：一排小图。路况只在当天显示，是那一刻的实况。
function condRow(date) {
  const x = liveDay(date), L = liveData();
  if (!x) return `<p class="muted">联网后显示天气和极光。</p>`;
  const c = [], w = x.weather, a = x.aurora;
  if (w) {
    c.push(`<div class="cond">${svgI(I[skyIcon(w.sky)], "big")}<b>${temp(w)}</b><span>${esc(w.sky)}</span></div>`);
    const lv = w.gust >= 20 ? 3 : w.gust >= 15 ? 2 : 1, cl = lv === 3 ? "bad" : lv === 2 ? "warn" : "";
    c.push(`<div class="cond">${svgI(I.wind, "big " + cl)}<b class="${cl}">${Math.round(w.gust)}<small> m/s</small></b><span>${lv === 3 ? "大风" : lv === 2 ? "风大" : "阵风"}</span></div>`);
  }
  if (a) {
    const lv = a.level == null ? 0 : a.level + 1; // 0 无数据，1 低 … 4 高
    c.push(`<div class="cond">${bars(lv, 4, a.level >= 2 ? "ok" : "")}<b class="${a.level >= 2 ? "ok" : ""}">极光${a.level >= 3 ? "高" : a.level === 2 ? "中" : a.level != null ? "低" : ""}</b><span>${a.cloud != null ? `云 ${a.cloud}%` : esc(a.text)}</span></div>`);
  }
  const r = date === new Date().toISOString().slice(0, 10) ? x.road : null; // 冰岛时间即 UTC
  let roadMore = "";
  if (r && r.total) {
    const cl = r.worstSev >= 4 ? "bad" : r.worstSev >= 2 ? "warn" : "ok";
    c.push(`<div class="cond"${r.bad.length ? ` data-road role="button" tabindex="0"` : ""}>${svgI(I.road, "big " + cl)}<b class="${cl}">${r.worstSev >= 2 ? esc(r.worst) : "畅通"}</b><span>${r.bad.length ? r.bad.length + " 段，点开看" : "路况"}</span></div>`);
    if (r.bad.length) roadMore = `<ul class="roadlist" hidden>${r.bad.map(b => `<li>${esc(b.n.replace(/^Hringvegur[.:]*\s*/, "1 号公路 "))}：${esc(b.zh)}</li>`).join("")}</ul>`;
  }
  return `<div class="conds">${c.join("")}</div>${roadMore}${L ? `<p class="stamp">${fmtTime(L.updated)} 更新</p>` : ""}`;
}
// 行程页、明天预览用：图标加温度
function condMini(date) {
  const x = liveDay(date); const w = x && x.weather; if (!w) return "";
  const cl = w.gust >= 20 ? "bad" : w.gust >= 15 ? "warn" : "";
  return `<span class="mini">${svgI(I[skyIcon(w.sky)])}${temp(w)}${cl ? svgI(I.wind, cl) : ""}</span>`;
}
let liveBusy = false;
async function refreshLive() {
  if (liveBusy || !navigator.onLine) return; liveBusy = true;
  try {
    const r = await fetch("data/live.json?t=" + Date.now(), { cache: "no-store" });
    if (r.ok) { const j = await r.json(); const old = store.get("ice-live", null); if (!old || j.updated !== old.updated) { store.set("ice-live", j); renderToday(); renderPlan(); } }
  } catch {} finally { liveBusy = false; }
}

/* ---------- 一天的时间条：白天有多长、安排落在哪 ---------- */
// 备注里写了「德国时间」的条目，换成冰岛时间再比较（德国比冰岛快 1 小时）
const itemMin = it => { const m = toMin(it.t); return m == null ? null : m - (/德国时间/.test(it.n || "") ? 60 : 0); };
function dayBar(d, live) {
  const m = /日出约\s*(\d{1,2}:\d{2}).*?日落约\s*(\d{1,2}:\d{2})/.exec(d.sun || "");
  const mins = d.items.map(itemMin).filter(x => x != null);
  if (!mins.length) return "";
  const lo = Math.min(6 * 60, ...mins) - 30, hi = Math.max(22 * 60, ...mins) + 30, pc = x => ((x - lo) / (hi - lo) * 100).toFixed(2);
  const sr = m ? toMin(m[1]) : null, ss = m ? toMin(m[2]) : null;
  const { min } = isNow();
  return `<div class="daybar" role="img" aria-label="${m ? `日出 ${m[1]}，日落 ${m[2]}` : "今天的安排"}">
    <div class="track">${m ? `<i class="sunlit" style="left:${pc(sr)}%;width:${pc(ss) - pc(sr)}%"></i>` : ""}${mins.map(x => `<i class="tick" style="left:${pc(x)}%"></i>`).join("")}${live && min > lo && min < hi ? `<i class="nowline" style="left:${pc(min)}%"></i>` : ""}</div>
    <div class="scale">${m ? `<span style="left:${pc(sr)}%">${svgI(I.sun)}${m[1]}</span><span style="left:${pc(ss)}%">${m[2]}</span>` : ""}</div></div>`;
}

/* ---------- 时间轴 ---------- */
const navBtn = p => p ? `<button class="nav" data-place="${p}" aria-label="导航去${esc(P[p].n)}">${svgI(I.nav)}</button>` : "<span></span>";
// 每一项的类型：先看动作词，再看地点类型
function kindOf(it) {
  const w = it.w || "";
  if (/^到慕尼黑|起飞|落地|值机|航站楼|FI\d/.test(w)) return "air";
  if (/^(早餐|午餐|晚餐)|吃(早|午|晚)饭/.test(w)) return "food";
  if (/^(出发|开到|开车|直奔|最晚此时离开|返程|取车|还车|按原计划还车|目标抵达)/.test(w)) return "car";
  if (/^(入住|起床|回酒店)|退房/.test(w)) return "hotel";
  return it.p && P[it.p] && I[P[it.p].k] ? P[it.p].k : "";
}
// 标题只留最前面一段；「（到 11:15）」变成结束时间；其余的点开再看
function splitItem(it) {
  let w = it.w || "", end = "";
  const e = /（到 (\d{1,2}:\d{2})）/.exec(w); if (e) { end = e[1]; w = w.replace(e[0], ""); }
  let short = w, more = "";
  if ([...w].length > 14 && !/^(早餐|午餐|晚餐)/.test(w)) { const k = w.search(/[：，；]/); if (k >= 2) { short = w.slice(0, k); more = w.slice(k + 1).trim(); } }
  return { short, end, detail: [more, it.n].filter(Boolean) };
}
function timeline(day, live) {
  const { min } = isNow();
  let nowIdx = -1;
  if (live) day.items.forEach((it, k) => { const m = itemMin(it); if (m != null && m <= min) nowIdx = k; });
  const fold = live && nowIdx > 1;
  return `<ol class="tl${fold ? " fold" : ""}">${fold ? `<li class="pastbtn"><button data-unfold>前面 ${nowIdx} 项已过去，点开看</button></li>` : ""}${day.items.map((it, k) => {
    const cls = live ? (k < nowIdx ? "done" : k === nowIdx ? "now" : "") : "";
    const kd = kindOf(it), s = splitItem(it), has = s.detail.length > 0, open = live && has && k === nowIdx + 1;
    return `<li class="${cls}${has ? " has" : ""}${open ? " open" : ""}"><span class="t">${esc(it.t)}${s.end ? `<small>${s.end}</small>` : ""}</span><span class="dot k-${kd || "x"}">${kd ? svgI(I[kd]) : ""}</span><span class="w"${has ? ` role="button" tabindex="0" aria-expanded="${open}"` : ""}>${esc(s.short)}${has ? `<span class="n">${s.detail.map(esc).join("<br>")}</span>` : ""}</span>${navBtn(it.p)}</li>`;
  }).join("")}</ol>`;
}
const tipsHtml = d => d.tips && d.tips.length ? `<details class="tips"><summary>情况有变时怎么办</summary>${d.tips.map(t => `<p>${esc(t)}</p>`).join("")}</details>` : "";
const driveChip = d => d.drive ? `<span class="chipx">${svgI(I.car)}${esc(d.drive.replace(/^约\s*/, ""))}</span>` : "";

/* ---------- 三餐与住宿 ---------- */
const stayRow = d => d.sleep ? `<div class="stay">${svgI(I.hotel)}<span>${esc(P[d.sleep].n)}</span>${navBtn(d.sleep)}</div>` : "";
function mealsBlock(d) {
  const rows = (d.meals || []).map(m => `<li>${svgI(I.food)}<span class="v"><span class="k">${m.k}</span>${m.t ? `<span class="t">${esc(m.t)}</span>` : ""}${esc(m.w)}</span>${navBtn(m.p)}</li>`);
  return `<ul class="meals">${rows.join("")}</ul>`;
}

/* ---------- 今天 ---------- */
const dur = m => m >= 60 ? `${Math.floor(m / 60)} 小时${m % 60 ? " " + (m % 60) + " 分" : ""}` : `${m} 分钟`;
function heroHtml(d, phase) {
  const body = it => { const s = splitItem(it), kd = kindOf(it); return `<div class="hero-t">${esc(it.t)}</div><div class="hero-w">${kd ? svgI(I[kd]) : ""}${esc(s.short)}</div>`; };
  if (phase === "after") return `<section class="hero"><div class="hero-k">旅途结束</div><div class="hero-w">行程和地图都还在，随时可以回看。</div></section>`;
  if (phase === "before") {
    const days = Math.ceil((Date.parse(T.start + "T00:00:00Z") - Date.now()) / 864e5);
    return `<section class="hero"><div class="hero-k">${days <= 1 ? "明天出发" : `还有 ${days} 天出发`}</div>${body(d.items[0])}</section>`;
  }
  const { min } = isNow();
  let cur = null, next = null;
  d.items.forEach(it => { const m = itemMin(it); if (m == null) return; if (m <= min) cur = it; else if (!next) next = it; });
  if (!next) return `<section class="hero"><div class="hero-k">今天的安排到这里</div>${d.sleep ? `<div class="hero-w">${svgI(I.hotel)}${esc(P[d.sleep].n)}</div><div class="btnrow"><a class="btn" href="${gmaps(P[d.sleep].q)}">${svgI(I.nav)}导航回住处</a></div>` : ""}</section>`;
  return `<section class="hero">
    <div class="hero-k">${dur(itemMin(next) - min)}后</div>${body(next)}
    ${next.p ? `<div class="btnrow"><button class="btn" data-place="${next.p}">${svgI(I.nav)}导航</button></div>` : ""}</section>`;
}
function renderToday() {
  const { i, phase } = dayIndexForToday();
  const d = T.days[i];
  const nx = phase === "during" && i + 1 < T.days.length ? T.days[i + 1] : null;
  $("#v-today").innerHTML = `${heroHtml(d, phase)}
    <section class="sec">${condRow(d.date)}</section>
    <section class="sec"><div class="sech"><h2>${esc(d.title)}</h2>${driveChip(d)}</div>
      ${dayBar(d, phase === "during")}
      ${timeline(d, phase === "during")}
      ${stayRow(d)}
      <div class="btnrow"><button class="btn alt" data-goto-map="${d.date}">看这天的地图</button></div>
      ${tipsHtml(d)}</section>
    ${nx ? `<button class="nextday" data-goto-plan="${nx.date}"><span class="k">明天</span><b>${esc(nx.title)}</b>${condMini(nx.date)}</button>` : ""}`;
  $("#topSub").textContent = phase === "during" ? `第 ${i + 1} 天　${fmtDate(d.date)} ${d.wd}　${new Date().toISOString().slice(11, 16)}` : `${fmtDate(d.date)} ${d.wd}`;
}

/* ---------- 行程 ---------- */
function renderPlan() {
  const { i, phase } = dayIndexForToday();
  $("#v-plan").innerHTML = T.days.map((d, k) => {
    const st = phase === "during" ? (k < i ? "past" : k === i ? "today" : "") : phase === "after" ? "past" : "";
    return `<details class="day ${st}" data-day="${d.date}" ${st === "today" ? "open" : ""}>
      <summary><span class="d"><b>${fmtDate(d.date)}</b>${d.wd}</span><span class="ttl">${esc(d.title)}</span>${condMini(d.date)}</summary>
      <div class="body"><p class="lead">${esc(d.lead)}</p>
        <div class="sech">${driveChip(d)}</div>
        ${dayBar(d, false)}
        ${timeline(d, false)}
        ${mealsBlock(d)}${stayRow(d)}
        <div class="btnrow"><button class="btn alt" data-goto-map="${d.date}">看这天的地图</button></div>
        ${tipsHtml(d)}</div>
    </details>`; }).join("");
}

/* ---------- 须知 ---------- */
function renderInfo() {
  const hotels = T.days.filter(d => d.sleep).reduce((a, d) => { const h = P[d.sleep]; const last = a[a.length - 1]; if (last && last.h === h) last.to = d.date; else a.push({ h, from: d.date, to: d.date }); return a; }, []);
  const fold = (title, body, open) => `<details class="fold" ${open ? "open" : ""}><summary>${title}</summary><div class="fb">${body}</div></details>`;
  const row = (ic, k, v, p) => `<li>${svgI(I[ic])}<span class="v"><span class="k">${k}</span>${v}</span>${p ? navBtn(p) : "<span></span>"}</li>`;
  $("#v-info").innerHTML = `
  <section class="sec">
    <div class="btnrow"><a class="btn call" href="tel:112"><b>112</b>报警、急救</a><a class="btn call alt" href="tel:+3547737070"><b>道路救援</b>Blue Car +354 773 7070</a></div>
    <div class="btnrow"><a class="btn alt" href="https://umferdin.is/en">${svgI(I.road)}路况</a><a class="btn alt" href="https://en.vedur.is/weather/forecasts/aurora/">${svgI(I.cloud)}极光和云量</a></div></section>

  <section class="sec"><h2>航班、车、住宿</h2>
    <ul class="meals">
      ${row("air", "12/2 去程 FI533", "慕尼黑 13:00，16:00 到 KEF")}
      ${row("air", "12/9 回程 FI532", "KEF 07:20，12:05 到慕尼黑")}
      ${row("car", "Blue Car 租车", "Blikavöllur 3，冬季 05:00–02:00", "bluecar")}
      ${hotels.map(x => row("hotel", `${fmtDate(x.from)}${x.to !== x.from ? "–" + fmtDate(x.to) : ""}`, esc(x.h.n), Object.keys(P).find(k => P[k] === x.h))).join("")}
      ${row("sight", "12/5 冰洞 09:30–15:30", "Glacier Adventure，2 位成人，Hali 营地集合")}
    </ul></section>

  <section class="sec"><h2>开车和天气</h2>
  ${fold("每天出发前", `<ul class="plain">${T.daily.map(x => `<li>${esc(x)}</li>`).join("")}</ul>`)}
  ${fold("冰岛特有的开车规则", `<ul class="plain">
    <li><b>双车道环岛内道优先</b>：第一个出口就出走外道，更远的走内道；进环岛后不能变道。外道车要让内道出环岛的车。</li>
    <li><b>单车道桥</b>（标志 Einbreið brú）：先到先过，对面有车已上桥就在桥头等。</li>
    <li>限速：铺装路 90，碎石路 80，镇内 50 或更低；测速摄像头多，罚单经租车公司扣款。</li>
    <li>全天开近光灯；红灯不能右转；没有标志的路口让右边来车。</li>
    <li>开车的人一滴酒都不喝；开车不能手持手机。</li>
    <li>严禁开下公路；不要停在路边拍照或看极光，开进正规停车场或岔路再停。</li></ul>`)}
  ${fold("冬天", `<ul class="plain">
    <li><b>风比冰危险</b>：开车门时两只手抓牢，尽量车头朝着风停。车门被风吹坏，基本险大多不赔。</li>
    <li>桥面和背阴处的冰看不出来：别急刹，跟车距离留大。</li>
    <li>vedur.is 有黄色以上大风预警就重新考虑路线。</li></ul>`)}
  ${fold("加油", `<ul class="plain">
    <li>插卡，输 PIN，选固定金额（别选加满，冻结金额会很高），选油泵号，加油。</li>
    <li>汽油 Bensín，柴油 Dísel；以油枪上的字为准。</li>
    <li>中国信用卡 6 位密码在 N1 不一定能用：用德国卡，或在有人值守的 N1 买预付加油卡（只能在 N1 用）。</li></ul>`)}
  ${fold("路牌常见词", `<table class="kv">
      <tr><td>Einbreið brú</td><td>单车道桥</td></tr>
      <tr><td>Blindhæð</td><td>前方坡顶看不到对面来车，靠右减速</td></tr>
      <tr><td>Malbik endar</td><td>铺装路结束，进入碎石路，减速</td></tr>
      <tr><td>Hálka</td><td>路面结冰</td></tr>
      <tr><td>Lokað</td><td>封闭</td></tr>
      <tr><td>Gjaldskylda</td><td>收费停车</td></tr>
    </table>`)}
  ${fold("看极光", `<ul class="plain">
    <li>每天下午看 vedur.is 极光页：云量比极光强度更关键，白色区域是晴天。</li>
    <li>21:00–01:00 最有可能。离开镇上灯光 10–15 分钟，停进正规停车区，关车灯等 15 分钟。</li>
    <li>手机用夜景模式放稳；肉眼常是淡灰白，相机里才是绿色。</li></ul>`)}
  ${fold("黑沙滩 Reynisfjara", `<p>入口警示灯：黄灯不进黄色区域；红灯海滩关闭，只在观景台看。离海水至少 30 米，永远不要背对大海。</p>`)}
  </section>

  <section class="sec"><p class="muted" id="swState">检查中…</p>
    <div class="btnrow"><button class="btn alt" id="updBtn">检查更新</button></div></section>`;
  swStatus();
  $("#updBtn").onclick = async () => {
    if (!("serviceWorker" in navigator)) return;
    const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update();
    location.reload();
  };
}
async function swStatus() {
  const el = $("#swState"); if (!el) return;
  if (!("serviceWorker" in navigator)) { el.textContent = "这个浏览器不支持离线使用"; return; }
  const r = await navigator.serviceWorker.getRegistration();
  el.textContent = r && r.active ? `没有网络也能打开。版本 ${window.APP_VERSION || ""}` : "离线内容下载中";
}

/* ---------- 地图 ---------- */
const proj = (lat, lon) => [(lon - S.LON0) * S.C * S.K, (S.LAT0 - lat) * S.K];
const svg = $("#map");
let vb = { x: 0, y: 0, w: S.W, h: S.H }, mapDay = null, gpsPos = null, gpsWatch = null;

// 底图地名：[名称, 纬度, 经度, 类型, 显示级别(1=始终, 2=放大, 3=再放大)]
const GEO = [
  ["Reykjavík", 64.147, -21.94, "town", 1], ["Akureyri", 65.68, -18.1, "town", 1], ["Höfn", 64.25, -15.2, "town", 1],
  ["Vík", 63.42, -19.0, "town", 1], ["Egilsstaðir", 65.26, -14.4, "town", 1], ["Ísafjörður", 66.07, -23.13, "town", 1],
  ["Vatnajökull", 64.42, -16.8, "ice", 1],
  ["Selfoss", 63.933, -21.0, "town", 1], ["Keflavík", 64.0, -22.56, "town", 1], ["Jökulsárlón", 64.05, -16.18, "town", 1], ["Kirkjubæjarklaustur", 63.79, -18.05, "town", 2],
  ["Mýrdalsjökull", 63.65, -19.1, "ice", 2], ["Langjökull", 64.75, -20.2, "ice", 2], ["Hofsjökull", 64.8, -18.8, "ice", 2], ["Borgarnes", 64.54, -21.92, "town", 2],
  ["Hella", 63.835, -20.4, "town", 3], ["Hvolsvöllur", 63.75, -20.23, "town", 3], ["Hveragerði", 64.0, -21.19, "town", 3],
  ["Grindavík", 63.84, -22.43, "town", 3], ["Eyjafjallajökull", 63.62, -19.62, "ice", 3], ["Skaftafell", 64.016, -16.966, "town", 3],
  ["Laugarvatn", 64.215, -20.73, "town", 3], ["Þingvallavatn", 64.18, -21.15, "ice", 3], ["Öræfajökull", 64.0, -16.65, "ice", 3], ["Flúðir", 64.13, -20.33, "town", 3]
];
function mapPlaces(day) {
  if (!day) { const seen = new Set(); return Object.keys(P).filter(k => !seen.has(k) && seen.add(k)); }
  const d = T.days.find(x => x.date === day); const out = [];
  d.items.forEach(it => { if (it.p && !out.includes(it.p)) out.push(it.p); });
  if (d.sleep && !out.includes(d.sleep)) out.push(d.sleep);
  const st = startOf(day);
  return st ? [st, ...out.filter(k => k !== st)] : out; // 出发地（前一晚住处）排第一
}
function startOf(day) { const i = T.days.findIndex(x => x.date === day); return i > 0 ? T.days[i - 1].sleep : null; }
const mkLabel = (day, n) => { const st = startOf(day); return st ? (n === 0 ? "起" : String(n)) : String(n + 1); };
function fitTo(day) {
  const pts = [];
  if (day) { (T.routes[day] || []).forEach(([a, b]) => pts.push(proj(a, b))); mapPlaces(day).forEach(k => pts.push(proj(P[k].lat, P[k].lon))); }
  if (!pts.length) { vb = { x: 0, y: 0, w: S.W, h: S.H }; return; }
  let x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]));
  let y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
  const pad = Math.max(6, (x1 - x0) * .15, (y1 - y0) * .15);
  x0 -= pad; x1 += pad; y0 -= pad; y1 += pad;
  const box = svg.getBoundingClientRect(); const ar = (box.width || 360) / (box.height || 500);
  let w = x1 - x0, h = y1 - y0;
  if (w / h > ar) { const nh = w / ar; y0 -= (nh - h) / 2; h = nh; } else { const nw = h * ar; x0 -= (nw - w) / 2; w = nw; }
  // 右侧给缩放按钮留出位置
  const f = (box.width || 360) / Math.max(200, (box.width || 360) - 60);
  vb = { x: x0, y: y0 - h * (f - 1) / 2, w: w * f, h: h * f };
}
function drawMap() {
  const box = svg.getBoundingClientRect(); const px = vb.w / (box.width || 360); // 每个屏幕像素对应的地图单位
  const r = 9 * px, fs = 12 * px, sw = 3 * px;
  const days = mapDay ? [mapDay] : T.days.map(d => d.date);
  let h = `<rect x="-50" y="-50" width="${S.W + 100}" height="${S.H + 100}" fill="#0a1524"/>`;
  h += `<path d="${S.d}" fill="#15233a" stroke="#34506e" stroke-width="${px}"/>`;
  days.forEach(dd => {
    const ci = T.days.findIndex(x => x.date === dd); const pts = (T.routes[dd] || []).map(([a, b]) => proj(a, b));
    if (pts.length > 1) h += `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${DAY_COLORS[ci]}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
  });
  // ---- 标注：先放地点名，再放城镇和冰川；互相避让，放不下就不显示 ----
  const boxes = [{ x: vb.x + vb.w - 56 * px, y: vb.y, w: 56 * px, h: 200 * px }]; // 缩放按钮区域不放标注
  const hit = b => boxes.some(o => b.x < o.x + o.w && b.x + b.w > o.x && b.y < o.y + o.h && b.y + b.h > o.y);
  const tw = (t, f) => [...t].reduce((s, ch) => s + (ch.charCodeAt(0) > 0x2e7f ? 1 : 0.58), 0) * f;
  const place = (x, y, t, f, off, order) => {
    const w = tw(t, f), hh = f * 1.3;
    const c = { r: [x + off, y - hh / 2], l: [x - off - w, y - hh / 2], t: [x - w / 2, y - off - hh], b: [x - w / 2, y + off], c: [x - w / 2, y - hh / 2],
      br: [x + off * .8, y + off * .8], tr: [x + off * .8, y - off * .8 - hh], bl: [x - off * .8 - w, y + off * .8], tl: [x - off * .8 - w, y - off * .8 - hh] };
    for (const k of order) { const b = { x: c[k][0], y: c[k][1], w, h: hh }; if (b.x < vb.x || b.x + w > vb.x + vb.w || b.y < vb.y || b.y + hh > vb.y + vb.h) continue; if (!hit(b)) { boxes.push(b); return b; } }
    return null;
  };
  const txt = (b, t, f, fill, extra = "") => `<text x="${b.x}" y="${b.y + b.h * .76}" font-size="${f}" fill="${fill}" stroke="#070e1a" stroke-width="${px * 3}" paint-order="stroke" ${extra}>${esc(t)}</text>`;
  const short = p => p.s || p.n.split(/[（(]/)[0].trim();
  const list = mapPlaces(mapDay);
  const stopLabels = mapDay || vb.w < 60;
  let markH = "", labelH = "", baseH = "";
  const pts = list.map((k, n) => { const p = P[k]; const [x, y] = proj(p.lat, p.lon); return { k, n, p, x, y }; });
  const mr = mapDay ? r : r * .6;
  pts.forEach(o => boxes.push({ x: o.x - mr, y: o.y - mr, w: mr * 2, h: mr * 2 }));
  pts.forEach(({ k, n, p, x, y }) => {
    const ci = mapDay ? T.days.findIndex(d => d.date === mapDay) : T.days.findIndex(d => d.items.some(it => it.p === k) || d.sleep === k);
    const col = DAY_COLORS[Math.max(0, ci)];
    let m = `<g class="mk" data-place="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${mr}" fill="${p.k === "hotel" ? "#ffffff" : col}" stroke="#070e1a" stroke-width="${px * 1.5}"/>`;
    if (mapDay) m += `<text x="${x}" y="${y + fs * .36}" font-size="${fs}" text-anchor="middle" font-weight="700" fill="#070e1a">${mkLabel(mapDay, n)}</text>`;
    m += `</g>`;
    markH = m + markH; // 靠前的站点画在上层，出发地不被盖住
    if (stopLabels) { const b = place(x, y, short(p), fs, mr * 1.4, ["r", "l", "br", "tr", "bl", "tl", "b", "t"]); if (b) labelH += txt(b, short(p), fs, "#eaf2f8"); }
  });
  const tier = vb.w > 250 ? 1 : vb.w > 110 ? 2 : 3;
  const bf = 11 * px;
  GEO.filter(g => g[4] <= tier).forEach(([name, lat, lon, kind]) => {
    const [x, y] = proj(lat, lon);
    if (x < vb.x || x > vb.x + vb.w || y < vb.y || y > vb.y + vb.h) return;
    if (kind === "ice") { const b = place(x, y, name, bf, 0, ["c"]); if (b) baseH += txt(b, name, bf, "#7ad9f5", 'font-style="italic"'); return; }
    const dot = { x: x - 3 * px, y: y - 3 * px, w: 6 * px, h: 6 * px };
    const b = place(x, y, name, bf, 6 * px, ["r", "l", "tr", "br", "tl", "bl", "t", "b"]);
    if (b) { if (!hit(dot)) baseH += `<rect x="${x - 2 * px}" y="${y - 2 * px}" width="${4 * px}" height="${4 * px}" fill="#8c9eb3"/>`; baseH += txt(b, name, bf, "#8c9eb3"); }
  });
  h += baseH + markH + labelH;
  // 比例尺
  const kmU = 1 / 1.1119; const nice = [1, 2, 5, 10, 20, 50, 100, 200].find(k => k * kmU / px >= 50) || 200;
  const sx = vb.x + 12 * px, sy = vb.y + vb.h - 12 * px, sl = nice * kmU;
  h += `<path d="M${sx} ${sy - 4 * px}V${sy}H${sx + sl}V${sy - 4 * px}" fill="none" stroke="#8c9eb3" stroke-width="${px * 1.5}"/><text x="${sx + sl + 5 * px}" y="${sy}" font-size="${10 * px}" fill="#8c9eb3">${nice} km</text>`;
  if (gpsPos) { const [x, y] = proj(gpsPos.lat, gpsPos.lon); h += `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="rgba(124,196,255,.25)"/><circle cx="${x}" cy="${y}" r="${r * .8}" fill="#2f8cff" stroke="#fff" stroke-width="${px * 2}"/>`; }
  svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  svg.innerHTML = h;
}
function renderChips() {
  const chips = [`<button class="chip ${mapDay ? "" : "on"}" data-day="">全部</button>`].concat(T.days.map((d, i) =>
    `<button class="chip ${mapDay === d.date ? "on" : ""}" data-day="${d.date}" style="${mapDay === d.date ? "" : `border-color:${DAY_COLORS[i]}`}">${fmtDate(d.date)}</button>`));
  $("#dayChips").innerHTML = chips.join("");
  // 当天地点编号列表（与地图上的数字对应）
  const ml = $("#mapList");
  ml.style.display = mapDay ? "" : "none";
  if (!mapDay) { ml.innerHTML = ""; return; }
  ml.innerHTML = `<ol class="tl stops">${mapPlaces(mapDay).map((k, n) => {
    const d = T.days.find(x => x.date === mapDay); const it = d.items.find(i => i.p === k && !i.w.startsWith("出发")) || d.items.find(i => i.p === k);
    const isStart = n === 0 && startOf(mapDay) === k;
    const note = isStart ? (d.sleep === k ? "出发 · 今晚住宿" : "出发") : it ? esc(it.t) : "今晚住宿";
    return `<li><span class="dot num">${mkLabel(mapDay, n)}</span><span class="w">${esc(P[k].n)}<span class="n">${note}</span></span>${navBtn(k)}</li>`;
  }).join("")}</ol>`;
}
function showMap(day) {
  mapDay = day || null; renderChips(); switchView("map");
  requestAnimationFrame(() => { fitTo(mapDay); drawMap(); });
}
// 缩放与拖动
function zoomAt(f, cx, cy) {
  const nw = Math.min(S.W * 1.5, Math.max(1.5, vb.w * f)); const k = nw / vb.w;
  vb = { x: cx - (cx - vb.x) * k, y: cy - (cy - vb.y) * k, w: nw, h: vb.h * k }; drawMap();
}
function toMap(clientX, clientY) { const b = svg.getBoundingClientRect(); return [vb.x + (clientX - b.left) / b.width * vb.w, vb.y + (clientY - b.top) / b.height * vb.h]; }
const ptrs = new Map(); let pinch0 = null, moved = 0, lastTap = 0;
svg.addEventListener("pointerdown", e => { svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), w: vb.w }; } });
svg.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return; const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2 && pinch0) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const [cx, cy] = toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); zoomAt((pinch0.w * pinch0.d / d) / vb.w, cx, cy); moved += 10; return; }
  const bx = svg.getBoundingClientRect(); const dx = (e.clientX - prev[0]) / bx.width * vb.w, dy = (e.clientY - prev[1]) / bx.height * vb.h;
  moved += Math.abs(e.clientX - prev[0]) + Math.abs(e.clientY - prev[1]); vb.x -= dx; vb.y -= dy; drawMap();
});
const up = e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null;
  if (moved < 6 && e.type === "pointerup") {
    const g = document.elementFromPoint(e.clientX, e.clientY)?.closest(".mk");
    if (g) { openPlace(g.dataset.place); return; }
    const now = Date.now(); if (now - lastTap < 300) { const [cx, cy] = toMap(e.clientX, e.clientY); zoomAt(.5, cx, cy); } lastTap = now;
  }
};
svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
svg.addEventListener("wheel", e => { e.preventDefault(); const [cx, cy] = toMap(e.clientX, e.clientY); zoomAt(e.deltaY > 0 ? 1.2 : 1 / 1.2, cx, cy); }, { passive: false });
$("#zIn").onclick = () => zoomAt(.6, vb.x + vb.w / 2, vb.y + vb.h / 2);
$("#zOut").onclick = () => zoomAt(1 / .6, vb.x + vb.w / 2, vb.y + vb.h / 2);
$("#zFit").onclick = () => { fitTo(mapDay); drawMap(); };
$("#gps").onclick = () => {
  const b = $("#gps");
  if (gpsWatch != null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; gpsPos = null; b.classList.remove("on"); drawMap(); return; }
  if (!navigator.geolocation) { alert("这个设备不支持定位"); return; }
  b.classList.add("on");
  gpsWatch = navigator.geolocation.watchPosition(p => {
    const first = !gpsPos; gpsPos = { lat: p.coords.latitude, lon: p.coords.longitude };
    if (first) { const [x, y] = proj(gpsPos.lat, gpsPos.lon); vb = { x: x - vb.w / 2, y: y - vb.h / 2, w: vb.w, h: vb.h }; }
    drawMap();
  }, err => { alert("定位失败：" + err.message + "\n（需要在设置里允许定位）"); b.classList.remove("on"); gpsWatch = null; }, { enableHighAccuracy: true, maximumAge: 10000 });
};
window.addEventListener("resize", () => { if ($("#v-map").classList.contains("active")) drawMap(); });

/* ---------- 地点弹层 ---------- */
function openPlace(k) {
  const p = P[k]; if (!p) return;
  const uses = []; T.days.forEach(d => d.items.forEach(it => { if (it.p === k) uses.push(`${fmtDate(d.date)} ${it.t} ${it.w}`); }));
  $("#sheetCard").innerHTML = `<button class="x" id="sx">×</button><h3>${esc(p.n)}</h3>
    ${uses.length ? `<ul class="plain">${uses.map(u => `<li>${esc(u)}</li>`).join("")}</ul>` : ""}
    <div class="btnrow"><a class="btn" href="${gmaps(p.q)}">Google 地图导航</a><a class="btn alt" href="${amaps(p.q)}">苹果地图</a></div>`;
  $("#sheet").classList.add("show"); $("#sx").onclick = closeSheet;
}
function closeSheet() { $("#sheet").classList.remove("show"); }
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });

/* ---------- 切换页面 & 事件代理 ---------- */
function switchView(v) {
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("active", s.id === "v-" + v));
  document.querySelectorAll("#tabs button").forEach(b => { const on = b.dataset.v === v; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  const titles = { today: "冰岛", plan: "行程", map: "地图", info: "须知" };
  $("#topTitle").textContent = titles[v]; window.scrollTo(0, 0);
  if (v === "today") renderToday(); else $("#topSub").textContent = `${fmtDate(T.start)} 到 ${fmtDate(T.end)}`;
  if (v === "map") requestAnimationFrame(() => { if (!svg.getAttribute("viewBox")) fitTo(mapDay); drawMap(); });
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.v === "map" && !svg.getAttribute("viewBox")) { const { i, phase } = dayIndexForToday(); mapDay = phase === "during" ? T.days[i].date : null; renderChips(); } switchView(b.dataset.v); });
document.addEventListener("click", e => {
  const rd = e.target.closest("[data-road]"); if (rd) { const l = document.querySelector(".roadlist"); if (l) l.hidden = !l.hidden; return; }
  const uf = e.target.closest("[data-unfold]"); if (uf) { uf.closest(".tl").classList.remove("fold"); return; }
  const w = e.target.closest(".tl li.has .w"); if (w) { const on = w.parentElement.classList.toggle("open"); w.setAttribute("aria-expanded", on); return; }
  const n = e.target.closest("[data-place]"); if (n && !n.classList.contains("mk")) { openPlace(n.dataset.place); return; }
  const g = e.target.closest("[data-goto-map]"); if (g) { showMap(g.dataset.gotoMap); return; }
  const pl = e.target.closest("[data-goto-plan]"); if (pl) { switchView("plan"); const el = document.querySelector(`details.day[data-day="${pl.dataset.gotoPlan}"]`); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } return; }
  const c = e.target.closest(".chip"); if (c) { mapDay = c.dataset.day || null; renderChips(); fitTo(mapDay); drawMap(); }
});

/* ---------- 禁止整页缩放（地图自己的双指缩放不受影响） ---------- */
// iOS 会忽略 viewport 里的 user-scalable=no，要拦截它自己的手势事件
["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", e => { if (e.touches.length > 1 && !e.target.closest("#map")) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0; // 双击放大
document.addEventListener("touchend", e => { const now = Date.now(); if (now - lastTouchEnd < 300 && !e.target.closest("#map")) e.preventDefault(); lastTouchEnd = now; }, { passive: false });

/* ---------- 启动 ---------- */
renderToday(); renderPlan(); renderInfo(); renderChips();
setInterval(() => { if ($("#v-today").classList.contains("active")) renderToday(); }, 60000);
refreshLive();
setInterval(refreshLive, 20 * 60000);
window.addEventListener("online", refreshLive);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refreshLive(); });
if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => { r.update(); setTimeout(swStatus, 1500); }).catch(() => {});
  // 新版本装好后自动刷新一次
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.addEventListener("message", e => { if (e.data && e.data.v) { window.APP_VERSION = e.data.v; swStatus(); } });
  navigator.serviceWorker.ready.then(r => r.active && r.active.postMessage("v"));
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
})();
