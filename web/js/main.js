// Starts REPS: tabs (by #hash and by swiping), sign-in state, and loading records.
import { $, logicalNow } from "./util.js";
import { S, hooks } from "./state.js";
import { sb, loadRows } from "./db.js";
import { banner, conn } from "./ui.js";
import { syncTimers } from "./notify.js";
import { renderToday } from "./views/today.js";
import { renderHistory } from "./views/history.js";
import { renderAnalysis } from "./views/analysis.js";
import "./views/settings.js";
import "./views/login.js";

Object.assign(hooks, { renderAll, renderHistory, renderAnalysis, connect });

export function renderAll() { renderToday(); renderHistory(); renderAnalysis(); }
function route() {
  const id = ["today", "history", "analysis", "settings"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "today";
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + id));
  document.querySelectorAll("nav a").forEach(a => { if (a.getAttribute("href") === "#" + id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  if (id === "analysis") renderAnalysis();
  scrollTo(0, 0);
}
addEventListener("hashchange", route);
// Swipe sideways to move to the next or previous tab (not on controls or the tab bar).
const TABS = ["today", "history", "analysis", "settings"];
let sx = 0, sy = 0, st = 0, skip = false;
addEventListener("touchstart", e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); skip = e.touches.length > 1 || !!e.target.closest("nav,input,select,.scroll,#toast,#editor") || $("editor").open; }, { passive: true });
addEventListener("touchend", e => {
  if (skip) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 800) return;
  const cur = Math.max(0, TABS.indexOf(location.hash.slice(1))), next = cur + (dx < 0 ? 1 : -1);
  if (next >= 0 && next < TABS.length) location.hash = TABS[next];
}, { passive: true });
$("date").textContent = logicalNow().toLocaleDateString("ja-JP", { month: "long", day: "numeric", weekday: "short" });
route(); renderAll();

async function connect() {
  const { data: { session } } = await sb.auth.getSession();
  $("login").hidden = !!session;
  if (!session) { S.ready = false; conn(false, "ログインしていません"); banner(""); renderAll(); return; }
  $("who").textContent = "ログイン中: " + (session.user.email || "");
  conn(false, "読み込んでいます…");
  try {
    S.rows = await loadRows();
    S.ready = true; conn(true, "Supabaseにつながっています"); banner("");
  } catch (e) {
    const code = String(e?.code || e?.name || ""), msg = String(e?.message || e || "").slice(0, 160);
    conn(false, "つながっていません");
    const why = /denied|consent|permission|forbidden/i.test(code + msg) ? "読み書きの許可がありません。ログインし直してください。" : "記録を読み込めませんでした。";
    banner(why + "(" + (code ? code + ": " : "") + msg + ")");
  }
  renderAll();
}
sb.auth.onAuthStateChange((ev, s2) => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") { if (location.hash.includes("access_token")) history.replaceState(null, "", location.pathname + "#today"); connect(); } });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(syncTimers).catch(() => {});
connect();
