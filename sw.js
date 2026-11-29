/* Glasync service worker — offline-first app shell. Bump CACHE_VERSION on deploy. */
const CACHE_VERSION = "glasync-v8.28";
const SHELL = [
  "./", "./index.html", "./app.js", "./manifest.json",
  "./icon-192.png", "./icon-512.png"
];
// v8.13: the storage library is cached from this folder when dexie.js is there, and
// from the internet otherwise; a missing copy of either does not stop the install.
const LIBRARY = ["./dexie.js", "https://unpkg.com/dexie@3.2.4/dist/dexie.js"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE_VERSION).then((c) =>
    c.addAll(SHELL).then(() => Promise.all(LIBRARY.map((u) => c.add(u).catch(() => null))))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  // v8.12: only page loads are served from the cache. Requests to the AI endpoint
  // (POST) go straight to the network, so a failure is reported as a failure.
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request).catch(() =>
      // v8.13: only a page load falls back to the cached page; a missing file is a failure
      e.request.mode === "navigate" ? caches.match("./index.html") : Response.error()))
  );
});
