// "散歩中 / 睡眠中" notifications while a timer runs. Shown through the service worker so they work
// when the app is installed. badge-96.png is the small white "R" in the status bar (Android uses only its shape); Android lets the user swipe them away, and they cannot show a ticking clock.
import { pad, store } from "./util.js";
import { S } from "./state.js";

const LABEL = { walk: ["散歩中", "🚶"], sleep: ["睡眠中", "😴"] };
export const notifyOn = () => store.get("notify", true);
const supported = () => "Notification" in window && "serviceWorker" in navigator;
const reg = () => navigator.serviceWorker.ready;

// Ask once, from a tap (browsers only allow the prompt after a user action).
export async function askPermission() {
  if (!supported() || !notifyOn()) return false;
  if (Notification.permission === "default") { try { await Notification.requestPermission(); } catch {} }
  return Notification.permission === "granted";
}

export async function showTimer(timer) {
  if (!supported() || !notifyOn() || Notification.permission !== "granted" || !S.timers[timer]) return;
  const start = new Date(S.timers[timer]), [title, emoji] = LABEL[timer];
  try {
    (await reg()).showNotification(emoji + " " + title, {
      body: pad(start.getHours()) + ":" + pad(start.getMinutes()) + " から計測しています。タップで REPS を開きます",
      tag: "timer-" + timer, renotify: false, silent: true, requireInteraction: true, timestamp: +start,
      icon: "icon-192.png", badge: "badge-96.png", data: { url: "./#today" }
    });
  } catch {}
}

export async function clearTimer(timer) {
  if (!supported()) return;
  try { (await (await reg()).getNotifications({ tag: "timer-" + timer })).forEach(n => n.close()); } catch {}
}

// On opening the app: show notifications for running timers again (in case one was swiped away), clear stale ones.
export function syncTimers() { Object.keys(LABEL).forEach(t => S.timers[t] && notifyOn() ? showTimer(t) : clearTimer(t)); }
