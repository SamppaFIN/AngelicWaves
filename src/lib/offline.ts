import moodWorker from "../mood/mood.worker?worker&url";

/** Registers the service worker and stores what this first visit already loaded, so the next one can be offline. */
export async function enableOffline() {
  if (!("serviceWorker" in navigator)) return;
  try {
    await navigator.serviceWorker.register("./sw.js");
    await navigator.serviceWorker.ready;
    const cache = await caches.open("angelic-voices");
    const loaded = performance
      .getEntriesByType("resource")
      .map((entry) => entry.name)
      .filter((url) => url.startsWith(location.origin) && !url.endsWith("/sw.js"));
    const current = new Set([location.href.split(/[?#]/)[0]!, ...loaded]);
    await cache.addAll([...current]);
    // Online and up to date: files from older versions can go. The mood worker is only loaded when it is needed.
    current.add(new URL(moodWorker, location.href).href);
    for (const request of await cache.keys()) {
      if (request.url.includes("/assets/") && !current.has(request.url)) await cache.delete(request);
    }
  } catch {
    // Offline use is a bonus: the app works the same without it.
  }
}
