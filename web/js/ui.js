// Status line, banner, toast and the tap sound.
import { $, store } from "./util.js";
import { S, hooks } from "./state.js";
export let lastId = null;
let toastT = 0;
export const clearLastId = () => { lastId = null; };
export function banner(text) { const b = $("banner"); b.textContent = text || ""; if (text && !S.ready) { const k = document.createElement("b"); k.textContent = "ここをタップして、もう一度つなぐ"; k.style.cssText = "display:block;margin-top:8px;color:var(--mint)"; b.append(k); } b.classList.toggle("show", !!text); }
export function conn(ok, text) { const c = $("conn"); c.className = ok ? "ok" : "bad"; c.textContent = text; }
// Sound: a soft "pon", made in the browser on each tap.
let ac = null;
// A soft, low "pon": a sine that drops in pitch like a water drop, a quiet wooden overtone,
// rounded off by a low-pass filter and a short, faint echo. hi = recorded, low = start/undo.
export function playPon(ctx, hi, t = ctx.currentTime) {
  const f = hi ? 523 : 392, out = ctx.createGain(), lp = ctx.createBiquadFilter(), echo = ctx.createDelay(), fb = ctx.createGain(), wet = ctx.createGain();
  lp.type = "lowpass"; lp.frequency.value = 1600; lp.Q.value = 0.3;
  echo.delayTime.value = 0.13; fb.gain.value = 0.25; wet.gain.value = 0.22;
  out.gain.value = 0.9;
  lp.connect(out); lp.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(out); out.connect(ctx.destination);
  const tone = (type, freq, end, peak, len) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + 0.07);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(lp); o.start(t); o.stop(t + len + 0.05);
  };
  tone("sine", f * 1.35, f, 0.32, 0.42);          // body: quick downward glide = "pon"
  tone("triangle", f * 2.7, f * 2, 0.045, 0.12);  // tiny wooden tick on top
}
export function pon(hi) {
  if (!store.get("sound", true)) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); playPon(ac, hi); } catch {}
}
export function bump(i, ev) {
  const v = $("v" + i); if (v) { v.classList.add("pop"); setTimeout(() => v.classList.remove("pop"), 220); }
  const c = $("c" + i); if (c && ev) { const b = c.getBoundingClientRect(), s = document.createElement("span"); s.className = "ring"; s.style.setProperty("--x", (ev.clientX - b.left) + "px"); s.style.setProperty("--y", (ev.clientY - b.top) + "px"); c.appendChild(s); setTimeout(() => s.remove(), 650); }
}
export function showToast(text, id) {
  lastId = id; $("toastText").textContent = text; $("undoBtn").hidden = !id; $("toast").classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.remove("show"), 6000);
}
$("banner").addEventListener("click", () => { if (!S.ready) hooks.connect(); });
