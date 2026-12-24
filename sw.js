/* Stone-O-Mator service worker — cache-first app shell, versioned cache.
   The app shell makes zero network requests on its own; screenshot OCR
   library and product-link reads are explicit user actions and bypass
   this worker. This worker only serves the
   local app shell files from its cache when the app is opened offline, and
   refreshes that cache from the same address when a newer copy is served.
   No user data of any kind passes through here. */
const CACHE_NAME = "stone-o-mator-v6-6-0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  // Screenshot OCR library, product links, and reader-proxy traffic are
  // cross-origin and user-initiated only. Never cache them in the app shell.
  try { if (new URL(event.request.url).origin !== self.location.origin) return; } catch (e) { return; }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cached => {
      if (cached) return cached;
      return fetch(event.request)
        .then(response => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
          return response;
        })
        .catch(() => caches.match("./index.html"));
    })
  );
});
