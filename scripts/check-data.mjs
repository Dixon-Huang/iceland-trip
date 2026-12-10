// 检查 data.js 格式：提交后自动运行，出错时 GitHub 会发邮件给提交的人
import fs from "fs";
import vm from "vm";

const root = new URL("../", import.meta.url);
const errs = [];
let T;
try {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(new URL("data.js", root), "utf8"), ctx);
  T = ctx.window.TRIP;
} catch (e) {
  console.error("data.js 语法错误（常见原因：少了逗号、引号或括号）：\n" + e.message);
  process.exit(1);
}
const P = (T && T.places) || {};
if (!T || !Array.isArray(T.days)) errs.push("找不到 TRIP.days");
else {
  T.days.forEach((d, i) => {
    const where = `第 ${i + 1} 天（${d.date || "无日期"}）`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || "")) errs.push(`${where}：date 要写成 2026-12-02 这种格式`);
    if (!Array.isArray(d.stops)) errs.push(`${where}：缺少 stops`);
    (d.stops || []).forEach(k => { if (!P[k]) errs.push(`${where}：stops 里的地点 "${k}" 在 places 里不存在`); });
    if (d.sleep && !P[d.sleep]) errs.push(`${where}：sleep 用的地点 "${d.sleep}" 在 places 里不存在`);
    if (d.aurora && !P[d.aurora]) errs.push(`${where}：aurora 用的地点 "${d.aurora}" 在 places 里不存在`);
  });
  Object.entries(P).forEach(([k, p]) => {
    if (!p.n || !p.q || typeof p.lat !== "number" || typeof p.lon !== "number") errs.push(`地点 ${k}：需要 n、q、lat、lon 四项`);
  });
  const ids = new Set();
  (T.photos || []).forEach((ph, i) => {
    const [id, p] = ph || [];
    const where = `照片第 ${i + 1} 张（${id}）`;
    if (ids.has(id)) errs.push(`${where}：名字重复`); ids.add(id);
    if (!P[p]) errs.push(`${where}：地点 "${p}" 在 places 里不存在`);
    if (!fs.existsSync(new URL(`p/${id}.jpg`, root))) errs.push(`${where}：找不到 p/${id}.jpg`);
    if (!fs.existsSync(new URL(`p/t/${id}.jpg`, root))) errs.push(`${where}：找不到 p/t/${id}.jpg`);
  });
  if (T.cover && !ids.has(T.cover)) errs.push(`封面 cover "${T.cover}" 不在 photos 里`);
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log("data.js 检查通过：" + T.days.length + " 天，" + Object.keys(P).length + " 个地点，" + (T.photos || []).length + " 张照片");
