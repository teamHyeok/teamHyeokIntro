// 이 노트의 정적 파일만 저장한다. 지도·다른 서비스·방문자 입력에는 관여하지 않는다.
const cacheName = "travelers-seoul-v1";
const page = self.registration.scope;
const entry = new URL("index.html", page).href;
const assets = ["app.webmanifest", "seoul.pdf", "../shoot/192.png", "../shoot/512.png"].map(
  (path) => new URL(path, page).href,
);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([page, ...assets].map((url) => new Request(url, { cache: "reload" })));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const path = url.origin + url.pathname;
  const key = path === entry ? page : path;
  if (key !== page && !assets.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName).catch(() => null);
    try {
      const response = await fetch(request);
      if (response.ok) {
        if (cache && !response.redirected && response.status === 200 && !url.search) {
          await cache.put(key, response.clone()).catch(() => {});
        }
        return response;
      }
      return (await cache?.match(key)) || response;
    } catch {
      return (await cache?.match(key)) || Response.error();
    }
  })());
});
