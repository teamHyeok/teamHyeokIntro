// 촬영 노트 경로에만 등록한다. 지도·인증·고객용 화면과 사용자 입력은 캐시하지 않는다.
const version = "alley-shoot-20261215-v1";
const page = self.registration.scope;
const entry = new URL("./index.html", page).href;
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(version).then((cache) => cache.add(page)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || ![page, entry].includes(event.request.url)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const response = await fetch(event.request);
        if (response.ok && !response.redirected) {
          await cache.put(page, response.clone()).catch(() => {});
          return response;
        }
        return (await cache.match(page)) || response;
      } catch {
        return (await cache.match(page)) || Response.error();
      }
    })(),
  );
});
