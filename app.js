(() => {
"use strict";
let T = window.TRIP;
try {
  const ok = T && Array.isArray(T.days) && T.days.length && T.places && Array.isArray(T.photos) && T.days.every(d => d.date && Array.isArray(d.stops));
  if (ok) localStorage.setItem("ice-memory-good", JSON.stringify(T));
  else { T = JSON.parse(localStorage.getItem("ice-memory-good")); window.TRIP = T; }
} catch {}
if (!T) { document.body.innerHTML = '<p style="padding:24px">data.js 格式有误</p>'; throw new Error("data.js invalid"); }
const P = T.places, S = window.MAP_SHAPE;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const DAY_COLORS = ["#7ad9f5", "#5ff0b0", "#ffc266", "#c7a4ff", "#ff8fb1", "#3fd6c8", "#a6e36a", "#b6c6d8"];
const fmtDate = d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日`;
const dayNum = d => +d.slice(8, 10);

/* ---------- 照片 ---------- */
const PH = T.photos.map(([id, p, w, h]) => ({ id, p, w, h }));
const byPlace = {}; PH.forEach(x => (byPlace[x.p] = byPlace[x.p] || []).push(x));
const thumb = id => `p/t/${id}.jpg`, full = id => `p/${id}.jpg`;
const placesOfDay = d => { const ks = [...d.stops]; if (d.aurora && !ks.includes(d.aurora)) ks.push(d.aurora); return ks; };
const photosOfDay = d => placesOfDay(d).flatMap(k => byPlace[k] || []);
const daysOfPlace = k => T.days.filter(d => placesOfDay(d).includes(k) || d.sleep === k);
const datesOf = k => daysOfPlace(k).map(d => fmtDate(d.date)).join(" · ");
const isStop = k => !["air", "car", "hotel"].includes(P[k].k) || (byPlace[k] || []).length > 0;

/* ---------- 导航链接 ---------- */
const gmaps = q => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
const amaps = q => `https://maps.apple.com/?q=${encodeURIComponent(q)}`;

/* ---------- 图标 ---------- */
const svgI = (d, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  air: `<path d="M12 3c.8 0 1.4.7 1.4 1.6V9l7 4.2v1.8l-7-2v4.2l2 1.5V20l-3.4-1-3.4 1v-1.3l2-1.5V13l-7 2v-1.8L10.6 9V4.6C10.6 3.7 11.2 3 12 3z"/>`,
  car: `<path d="M4 16.5h16v-4.3L18 7H6l-2 5.2v4.3zM4.4 12h15.2M6 16.5v2M18 16.5v2"/><circle cx="7.6" cy="14.3" r=".7"/><circle cx="16.4" cy="14.3" r=".7"/>`,
  sight: `<path d="M4 8h3.2l1.4-2h6.8l1.4 2H20v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>`,
  food: `<path d="M7 3v6.5a2 2 0 0 0 4 0V3M9 3v18M16.5 21V3c-1.8 1.8-2.5 4.2-2.5 7.5h2.5"/>`,
  hotel: `<path d="M3 19V6M3 16h18v3M21 16v-3.5a2.5 2.5 0 0 0-2.5-2.5H10V16M6.5 13.2a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>`,
  map: `<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>`,
  aurora: `<path d="M3 17c3-6 6-9 9-9s5 3 9 1M3 20c4-4 7-6 10-6s5 1 8 0"/><circle cx="18" cy="5" r=".6"/><circle cx="7" cy="6" r=".6"/>`
};

/* ---------- 回忆 ---------- */
function renderHome() {
  const cover = PH.find(x => x.id === T.cover) || PH[0];
  const stops = new Set(); T.days.forEach(d => placesOfDay(d).forEach(k => { if (isStop(k)) stops.add(k); }));
  const aur = T.days.filter(d => d.aurora).length;
  const stat = (n, k) => `<div class="cond"><b>${n}</b><span>${k}</span></div>`;
  $("#v-today").innerHTML = `
    <section class="cover" data-ph="${cover.id}">
      <img src="${full(cover.id)}" alt="" decoding="async">
      <div class="cv"><h1>${esc(T.title)}</h1><p>${T.start.slice(0, 4)}.${+T.start.slice(5, 7)}.${dayNum(T.start)} – ${+T.end.slice(5, 7)}.${dayNum(T.end)}</p></div>
    </section>
    <section class="sec"><div class="conds">${stat(T.days.length, "天")}${stat(stops.size, "个地方")}${T.fuelL ? stat(T.fuelL.toFixed(1), "升油") : ""}${aur ? stat(aur, "晚极光") : ""}</div></section>
    ${T.days.map((d, i) => dayCard(d, i)).join("")}`;
}
function dayCard(d, i) {
  const ph = photosOfDay(d);
  const chips = placesOfDay(d).filter(isStop).map(k => `<button class="pchip" data-place="${k}">${P[k].k === "food" ? svgI(I.food) : ""}${esc(P[k].n)}</button>`).join("");
  return `<article class="dcard" style="--dc:${DAY_COLORS[i]}">
    <header><span class="dd"><b>${dayNum(d.date)}</b>${+d.date.slice(5, 7)}月 ${d.wd}</span><h2>${esc(d.title)}</h2>${d.aurora ? `<span class="aurtag">${svgI(I.aurora)}极光</span>` : ""}</header>
    ${ph.length ? `<div class="strip">${ph.map((x, k) => `<button class="th${k === 0 && ph.length > 2 ? " wide" : ""}" data-lb="day:${i}:${k}" aria-label="${esc(P[x.p].n)}"><img src="${thumb(x.id)}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>` : ""}
    <div class="pchips">${chips}</div>
  </article>`;
}

/* ---------- 路线 ---------- */
function renderPlan() {
  $("#v-plan").innerHTML = `<div class="month">${+T.start.slice(0, 4)} 年 ${+T.start.slice(5, 7)} 月</div><div class="days">` + T.days.map((d, i) => {
    const rows = d.stops.map((k, n) => {
      const ph = (byPlace[k] || [])[0];
      return `<li data-place="${k}"><span class="dot num" style="background:${DAY_COLORS[i]};border-color:${DAY_COLORS[i]}">${n + 1}</span><span class="w">${esc(P[k].n)}${d.aurora === k ? `<span class="n aurn">${svgI(I.aurora)}极光</span>` : ""}</span>${ph ? `<img class="rth" src="${thumb(ph.id)}" alt="" loading="lazy">` : "<span></span>"}</li>`;
    }).join("");
    const extra = d.aurora && !d.stops.includes(d.aurora) && d.aurora !== d.sleep ? `<li data-place="${d.aurora}"><span class="dot">${svgI(I.aurora)}</span><span class="w">${esc(P[d.aurora].n)}<span class="n aurn">极光</span></span>${(byPlace[d.aurora] || [])[0] ? `<img class="rth" src="${thumb(byPlace[d.aurora][0].id)}" alt="" loading="lazy">` : "<span></span>"}</li>` : "";
    return `<details class="day" data-day="${d.date}">
      <summary><span class="d">${d.wd}<b>${dayNum(d.date)}</b></span><span class="ttl">${esc(d.title)}</span><span class="cnt">${photosOfDay(d).length ? photosOfDay(d).length + " 张" : ""}</span></summary>
      <div class="body">
        <div class="sech"><span></span><button class="nav" data-goto-map="${d.date}" aria-label="在地图上看这天">${svgI(I.map)}</button></div>
        <ol class="tl stops route">${rows}${extra}</ol>
        ${d.sleep ? `<div class="stay" data-place="${d.sleep}">${svgI(I.hotel)}<span>${esc(P[d.sleep].n)}${d.aurora === d.sleep ? `<span class="n aurn">${svgI(I.aurora)}极光</span>` : ""}</span>${(byPlace[d.sleep] || [])[0] && d.aurora === d.sleep ? `<img class="rth" src="${thumb(byPlace[d.sleep][0].id)}" alt="" loading="lazy">` : "<span></span>"}</div>` : ""}
      </div>
    </details>`;
  }).join("") + `</div>`;
}

/* ---------- 相册：按地点 ---------- */
let groups = [];
function renderAlbum() {
  const seen = new Set(); groups = [];
  T.days.forEach(d => placesOfDay(d).forEach(k => { if (byPlace[k] && !seen.has(k)) { seen.add(k); groups.push({ k, d, ph: byPlace[k] }); } }));
  $("#v-info").innerHTML = `<div class="month">${PH.length} 张</div>` + groups.map((g, gi) =>
    `<section class="sec album"><div class="sech"><h2>${esc(P[g.k].n)}</h2><span class="chipx">${datesOf(g.k)}</span></div>
      <div class="grid">${g.ph.map((x, k) => `<button class="th" data-lb="grp:${gi}:${k}" aria-label="${esc(P[x.p].n)}"><img src="${thumb(x.id)}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div></section>`).join("");
}

/* ---------- 看大图：左右滑 ---------- */
let lbList = [];
function openLB(list, idx) {
  lbList = list;
  const box = $("#lbs");
  box.innerHTML = list.map(x => `<figure><img data-src="${full(x.id)}" src="${thumb(x.id)}" alt="" decoding="async"></figure>`).join("");
  $("#lb").classList.add("show"); document.body.classList.add("noscroll");
  requestAnimationFrame(() => { box.scrollLeft = idx * box.clientWidth; lbUpdate(); });
}
function lbUpdate() {
  const box = $("#lbs"); const i = Math.round(box.scrollLeft / Math.max(1, box.clientWidth));
  const x = lbList[i]; if (!x) return;
  const ds = datesOf(x.p);
  $("#lbc").innerHTML = `<b>${esc(P[x.p].n)}</b><span>${ds}</span><span class="cnt">${i + 1} / ${lbList.length}</span>`;
  [i - 1, i, i + 1].forEach(j => { const im = box.children[j] && box.children[j].firstElementChild; if (im && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } });
}
function closeLB() { $("#lb").classList.remove("show"); document.body.classList.remove("noscroll"); $("#lbs").innerHTML = ""; }
let lbT = 0; $("#lbs").addEventListener("scroll", () => { clearTimeout(lbT); lbT = setTimeout(lbUpdate, 60); }, { passive: true });
$("#lbx").onclick = closeLB;
document.addEventListener("keydown", e => {
  if (!$("#lb").classList.contains("show")) return;
  const box = $("#lbs");
  if (e.key === "Escape") closeLB();
  if (e.key === "ArrowRight") box.scrollBy({ left: box.clientWidth, behavior: "smooth" });
  if (e.key === "ArrowLeft") box.scrollBy({ left: -box.clientWidth, behavior: "smooth" });
});

/* ---------- 地图 ---------- */
const proj = (lat, lon) => [(lon - S.LON0) * S.C * S.K, (S.LAT0 - lat) * S.K];
const svg = $("#map");
let vb = { x: 0, y: 0, w: S.W, h: S.H }, mapDay = null;
const GEO = [
  ["Reykjavík", 64.147, -21.94, "town", 1], ["Akureyri", 65.68, -18.1, "town", 1], ["Höfn", 64.25, -15.2, "town", 1],
  ["Vík", 63.42, -19.0, "town", 1], ["Egilsstaðir", 65.26, -14.4, "town", 1], ["Ísafjörður", 66.07, -23.13, "town", 1],
  ["Vatnajökull", 64.42, -16.8, "ice", 1],
  ["Selfoss", 63.933, -21.0, "town", 1], ["Keflavík", 64.0, -22.56, "town", 1], ["Kirkjubæjarklaustur", 63.79, -18.05, "town", 2],
  ["Mýrdalsjökull", 63.65, -19.1, "ice", 2], ["Langjökull", 64.75, -20.2, "ice", 2], ["Hofsjökull", 64.8, -18.8, "ice", 2], ["Borgarnes", 64.54, -21.92, "town", 2],
  ["Snæfellsjökull", 64.81, -23.78, "ice", 2], ["Þorlákshöfn", 63.856, -21.383, "town", 3],
  ["Hella", 63.835, -20.4, "town", 3], ["Hvolsvöllur", 63.75, -20.23, "town", 3], ["Hveragerði", 64.0, -21.19, "town", 3],
  ["Grindavík", 63.84, -22.43, "town", 3], ["Eyjafjallajökull", 63.62, -19.62, "ice", 3], ["Skaftafell", 64.016, -16.966, "town", 3],
  ["Laugarvatn", 64.215, -20.73, "town", 3], ["Þingvallavatn", 64.18, -21.15, "ice", 3], ["Öræfajökull", 64.0, -16.65, "ice", 3]
];
function startOf(day) { const i = T.days.findIndex(x => x.date === day); return i > 0 ? T.days[i - 1].sleep : null; }
function mapPlaces(day) {
  if (!day) { const out = []; T.days.forEach(d => [...placesOfDay(d), d.sleep].forEach(k => { if (k && !out.includes(k)) out.push(k); })); return out; }
  const d = T.days.find(x => x.date === day); const out = [];
  [...placesOfDay(d), d.sleep].forEach(k => { if (k && !out.includes(k)) out.push(k); });
  const st = startOf(day);
  return st ? [st, ...out.filter(k => k !== st)] : out;
}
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
  const f = (box.width || 360) / Math.max(200, (box.width || 360) - 60);
  vb = { x: x0, y: y0 - h * (f - 1) / 2, w: w * f, h: h * f };
}
function drawMap() {
  const box = svg.getBoundingClientRect(); const px = vb.w / (box.width || 360);
  const r = 9 * px, fs = 12 * px, sw = 3 * px;
  const days = mapDay ? [mapDay] : T.days.map(d => d.date);
  let h = `<rect x="-50" y="-50" width="${S.W + 100}" height="${S.H + 100}" fill="#0a1524"/>`;
  h += `<path d="${S.d}" fill="#15233a" stroke="#34506e" stroke-width="${px}"/>`;
  days.forEach(dd => {
    const ci = T.days.findIndex(x => x.date === dd); const pts = (T.routes[dd] || []).map(([a, b]) => proj(a, b));
    if (pts.length > 1) h += `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="${DAY_COLORS[ci]}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>`;
  });
  const boxes = [{ x: vb.x + vb.w - 56 * px, y: vb.y, w: 56 * px, h: 150 * px }];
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
  const short = p => p.n.split(/[（(]/)[0].trim();
  const list = mapPlaces(mapDay);
  const stopLabels = mapDay || vb.w < 60;
  let markH = "", labelH = "", baseH = "";
  const pts = list.map((k, n) => { const p = P[k]; const [x, y] = proj(p.lat, p.lon); return { k, n, p, x, y }; });
  const mr = mapDay ? r : r * .6;
  pts.forEach(o => boxes.push({ x: o.x - mr, y: o.y - mr, w: mr * 2, h: mr * 2 }));
  pts.forEach(({ k, n, p, x, y }) => {
    const ci = mapDay ? T.days.findIndex(d => d.date === mapDay) : T.days.findIndex(d => placesOfDay(d).includes(k) || d.sleep === k);
    const col = DAY_COLORS[Math.max(0, ci)];
    const hasPh = !!byPlace[k];
    let m = `<g class="mk" data-place="${k}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="${r * 1.6}" fill="transparent"/>`;
    if (hasPh && !mapDay) m += `<circle cx="${x}" cy="${y}" r="${mr * 1.8}" fill="none" stroke="${col}" stroke-width="${px * 1.2}" opacity=".6"/>`;
    m += `<circle cx="${x}" cy="${y}" r="${mr}" fill="${p.k === "hotel" ? "#ffffff" : col}" stroke="#070e1a" stroke-width="${px * 1.5}"/>`;
    if (mapDay) m += `<text x="${x}" y="${y + fs * .36}" font-size="${fs}" text-anchor="middle" font-weight="700" fill="#070e1a">${mkLabel(mapDay, n)}</text>`;
    m += `</g>`;
    markH = m + markH;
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
  const kmU = 1 / 1.1119; const nice = [1, 2, 5, 10, 20, 50, 100, 200].find(k => k * kmU / px >= 50) || 200;
  const sx = vb.x + 12 * px, sy = vb.y + vb.h - 12 * px, sl = nice * kmU;
  h += `<path d="M${sx} ${sy - 4 * px}V${sy}H${sx + sl}V${sy - 4 * px}" fill="none" stroke="#8c9eb3" stroke-width="${px * 1.5}"/><text x="${sx + sl + 5 * px}" y="${sy}" font-size="${10 * px}" fill="#8c9eb3">${nice} km</text>`;
  svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  svg.innerHTML = h;
}
function renderChips() {
  const chips = [`<button class="chip ${mapDay ? "" : "on"}" data-day="">全部</button>`].concat(T.days.map((d, i) =>
    `<button class="chip ${mapDay === d.date ? "on" : ""}" data-day="${d.date}" style="${mapDay === d.date ? "" : `border-color:${DAY_COLORS[i]}`}">${dayNum(d.date)}日</button>`));
  $("#dayChips").innerHTML = chips.join("");
  const ml = $("#mapList");
  ml.style.display = mapDay ? "" : "none";
  if (!mapDay) { ml.innerHTML = ""; return; }
  const d = T.days.find(x => x.date === mapDay);
  ml.innerHTML = `<ol class="tl stops route">${mapPlaces(mapDay).map((k, n) => {
    const isStart = n === 0 && startOf(mapDay) === k;
    const note = isStart ? "出发" : d.aurora === k ? "极光" : d.sleep === k && !d.stops.includes(k) ? "住宿" : "";
    const ph = (byPlace[k] || [])[0];
    return `<li data-place="${k}"><span class="dot num">${mkLabel(mapDay, n)}</span><span class="w">${esc(P[k].n)}${note ? `<span class="n">${note}</span>` : ""}</span>${ph ? `<img class="rth" src="${thumb(ph.id)}" alt="" loading="lazy">` : "<span></span>"}</li>`;
  }).join("")}</ol>`;
}
function showMap(day) {
  mapDay = day || null; renderChips(); switchView("map");
  requestAnimationFrame(() => { fitTo(mapDay); drawMap(); });
}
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
window.addEventListener("resize", () => { if ($("#v-map").classList.contains("active")) drawMap(); });

/* ---------- 地点弹层 ---------- */
function openPlace(k) {
  const p = P[k]; if (!p) return;
  const ds = daysOfPlace(k).map(d => `${fmtDate(d.date)} ${d.title}`);
  const ph = byPlace[k] || [];
  $("#sheetCard").innerHTML = `<button class="x" id="sx" aria-label="关闭">×</button><h3>${esc(p.n)}</h3>
    ${ds.length ? `<p class="muted">${ds.map(esc).join("<br>")}</p>` : ""}
    ${ph.length ? `<div class="grid">${ph.map((x, i) => `<button class="th" data-lb="place:${k}:${i}"><img src="${thumb(x.id)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
    <div class="btnrow"><a class="btn alt" href="${gmaps(p.q)}">Google 地图</a><a class="btn alt" href="${amaps(p.q)}">苹果地图</a></div>`;
  $("#sheet").classList.add("show"); $("#sx").onclick = closeSheet;
}
function closeSheet() { $("#sheet").classList.remove("show"); }
$("#sheet").addEventListener("click", e => { if (e.target.id === "sheet") closeSheet(); });

/* ---------- 切换页面 & 事件代理 ---------- */
function switchView(v) {
  document.querySelectorAll(".view").forEach(s => s.classList.toggle("active", s.id === "v-" + v));
  document.querySelectorAll("#tabs button").forEach(b => { const on = b.dataset.v === v; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  window.scrollTo(0, 0);
  if (v === "map") requestAnimationFrame(() => { if (!svg.getAttribute("viewBox")) fitTo(mapDay); drawMap(); });
}
$("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.v === "map" && !svg.getAttribute("viewBox")) renderChips(); switchView(b.dataset.v); });
document.addEventListener("click", e => {
  const lb = e.target.closest("[data-lb]");
  if (lb) {
    const [kind, a, b] = lb.dataset.lb.split(":");
    if (kind === "day") openLB(photosOfDay(T.days[+a]), +b);
    if (kind === "grp") openLB(groups[+a].ph, +b);
    if (kind === "place") { closeSheet(); openLB(byPlace[a], +b); }
    return;
  }
  const cv = e.target.closest(".cover[data-ph]"); if (cv) { const i = PH.findIndex(x => x.id === cv.dataset.ph); openLB(PH, Math.max(0, i)); return; }
  const n = e.target.closest("[data-place]"); if (n && !n.classList.contains("mk")) { openPlace(n.dataset.place); return; }
  const g = e.target.closest("[data-goto-map]"); if (g) { showMap(g.dataset.gotoMap); return; }
  const c = e.target.closest(".chip"); if (c) { mapDay = c.dataset.day || null; renderChips(); fitTo(mapDay); drawMap(); }
});

/* ---------- 禁止整页缩放（地图自己的双指缩放不受影响） ---------- */
["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", e => { if (e.touches.length > 1 && !e.target.closest("#map")) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener("touchend", e => { const now = Date.now(); if (now - lastTouchEnd < 300 && !e.target.closest("#map")) e.preventDefault(); lastTouchEnd = now; }, { passive: false });

/* ---------- 启动 ---------- */
renderHome(); renderPlan(); renderAlbum(); renderChips();
if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r.update()).catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {}
})();
