// Makes the app work without a connection. Pages come from the network first, so a new
// version shows up on the next visit; files under /assets/ have a hash in their name and never change.
const CACHE = "angelic-voices";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // The mood trial is large and optional, and looks after its own files.
  if (request.method !== "GET" || url.origin !== location.origin || /\/mood\/|\.wasm$/.test(url.pathname)) return;
  event.respondWith(url.pathname.includes("/assets/") ? cacheFirst(request) : networkFirst(request));
});

async function fetchAndStore(request) {
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

async function cacheFirst(request) {
  return (await caches.match(request)) ?? fetchAndStore(request);
}

async function networkFirst(request) {
  try {
    return await fetchAndStore(request);
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: true });
    if (cached) return cached;
    throw error;
  }
}
