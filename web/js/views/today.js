// Today: the activity buttons, walk and sleep timers, and today's list.
import { $, esc, pad, dk, fmtV, store, dayOf } from "../util.js";
import { KINDS, steps, rowDay } from "../config.js";
import { S, hooks } from "../state.js";
import { insertEvent, deleteEvent } from "../db.js";
import { pon, bump, showToast, lastId, clearLastId } from "../ui.js";
import { dayListHTML, openEditor } from "./edit.js";
import { askPermission, showTimer, clearTimer } from "../notify.js";
const todayRows = () => { const k = dayOf(Date.now()); return S.rows.filter(r => rowDay(r) === k); };
const total = (list, kind) => list.filter(r => r.kind === kind).reduce((a, r) => a + r.value, 0);

export function renderToday() {
  const tr = todayRows(), st = steps();
  $("cards").innerHTML = KINDS.map((K, i) => {
    const run = K.timer && S.timers[K.timer];
    const label = K.timer ? (run ? (K.timer === "walk" ? "終了" : "起きた") : (K.timer === "walk" ? "開始" : "寝る")) : "+" + (K.fixedStep ?? st[i]) + K.unit;
    const sub = run ? (K.timer === "walk" ? "散歩中 " : "睡眠中 ") + '<span data-run="' + K.timer + '"></span>' : "";
    return '<div class="card' + (run ? " run" : "") + '" id="c' + i + '"><div class="nm"><svg viewBox="0 0 20 20" aria-hidden="true">' + K.icon + '</svg>' + K.k + '</div>' +
      '<div class="val" id="v' + i + '">' + fmtV(K.unit, total(tr, K.k)) + '</div><div class="sub">' + sub + '</div>' +
      '<button class="go" data-i="' + i + '"' + (S.ready ? "" : " disabled") + '>' + label + '</button></div>';
  }).join("");
  $("feedList").innerHTML = dayListHTML(tr, "まだ記録がありません。上のボタンを押すと、ここに並びます。");
  fitValues();
  tick();
}
// Long totals such as "2時間31分" shrink to fit the card instead of being cut off.
function fitValues() {
  document.querySelectorAll(".card .val").forEach(el => {
    el.style.fontSize = "";
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth + 1 && size > 18) { size -= 2; el.style.fontSize = size + "px"; }
  });
}
new ResizeObserver(fitValues).observe($("cards"));
// The web font arrives after the first draw and is wider than the fallback, so fit again once it has loaded.
if (document.fonts) { document.fonts.ready.then(fitValues); document.fonts.addEventListener?.("loadingdone", fitValues); }
function tick() {
  document.querySelectorAll("[data-run]").forEach(el => { const s = Math.max(0, Math.floor((Date.now() - S.timers[el.dataset.run]) / 1000)); el.textContent = Math.floor(s / 3600) + ":" + pad(Math.floor(s / 60) % 60) + ":" + pad(s % 60); });
}
setInterval(tick, 1000);

export async function record(i, value, note, at, ev) {
  const K = KINDS[i], temp = { id: "t" + Date.now(), at: new Date(at), kind: K.k, value, note };
  S.rows.push(temp); pon(true); renderToday(); bump(i, ev);
  try { temp.id = await insertEvent(K.k, value, K.unit, note, at); showToast(K.k + " " + (value > 0 ? "+" : "") + fmtV(K.unit, value) + " を記録しました", temp.id); }
  catch (e) { S.rows = S.rows.filter(r => r !== temp); renderToday(); showToast("記録できませんでした。もう一度押してください", null); }
  hooks.renderHistory(); hooks.renderAnalysis();
}
$("undoBtn").addEventListener("click", async () => {
  const id = lastId; if (!id) return; clearLastId(); $("toast").classList.remove("show");
  try { await deleteEvent(id); S.rows = S.rows.filter(r => r.id !== id); pon(false); hooks.renderAll(); }
  catch { showToast("取り消せませんでした", null); }
});

$("cards").addEventListener("click", ev => {
  const b = ev.target.closest(".go"); if (!b || b.disabled) return;
  const i = +b.dataset.i, K = KINDS[i];
  if (!K.timer) return record(i, K.fixedStep ?? steps()[i], "", Date.now(), ev);
  if (!S.timers[K.timer]) { S.timers[K.timer] = Date.now(); store.set("timers", S.timers); pon(false); renderToday(); askPermission().then(ok => ok && showTimer(K.timer)); return; }
  const start = S.timers[K.timer], m = Math.min(K.timer === "walk" ? 300 : 960, Math.round((Date.now() - start) / 60000));
  delete S.timers[K.timer]; store.set("timers", S.timers); clearTimer(K.timer);
  if (m < 1) { renderToday(); showToast("1分未満だったので記録しませんでした", null); return; }
  const s = new Date(start);
  record(i, m, "開始 " + dk(s) + " " + pad(s.getHours()) + ":" + pad(s.getMinutes()), Date.now(), ev);
});

$("addToday").addEventListener("click", () => openEditor(null, dayOf(Date.now())));
