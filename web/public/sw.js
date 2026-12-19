/*
 * Anna's service worker (home screen app, offline). It keeps one thing: a
 * small offline page. Pages and data are never cached, so nothing about the
 * person is stored here and nothing shown can be out of date. When a page
 * can't load because there's no connection, the offline page shows instead.
 */
const CACHE = "anna-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([OFFLINE_URL, "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.open(CACHE).then((cache) => cache.match(OFFLINE_URL)).then((r) => r || Response.error())),
  );
});
