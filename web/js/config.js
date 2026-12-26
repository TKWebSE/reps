// What can be recorded, and how much one tap adds.
import { store, dayOf } from "./util.js";
export const KINDS = [
  { k: "スクワット", unit: "回", icon: '<path d="M10.4 2.6C11 6 15.6 8 15.6 12.2C15.6 15.2 13.1 17.4 10 17.4C6.9 17.4 4.4 15.2 4.4 12.2C4.4 10.2 5.4 8.6 6.6 7.4C6.9 8.6 7.5 9.3 8.3 9.6C8.1 6.8 8.9 4.4 10.4 2.6Z"/>' },
  { k: "ダンベル", unit: "回", icon: '<path d="M4.6 5.6L7 5.6L7 14.4L4.6 14.4ZM13 5.6L15.4 5.6L15.4 14.4L13 14.4ZM7 10L13 10M2.4 8L2.4 12M17.6 8L17.6 12"/>' },
  { k: "散歩", unit: "分", timer: "walk", icon: '<path d="M12.4 3.6A1.2 1.2 0 1 1 10 3.6A1.2 1.2 0 1 1 12.4 3.6ZM5.6 10.4L7 7.6L10.2 6.8L12.2 9.6L14.6 10.4M10.2 6.8L9 11.4L11.8 13.6L12.4 17.4M9 11.4L8.2 14.4L6 17.2"/>' },
  { k: "ランニング", unit: "周", fixedStep: 1, icon: '<circle cx="13" cy="3.5" r="1.5"/><path d="M3 10L7 7L11 8L14 11L18 10M11 8L9 12L13 14L16 17M9 12L6 15L2 15"/>' },
  { k: "睡眠", unit: "分", timer: "sleep", icon: '<path d="M2.8 4.4L2.8 16M2.8 13.4L17.2 13.4M17.2 16L17.2 10C17.2 8.6 16.2 7.6 14.8 7.6L9.2 7.6L9.2 13.4M7.4 9.6A1.4 1.4 0 1 1 4.6 9.6A1.4 1.4 0 1 1 7.4 9.6Z"/>' }];
export const steps = () => [Math.max(1, +store.get("stepSq", 50) || 50), Math.max(1, +store.get("stepDb", 5) || 5)];

// When a walk or sleep started: from its note ("開始 YYYY-MM-DD HH:MM"), else end time minus its length.
export const startOf = r => { const m = /開始 (\d{4}-\d\d-\d\d) (\d\d:\d\d)/.exec(r.note || ""); return m ? new Date(m[1] + "T" + m[2]) : new Date(r.at - r.value * 60000); };
// The day a record belongs to (4:00 boundary). Walks and sleep count on the day they started,
// so going to bed at 2 a.m. counts as the night of the day before.
export const rowDay = r => dayOf((KINDS.find(K => K.k === r.kind) || {}).timer ? startOf(r) : r.at);
