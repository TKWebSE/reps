// Fixing records afterwards: a list of one day's records with a "直す" button each, and the editor dialog.
import { $, esc, pad, dk, fmtV, toLocalInput, fromLocalInput } from "../util.js";
import { KINDS, startOf } from "../config.js";
import { S, hooks } from "../state.js";
import { insertEvent, updateEvent, deleteEvent } from "../db.js";
import { showToast } from "../ui.js";

const unitOf = kind => (KINDS.find(K => K.k === kind) || { unit: "回" }).unit;
const isTimer = kind => !!(KINDS.find(K => K.k === kind) || {}).timer;

// <li> rows for one day's records, newest first.
export function dayListHTML(rows, empty) {
  const list = rows.slice().sort((a, b) => b.at - a.at);
  return list.length ? list.map(r => '<li><span>' + pad(r.at.getHours()) + ":" + pad(r.at.getMinutes()) + '</span><span>' + esc(r.kind) + '</span><b>' + esc(fmtV(unitOf(r.kind), r.value)) + '</b>' +
    (typeof r.id === "number" ? '<button class="ghost sm" data-edit="' + r.id + '" type="button">直す</button>' : "") + '</li>').join("")
    : '<li class="muted">' + empty + '</li>';
}

let editing = null; // the row being fixed, or null when adding

function layout() {
  const kind = $("edKind").value, timer = isTimer(kind);
  $("edStartRow").hidden = !timer; $("edCountRow").hidden = timer;
  $("edAtLabel").textContent = timer ? "終了" : "時刻";
  $("edCountLabel").textContent = unitOf(kind) === "周" ? "周回数" : "回数";
  $("edStart").required = timer; $("edCount").required = !timer;
  const s = fromLocalInput($("edStart").value), e = fromLocalInput($("edAt").value);
  $("edHint").textContent = timer && s && e ? (e > s ? "時間: " + fmtV("分", Math.round((e - s) / 60000)) : "終了は開始より後にしてください") : "";
}

// Open the editor for a row, or for a new record on day `dayKey` ("YYYY-MM-DD").
export function openEditor(row, dayKey) {
  editing = row || null;
  $("edTitle").textContent = row ? "記録を直す" : "記録を追加";
  $("edKind").innerHTML = KINDS.map(K => '<option>' + K.k + '</option>').join("");
  $("edKind").value = row ? row.kind : KINDS[0].k;
  $("edDelete").hidden = !row;
  if (row) {
    $("edAt").value = toLocalInput(row.at);
    $("edCount").value = Math.round(row.value);
    $("edStart").value = toLocalInput(isTimer(row.kind) ? startOf(row) : new Date(row.at - 30 * 60000));
  } else {
    const noon = new Date(dayKey + "T12:00");
    $("edAt").value = toLocalInput(noon); $("edCount").value = 50; $("edStart").value = toLocalInput(new Date(noon - 30 * 60000));
  }
  layout();
  $("editor").showModal();
}

$("edKind").addEventListener("change", () => {
  if (editing) return layout();
  const k = $("edKind").value, base = (isTimer(k) && $("edStart").value ? $("edStart").value : $("edAt").value).slice(0, 10);
  // Sensible defaults when adding: sleep from 23:00 that night, a walk in the evening.
  if (k === "睡眠") { const start = new Date(base + "T23:00"); $("edStart").value = toLocalInput(start); $("edAt").value = toLocalInput(new Date(+start + 8 * 36e5)); } // the night of that day
  else if (k === "散歩") { const end = new Date(base + "T18:30"); $("edAt").value = toLocalInput(end); $("edStart").value = toLocalInput(new Date(end - 30 * 60000)); }
  else $("edCount").value = k === "ランニング" ? 1 : k === "ダンベル" ? 5 : 50;
  layout();
});
["edStart", "edAt"].forEach(id => $(id).addEventListener("input", layout));
$("edCancel").addEventListener("click", () => $("editor").close());

$("edForm").addEventListener("submit", async ev => {
  ev.preventDefault();
  const kind = $("edKind").value, timer = isTimer(kind), at = fromLocalInput($("edAt").value), start = fromLocalInput($("edStart").value);
  let value, note = editing && !timer ? editing.note : "";
  if (timer) {
    value = start && at ? Math.round((at - start) / 60000) : 0;
    if (value < 1 || value > 960) { showToast(value < 1 ? "終了は開始より後にしてください" : "16時間までにしてください", null); return; }
    note = "開始 " + dk(start) + " " + pad(start.getHours()) + ":" + pad(start.getMinutes()) + (editing ? "(あとから修正)" : "(あとから追加)");
  } else {
    value = Math.round(+$("edCount").value);
    if (!(value >= 1)) { showToast(unitOf(kind) === "周" ? "周回数を入れてください" : "回数を入れてください", null); return; }
  }
  $("edSave").disabled = true;
  try {
    if (editing) {
      await updateEvent(editing.id, { at, kind, value, unit: unitOf(kind), note: note || null });
      Object.assign(editing, { at, kind, value, note });
    } else {
      const id = await insertEvent(kind, value, unitOf(kind), note, at);
      S.rows.push({ id, at, kind, value, note });
    }
    $("editor").close(); showToast(kind + " " + fmtV(unitOf(kind), value) + " を保存しました", null); hooks.renderAll();
  } catch { showToast("保存できませんでした。もう一度試してください", null); }
  $("edSave").disabled = false;
});

$("edDelete").addEventListener("click", async () => {
  if (!editing) return;
  const row = editing;
  try { await deleteEvent(row.id); S.rows = S.rows.filter(r => r !== row); $("editor").close(); showToast(row.kind + " の記録を削除しました", null); hooks.renderAll(); }
  catch { showToast("削除できませんでした", null); }
});

// Any "直す" button on the page opens the editor for that record.
document.addEventListener("click", e => {
  const b = e.target.closest("[data-edit]"); if (!b) return;
  const row = S.rows.find(r => r.id === +b.dataset.edit); if (row) openEditor(row);
});
