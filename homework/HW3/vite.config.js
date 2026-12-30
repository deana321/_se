import { defineConfig } from 'vite'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

// 建置後列出 dist 檔案，產生可離線開啟的 service worker。
function serviceWorker() {
  let outDir
  return {
    name: 'muyin-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = []
      const walk = dir => {
        for (const entry of readdirSync(dir)) {
          const path = join(dir, entry)
          if (statSync(path).isDirectory()) walk(path)
          else if (relative(outDir, path) !== 'sw.js') files.push(relative(outDir, path).split(sep).join('/'))
        }
      }
      walk(outDir)
      files.sort()
      const hash = createHash('sha256')
      for (const file of files) {
        hash.update(file)
        hash.update(readFileSync(join(outDir, file)))
      }
      const version = hash.digest('hex').slice(0, 12)
      const sw = `"use strict";

const prefix = "muyin-shell-";
const cacheName = prefix + "${version}";
const root = self.registration.scope;
const files = new Set(${JSON.stringify(files)}.map(path => new URL(path, root).href));
const shell = new URL("index.html", root).href;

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
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  url.hash = "";
  if (request.mode === "navigate") url.search = "";
  if (!url.href.startsWith(root)) return;
  if (url.href === root) url.pathname += "index.html";

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await fetch(request);
      } catch {
        return (await caches.match(shell, { cacheName })) || Response.error();
      }
    })());
    return;
  }
  if (!files.has(url.href)) return;

  // 連線時讀取現行版本；中斷時從最近完整下載的版本開啟。
  event.respondWith((async () => {
    try {
      return await fetch(request);
    } catch {
      const cached = await caches.match(url.href, { cacheName });
      if (cached) return cached;
      throw new Error("offline");
    }
  })());
});
`
      writeFileSync(join(outDir, 'sw.js'), sw)
    },
  }
}

// 使用相對路徑，dist 可以放在網域下的子目錄。
export default defineConfig({
  base: './',
  worker: { format: 'es' },
  // 預先打包延遲載入的相依套件，避免第一次辨識或匯入樂譜時觸發整頁重載。
  optimizeDeps: { include: ['@tensorflow/tfjs', '@spotify/basic-pitch', 'midi-file', 'fflate'] },
  plugins: [serviceWorker()],
})
