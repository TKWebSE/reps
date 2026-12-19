import { $, dk, addDays, logicalNow } from "../util.js";
import { S } from "../state.js";
import { rowDay } from "../config.js";
let lag = true;
// Analysis: walk minutes of a day against that night's sleep (or the night before). Sleep belongs to the day it started.
function pairs() {
  const out = [];
  for (let j = 1; j <= 90; j++) {
    const d = addDays(logicalNow(), -j), night = lag ? d : addDays(d, -1);
    const sleep = S.rows.filter(r => r.kind === "睡眠" && rowDay(r) === dk(night)).reduce((a, r) => a + r.value, 0);
    if (sleep <= 0) continue;
    out.push({ x: S.rows.filter(r => r.kind === "散歩" && rowDay(r) === dk(d)).reduce((a, r) => a + r.value, 0), y: sleep });
  }
  return out;
}
function corr(p) { const n = p.length, mx = p.reduce((a, b) => a + b.x, 0) / n, my = p.reduce((a, b) => a + b.y, 0) / n; let sxy = 0, sxx = 0, syy = 0; p.forEach(({ x, y }) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }); return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null; }
export function renderAnalysis() {
  $("lag").innerHTML = '<button data-l="1" aria-pressed="' + lag + '">散歩の夜の睡眠と比べる</button><button data-l="0" aria-pressed="' + !lag + '">前の夜の睡眠と比べる</button>';
  const p = pairs(), r = p.length >= 5 ? corr(p) : null, walked = p.filter(v => v.x >= 20), rest = p.filter(v => v.x < 20), avg = a => a.length ? a.reduce((s, v) => s + v.y, 0) / a.length : null;
  const aw = avg(walked), ar = avg(rest);
  let f;
  if (p.length < 5) f = "あと" + (5 - p.length) + "日分、睡眠の記録がたまると関係が見えてきます";
  else if (r == null) f = "散歩の時間に変化がないので、まだ比べられません";
  else { const s = Math.abs(r), w = s < 0.2 ? "ほとんど関係なし" : s < 0.4 ? "弱い関係" : s < 0.7 ? "中くらいの関係" : "強い関係"; f = s < 0.2 ? "散歩と睡眠時間には、今のところ" + w : (r > 0 ? "散歩した日ほど、よく眠れています(" : "散歩した日ほど、睡眠が短めです(") + w + ")"; }
  $("finding").textContent = f;
  $("stats").innerHTML = [["相関係数", r == null ? "–" : r.toFixed(2)], ["比べた日数", p.length + "日"], ["20分以上歩いた日の睡眠", aw == null ? "–" : (aw / 60).toFixed(1) + "時間"], ["あまり歩かなかった日の睡眠", ar == null ? "–" : (ar / 60).toFixed(1) + "時間"]]
    .map(([t, v]) => '<div><span class="muted">' + t + '</span><b>' + v + '</b></div>').join("");
  drawScatter(p);
}
function drawScatter(p) {
  const svg = $("scatter"), W = svg.clientWidth || 600, H = svg.clientHeight || 340, L = 54, B = 36, T = 12, R = 12;
  const mx = Math.max(30, ...p.map(v => v.x)), my = Math.max(480, ...p.map(v => v.y)), X = v => L + v / mx * (W - L - R), Y = v => H - B - v / my * (H - B - T);
  const gx = [0, mx / 2, mx].map(v => '<text x="' + X(v) + '" y="' + (H - 10) + '" text-anchor="middle" fill="currentColor" font-size="12" opacity=".75">' + Math.round(v) + '分</text>').join("");
  const gy = [0, my / 2, my].map(v => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="var(--line)"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" fill="currentColor" font-size="12" opacity=".75">' + (v / 60).toFixed(0) + '時間</text>').join("");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.innerHTML = gy + gx + (p.length ? p.map(v => '<circle cx="' + X(v.x) + '" cy="' + Y(v.y) + '" r="7" fill="var(--mint)" fill-opacity=".85"/>').join("")
    : '<text x="' + ((L + W - R) / 2) + '" y="' + ((Y(my) + Y(my / 2)) / 2 + 5) + '" text-anchor="middle" fill="currentColor" opacity=".7" font-size="15">睡眠を記録すると点が増えます</text>');
}
const scatterRO = new ResizeObserver(() => renderAnalysis()); scatterRO.observe($("scatter"));
$("lag").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { lag = b.dataset.l === "1"; renderAnalysis(); } });
