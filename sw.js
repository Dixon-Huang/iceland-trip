// 离线缓存：程序文件和所有缩略图预先缓存；大图第一次打开时缓存，之后离线也能看。
const VERSION = "v41-2026-12-10";
const CACHE = "iceland-" + VERSION;
const PHOTO_CACHE = "iceland-photos"; // 大图单独存，换版本时不删
self.window = self;
try { importScripts("data.js"); } catch (e) {}
const THUMBS = ((self.TRIP && self.TRIP.photos) || []).map(p => "p/t/" + p[0] + ".jpg");
const FILES = [
  "./", "index.html", "style.css", "app.js", "data.js", "map-shape.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"
].concat(THUMBS);

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== PHOTO_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  // 大图：有缓存就用缓存，没有就下载并存起来
  if (/\/p\/[^/]+\.jpg$/.test(url.pathname)) {
    e.respondWith(caches.open(PHOTO_CACHE).then(async c => {
      const hit = await c.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res && res.ok) c.put(e.request, res.clone());
      return res;
    }));
    return;
  }
  if (url.pathname.endsWith("/data.js")) { // 网络优先，3 秒拿不到就用缓存
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const res = await Promise.race([fetch(e.request, { cache: "no-store" }), new Promise((_, rej) => setTimeout(() => rej(), 3000))]);
        if (res && res.ok) { cache.put("data.js", res.clone()); return res; }
      } catch {}
      return (await cache.match("data.js")) || fetch(e.request);
    })());
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => hit || caches.match("index.html"));
      return hit || net;
    })
  );
});
