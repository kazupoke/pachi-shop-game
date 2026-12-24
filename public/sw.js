// 前の版が入れた「端末に置いておく仕組み」を片付けるだけのファイル。
// 前に開いた人の端末に古いゲームの画面が残り続けるのを防ぐ。消さない事。
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      const own = (await caches.keys()).filter((k) => k.includes("/pachi-shop-game/"));
      await Promise.all(own.map((k) => caches.delete(k)));
      await self.registration.unregister();
      const pages = await self.clients.matchAll({ type: "window" });
      await Promise.all(pages.map((c) => c.navigate(c.url)));
    })()
  )
);
