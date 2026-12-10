/*
 * GYM BATTLE service worker.
 *
 * Goals:
 *  - the app shell boots offline (navigations fall back to the cached shell)
 *  - hashed build assets are cached after first use (stale-while-revalidate)
 *  - Supabase / third-party requests are never cached; the app has its own
 *    localStorage write queue (src/lib/offline.ts) for data.
 */
const VERSION = "v1";
const SHELL_CACHE = `gymbattle-shell-${VERSION}`;
const ASSET_CACHE = `gymbattle-assets-${VERSION}`;
const ASSET_RE = /\.(?:js|mjs|css|png|jpe?g|webp|avif|svg|ico|woff2?|webmanifest|json)$/i;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const scope = self.registration.scope;
      const cache = await caches.open(SHELL_CACHE);
      const shellUrls = [
        scope,
        new URL("manifest.webmanifest", scope).href,
        new URL("favicon.ico", scope).href,
      ];
      await Promise.all(
        shellUrls.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: "reload" }));
          } catch {
            /* a single failure must not block the install */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") void self.skipWaiting();
});

function isSameOriginAsset(url) {
  if (url.origin !== self.location.origin) return false;
  const scopePath = new URL(self.registration.scope).pathname;
  return url.pathname.startsWith(scopePath) && ASSET_RE.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase & friends: network only

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            const cache = await caches.open(SHELL_CACHE);
            void cache.put(self.registration.scope, response.clone());
          }
          return response;
        } catch {
          const cache = await caches.open(SHELL_CACHE);
          const cached =
            (await cache.match(self.registration.scope)) ??
            (await cache.match(new URL("index.html", self.registration.scope).href));
          if (cached) return cached;
          return new Response(
            "<!doctype html><meta charset=utf-8><title>Sin conexión</title>" +
              '<body style="font-family:system-ui;background:#12141c;color:#f4f6fb;display:grid;place-items:center;height:100vh;margin:0">' +
              '<div style="text-align:center"><h1>Sin conexión</h1><p>Vuelve a abrir la app cuando tengas red.</p></div>',
            { status: 200, headers: { "content-type": "text/html; charset=utf-8" } },
          );
        }
      })(),
    );
    return;
  }

  if (!isSameOriginAsset(url)) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(ASSET_CACHE);
      const cached = await cache.match(request);
      if (cached) {
        void fetch(request)
          .then((response) => {
            if (response && response.ok) return cache.put(request, response.clone());
          })
          .catch(() => {});
        return cached;
      }
      const response = await fetch(request);
      if (response && response.ok) void cache.put(request, response.clone());
      return response;
    })(),
  );
});
