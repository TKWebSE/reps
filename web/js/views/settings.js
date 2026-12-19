import { $, store } from "../util.js";
import { steps } from "../config.js";
import { S, hooks } from "../state.js";
import { sb, jaErr } from "../db.js";
import { pon, showToast } from "../ui.js";
import { notifyOn, askPermission, syncTimers } from "../notify.js";
// Settings
$("stepSq").value = steps()[0]; $("stepDb").value = steps()[1]; $("sound").checked = store.get("sound", true);
$("stepSq").addEventListener("change", e => { store.set("stepSq", Math.max(1, Math.min(500, +e.target.value || 50))); hooks.renderAll(); });
$("stepDb").addEventListener("change", e => { store.set("stepDb", Math.max(1, Math.min(500, +e.target.value || 5))); hooks.renderAll(); });
$("sound").addEventListener("change", e => { store.set("sound", e.target.checked); if (e.target.checked) pon(true); });
$("notify").checked = notifyOn();
$("notify").addEventListener("change", async e => {
  store.set("notify", e.target.checked);
  if (e.target.checked && !(await askPermission())) showToast("通知が許可されていません。端末の設定でChromeとREPSの通知をオンにしてください", null);
  syncTimers();
});
$("reload").addEventListener("click", () => hooks.connect());
$("setPass").addEventListener("click", async () => {
  const pw = $("newPass").value; if (pw.length < 8) { showToast("パスワードは8文字以上にしてください", null); return; }
  const { error } = await sb.auth.updateUser({ password: pw });
  $("newPass").value = ""; showToast(error ? jaErr(error) : "パスワードを設定しました", null);
});
$("logout").addEventListener("click", async () => { await sb.auth.signOut(); S.rows = []; hooks.connect(); });
