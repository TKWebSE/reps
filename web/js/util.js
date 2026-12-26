// Small helpers shared by every screen.
export const $ = id => document.getElementById(id);
export const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pad = n => String(n).padStart(2, "0");
export const dk = d => { const x = new Date(d); return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate()); };
// A day runs from 4:00 to 4:00, so a 2 a.m. tap still counts for the day before.
export const DAY_START_HOUR = 4;
// Calendar date of a "day" (dk works on plain dates; dayOf and logicalNow apply the 4:00 boundary to real times).
export const logicalNow = () => new Date(Date.now() - DAY_START_HOUR * 36e5);
export const dayOf = t => dk(new Date(t) - DAY_START_HOUR * 36e5);
// "YYYY-MM-DDTHH:MM" in local time, for <input type="datetime-local">, and back.
export const toLocalInput = t => { const x = new Date(t); return dk(x) + "T" + pad(x.getHours()) + ":" + pad(x.getMinutes()); };
export const fromLocalInput = v => v ? new Date(v) : null;
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const fmtV = (unit, v) => unit !== "分" ? Math.round(v).toLocaleString("ja-JP") + unit : v < 60 ? Math.round(v) + "分" : Math.floor(v / 60) + "時間" + (Math.round(v % 60) ? Math.round(v % 60) + "分" : "");
export const store = { get(k, f) { try { const v = localStorage.getItem("actlog." + k); return v == null ? f : JSON.parse(v); } catch { return f; } }, set(k, v) { try { localStorage.setItem("actlog." + k, JSON.stringify(v)); } catch {} } };
