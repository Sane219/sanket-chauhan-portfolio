// scripts/prerender.mjs fills BUILD and SHELL after each build.
// All sane219.github.io projects share one origin, so every cache name carries this prefix.
const PREFIX = "sanket-chauhan-portfolio:";
const BUILD = "__BUILD__";
const SHELL = ["__SHELL__"];
const CACHE = PREFIX + BUILD;
const { origin, pathname: base } = new URL(self.registration.scope);

self.addEventListener("install", (event) => {
  // "reload" skips the browser's 10-minute HTTP cache, so a new build never stores an old page.
  const requests = SHELL.map((url) => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith(PREFIX) && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

const cached = async (request) => (await caches.open(CACHE)).match(request, { ignoreSearch: true });

async function cacheFirst(event) {
  const hit = await cached(event.request);
  if (hit) return hit;
  const response = await fetch(event.request, { cache: "no-cache" });
  if (response.status === 200) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
  }
  return response;
}

/** The stored page only changes with BUILD, so it always matches the assets stored beside it. */
async function networkFirst(request) {
  try {
    return await fetch(request, { cache: "no-cache" });
  } catch (error) {
    const hit = await cached(request);
    if (hit) return hit;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { method, url } = event.request;
  const { origin: from, pathname } = new URL(url);
  if (method !== "GET" || from !== origin || !pathname.startsWith(base)) return;
  const fixed = /^(assets|fonts|models|stills|textures)\//.test(pathname.slice(base.length));
  event.respondWith(fixed ? cacheFirst(event) : networkFirst(event.request));
});
