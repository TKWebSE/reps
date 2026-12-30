import { $, dk, fmtV, addDays, logicalNow } from "../util.js";
import { S } from "../state.js";
import { rowDay } from "../config.js";
let lag = true;
let days = 90;
let pointPositions = [];
let selectedDay = null;

function dailyRows() {
  const totals = new Map();
  for (const row of S.rows) {
    if (row.kind !== "散歩" && row.kind !== "睡眠") continue;
    const key = row.kind + rowDay(row);
    totals.set(key, (totals.get(key) ?? 0) + Number(row.value));
  }
  const today = logicalNow();
  return Array.from({ length: days }, (_, i) => {
    const date = addDays(today, -i - 1);
    return {
      day: dk(date),
      x: totals.get("散歩" + dk(date)),
      y: totals.get("睡眠" + dk(lag ? date : addDays(date, -1)))
    };
  });
}

function renderTrends(rows) {
  const night = lag ? "その夜" : "前日夜";
  $("trendRange").textContent = "昨日までの推移 " + rows.at(-1).day.slice(5).replace("-", "/") + "〜" + rows[0].day.slice(5).replace("-", "/");
  $("night").textContent = night + "の睡眠";
  const minutes = n => fmtV("分", Math.round(n));
  const max = {};
  function summary(key, label) {
    const values = rows.map(row => row[key]).filter(v => v != null);
    const sum = values.reduce((a, b) => a + b, 0);
    const count = values.length;
    max[key] = Math.max(1, ...values);
    return `<tr><th scope="row">${label}</th><td>${count ? minutes(sum) : "—"}</td>
      <td>${count ? minutes(sum / count) : "—"}</td><td>${count}日</td></tr>`;
  }
  $("totals").innerHTML = '<tr><th>種目</th><th>合計</th><th>平均</th><th>記録日数</th></tr>'
    + summary("x", "散歩") + summary("y", night + "の睡眠");
  function cell(value, peak) {
    if (value == null) return '<td class="muted" aria-label="未記録">—</td>';
    return `<td>${minutes(value)}<i style="width:${100 * value / peak}%"></i></td>`;
  }
  $("daily").innerHTML = rows.map(({ day, x, y }) =>
    `<tr><th scope="row">${day.slice(5).replace("-", "/")}</th>${cell(x, max.x)}${cell(y, max.y)}</tr>`
  ).join("");
}

// Keep missing walks distinct in daily totals. Only comparisons assume zero.
function comparisonPairs(rows) {
  return rows.filter(row => row.y != null).map(({ day, x, y }) => ({ day, walkMissing: x == null, x: x ?? 0, y }));
}

function corr(p) { const n = p.length, mx = p.reduce((a, b) => a + b.x, 0) / n, my = p.reduce((a, b) => a + b.y, 0) / n; let sxy = 0, sxx = 0, syy = 0; p.forEach(({ x, y }) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }); return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; }
export function renderAnalysis() {
  for (const b of $("days").children) b.setAttribute("aria-pressed", Number(b.value) === days);
  for (const b of $("lag").children) b.setAttribute("aria-pressed", (b.value === "same") === lag);
  const rows = dailyRows();
  renderTrends(rows);
  const p = comparisonPairs(rows), r = p.length >= 5 ? corr(p) : null, walked = p.filter(v => v.x >= 20), rest = p.filter(v => v.x < 20), avg = a => a.length ? a.reduce((s, v) => s + v.y, 0) / a.length : null;
  const aw = avg(walked), ar = avg(rest);
  let f;
  if (p.length < 5) f = "あと" + (5 - p.length) + "日分、睡眠の記録が必要です";
  else if (r == null) f = "散歩か睡眠の時間に変化がないので、まだ比べられません";
  else { const s = Math.abs(r), w = s < 0.2 ? "ほとんど関係なし" : s < 0.4 ? "弱い関係" : s < 0.7 ? "中くらいの関係" : "強い関係"; f = s < 0.2 ? "散歩と睡眠時間には、今のところ" + w : (r > 0 ? "散歩が長い日ほど、睡眠時間も長めです(" : "散歩が長い日ほど、睡眠が短めです(") + w + ")"; }
  $("finding").textContent = f;
  $("stats").innerHTML = [["相関係数", r == null ? "–" : r.toFixed(2)], ["比べた日数", p.length + "日"], ["20分以上歩いた日の睡眠", aw == null ? "–" : (aw / 60).toFixed(1) + "時間"], ["散歩20分未満の日の睡眠", ar == null ? "–" : (ar / 60).toFixed(1) + "時間"]]
    .map(([t, v]) => '<div><span class="muted">' + t + '</span><b>' + v + '</b></div>').join("");
  drawScatter(p);
}
function drawScatter(p) {
  const svg = $("scatter"), W = svg.clientWidth || 600, H = svg.clientHeight || 340, L = 54, B = 36, T = 12, R = 24;
  const mx = Math.max(30, ...p.map(v => v.x)), my = Math.max(480, ...p.map(v => v.y)), X = v => L + v / mx * (W - L - R), Y = v => H - B - v / my * (H - B - T);
  const gx = [0, mx / 2, mx].map(v => '<text x="' + X(v) + '" y="' + (H - 10) + '" text-anchor="middle" fill="currentColor" font-size="12" opacity=".75">' + Math.round(v) + '分</text>').join("");
  const gy = [0, my / 2, my].map(v => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" fill="currentColor" font-size="12" opacity=".75">' + (v / 60).toFixed(0) + '時間</text>').join("");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  pointPositions = p.map((v, i) => ({ ...v, cx: X(v.x), cy: Y(v.y), i }));
  svg.innerHTML = gy + gx + (p.length ? pointPositions.map(v => '<circle cx="' + v.cx + '" cy="' + v.cy + '" r="7" fill="var(--mint)" fill-opacity=".85" data-point="' + v.i + '"/>').join("")
    : '<text x="' + ((L + W - R) / 2) + '" y="' + ((Y(my) + Y(my / 2)) / 2 + 5) + '" text-anchor="middle" fill="currentColor" opacity=".7" font-size="15">比較できる記録がありません</text>');
  showPoint(pointPositions.find(v => v.day === selectedDay));
}
// Nearest-neighbor selection uses display-space distances rather than mixed units
// (minutes vs. hours). Limit the hit radius to avoid selecting a distant day.
function nearestPoint(x, y, radius = 28) {
  let nearest, distance = radius * radius;
  for (const p of pointPositions) {
    const d = (p.cx - x) ** 2 + (p.cy - y) ** 2;
    if (d < distance) { nearest = p; distance = d; }
  }
  return nearest;
}
function showPoint(point) {
  selectedDay = point?.day ?? null;
  const circles = $("scatter").querySelectorAll("circle[data-point]");
  for (const circle of circles) {
    const selected = point && Number(circle.dataset.point) === point.i;
    circle.classList.toggle("selected-point", !!selected);
    circle.setAttribute("r", selected ? 9 : 7);
  }
  const text = $("scatterDetail");
  if (!point) {
    text.textContent = "点の近くをタップ・クリックすると、その日の値が表示されます。";
    return;
  }
  const walk = point.walkMissing ? "未記録（比較上0分）" : fmtV("分", point.x);
  const overlapping = pointPositions.filter(v => v.cx === point.cx && v.cy === point.cy).length;
  const info = point.day.replaceAll("-", "/") + "｜散歩 " + walk + "｜睡眠 " + fmtV("分", point.y) +
    (overlapping > 1 ? "｜同じ位置に" + overlapping + "日（再タップまたは矢印キーで切替）" : "");
  // Prevent repetitive announcements while the pointer stays by the same point.
  if (text.textContent !== info) text.textContent = info;
}
const scatter = $("scatter");
function pointAtEvent(e) {
  const rect = scatter.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const view = scatter.viewBox.baseVal;
  const x = (e.clientX - rect.left) * view.width / rect.width;
  const y = (e.clientY - rect.top) * view.height / rect.height;
  return nearestPoint(x, y);
}
scatter.addEventListener("click", e => {
  const point = pointAtEvent(e);
  if (!point) return showPoint();
  const tied = pointPositions.filter(v => v.cx === point.cx && v.cy === point.cy);
  const current = tied.findIndex(v => v.day === selectedDay);
  showPoint(tied[(current + 1) % tied.length]);
});
scatter.addEventListener("pointermove", e => {
  if (e.pointerType === "mouse") {
    const point = pointAtEvent(e);
    const current = pointPositions.find(v => v.day === selectedDay);
    const samePosition = point && current && point.cx === current.cx && point.cy === current.cy;
    if (!samePosition && (point?.day ?? null) !== selectedDay) showPoint(point);
  }
}, { passive: true });
scatter.addEventListener("keydown", e => {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key) || !pointPositions.length) return;
  e.preventDefault();
  const i = pointPositions.findIndex(v => v.day === selectedDay);
  let next = e.key === "Home" ? 0 : e.key === "End" ? pointPositions.length - 1 :
    i === -1 ? 0 : i + (e.key === "ArrowRight" ? 1 : -1);
  next = Math.min(pointPositions.length - 1, Math.max(0, next));
  showPoint(pointPositions[next]);
});
const scatterRO = new ResizeObserver(() => drawScatter(comparisonPairs(dailyRows())));
scatterRO.observe($("scatter"));
for (const id of ["days", "lag"]) {
  $(id).addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;
    if (id === "days") days = Number(button.value);
    else lag = button.value === "same";
    $("daily").closest(".scroll").scrollTop = 0;
    renderAnalysis();
  });
}
