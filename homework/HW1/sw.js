"use strict";

// Pages 發布時代入版本。只離線保存 FoodCurl 的公開檔案，不攔截其他作業及 API。
const prefix = "foodcurl-shell-";
const cacheName = prefix + "__FOODCURL_VERSION__";
const root = self.registration.scope;
const files = new Set([
  "index.html", "manifest.webmanifest", "style.css", "journal.css",
  "household.js", "ingredients.js", "preview.js", "journal.js", "curl.js", "install.js",
  "assets/egg.svg", "assets/kitchen.svg", "assets/dishes.svg",
  "assets/huninn.woff2", "assets/huninn-journal.woff2", "assets/nunito.woff2",
  "assets/icon-180.png", "assets/icon-192.png", "assets/icon-512.png", "assets/maskable-512.png"
].map(path => new URL(path, root).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([...files].map(url => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.destination) return;
  const url = new URL(request.url);
  url.hash = "";
  if (request.mode === "navigate") url.search = "";
  if (url.href === root) url.pathname += "index.html";
  if (!files.has(url.href)) return;

  // 連線時讀取現行版本；中斷時從最近完整下載的版本開啟。
  event.respondWith(fetch(request).catch(() => caches.match(url.href, { cacheName })));
});
