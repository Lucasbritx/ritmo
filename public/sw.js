const name = "ritmo-2";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(name)
      .then((c) =>
        c.addAll(["/", "/192.png", "/512.png", "/manifest.webmanifest"]),
      ),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    !(
      url.pathname === "/" ||
      url.pathname.startsWith("/assets/") ||
      ["/192.png", "/512.png", "/manifest.webmanifest"].includes(url.pathname)
    )
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(name);
      try {
        const r = await fetch(e.request);
        if (r.ok) await cache.put(e.request, r.clone());
        return r;
      } catch {
        return (await cache.match(e.request)) || Response.error();
      }
    })(),
  );
});
