// Keeps the app shell available offline; records always go to Supabase.
const CACHE = "reps-v14";
const SHELL = ["./", "./index.html", "./style.css", "./galaxy.svg", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./badge-96.png",
  "./js/main.js", "./js/util.js", "./js/config.js", "./js/state.js", "./js/db.js", "./js/ui.js", "./js/notify.js",
  "./js/views/today.js", "./js/views/history.js", "./js/views/analysis.js", "./js/views/settings.js", "./js/views/login.js", "./js/views/edit.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // network first, revalidating past the browser cache (GitHub Pages caches files for 10 minutes), so updates show up at once; fall back to the cached shell offline
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("./index.html"))));
});
// Tapping a timer notification opens (or focuses) the app.
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus() : clients.openWindow(url);
  }));
});
