/* ZAD Restaurant ordering app - service worker */
const V = "zad-app-v1";
const SHELL = [
  "/app/",
  "/app/index.html",
  "/app/manifest.webmanifest",
  "/assets/logo-512.png",
  "/assets/apple-touch-icon.png",
  "/favicon-32.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // app pages: network first, cache fallback (offline)
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.startsWith("/app"))) {
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        caches.open(V).then(c => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req).then(hit => hit || caches.match("/app/index.html")))
    );
    return;
  }

  // images, fonts, styles: cache first, then network
  if (/\.(png|jpg|jpeg|webp|svg|woff2?|css|mp4)$/i.test(url.pathname) || url.origin !== location.origin) {
    e.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res && (res.ok || res.type === "opaque")) {
          const copy = res.clone();
          caches.open(V).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit))
    );
  }
});
