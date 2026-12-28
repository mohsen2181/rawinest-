// RawiNest PWA Service Worker
// Strategy:
//  - NEVER cache /api/* or Cognito requests (always live for auth, story gen, progress sync, TTS)
//  - Network-first for HTML/JS/CSS/JSON so beta updates appear immediately
//  - Cache-first for static SVG/PNG images & icons for snappy loads

const CACHE_NAME = "rawinest-pwa-v1";
const PRECACHE_ASSETS = [
  "/",
  "/app.html",
  "/manifest.json",
  "/images/icon-192.png",
  "/images/icon-512.png",
  "/images/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(PRECACHE_ASSETS.map((url) => cache.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Bypass cross-origin calls (Cognito, Google Fonts, etc.) and all API endpoints
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // Cache-first for static images & icons
  if (url.pathname.startsWith("/images/")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // Network-first for app shell (HTML, JS, CSS, JSON) with offline cache fallback
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match("/app.html")))
  );
});
