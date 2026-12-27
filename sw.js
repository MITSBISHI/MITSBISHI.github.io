// Saves the whole clock on the device, so that it starts and runs without internet.
// Every file the clock needs must be listed here. tests/offline.test.mjs checks this.
const FILES = [
  "index.html",
  "privacy.html",
  "manifest.webmanifest",
  "assets/css/styles.css",
  "assets/fonts/OFL.txt",
  "assets/fonts/noto-nastaliq-urdu.woff2",
  "assets/fonts/noto-sans-arabic.woff2",
  "assets/fonts/noto-sans-bengali.woff2",
  "assets/fonts/noto-sans-devanagari.woff2",
  "assets/fonts/noto-sans-gujarati.woff2",
  "assets/fonts/noto-sans-gurmukhi.woff2",
  "assets/fonts/noto-sans-kannada.woff2",
  "assets/fonts/noto-sans-latin.woff2",
  "assets/fonts/noto-sans-malayalam.woff2",
  "assets/fonts/noto-sans-oriya.woff2",
  "assets/fonts/noto-sans-tamil.woff2",
  "assets/fonts/noto-sans-telugu.woff2",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "config/country_names.json",
  "assets/js/app.js",
  "assets/js/config.js",
  "assets/js/day_parts.js",
  "assets/js/display.js",
  "assets/js/english.js",
  "assets/js/fit.js",
  "assets/js/i18n.js",
  "assets/js/idle.js",
  "assets/js/offline.js",
  "assets/js/place.js",
  "assets/js/places.js",
  "assets/js/settings.js",
  "assets/js/sheets.js",
  "assets/js/sun.js",
  "assets/js/time.js",
  "assets/js/time_formatters.js",
  "assets/js/wakelock.js",
  ...["gu", "hi", "bn", "te", "mr", "ta", "ur", "kn", "or", "pa", "as", "ml", "sa", "ks", "ne", "kok", "mai", "doi", "sd"]
    .map((code) => `config/languages/${code}.json`)
];

const PREFIX = "dementia-clock-";
const COMPLETE = "complete-marker";
const HOME = new URL("./", self.location).href;
const URLS = new Set(FILES.map((f) => new URL(f, HOME).href));

/** The newest fully saved copy, or null. */
async function currentCache() {
  const names = (await caches.keys())
    .filter((n) => n.startsWith(PREFIX))
    .sort((a, b) => Number(b.slice(PREFIX.length)) - Number(a.slice(PREFIX.length)));
  for (const name of names) {
    const cache = await caches.open(name);
    if (await cache.match(COMPLETE)) return { name, cache };
  }
  return null;
}

async function sameBytes(a, b) {
  const [x, y] = (await Promise.all([a.arrayBuffer(), b.arrayBuffer()])).map((buf) => new Uint8Array(buf));
  return x.length === y.length && x.every((byte, i) => byte === y[i]);
}

/**
 * Downloads every file and, if anything changed, switches to the new copy in one go.
 * If any download fails, the copy already saved stays in use.
 */
async function refresh() {
  const fresh = await Promise.all([...URLS].map(async (url) => {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Could not save ${url}`);
    return [url, res];
  }));

  const current = await currentCache();
  if (current) {
    const same = await Promise.all(fresh.map(async ([url, res]) => {
      const old = await current.cache.match(url);
      return !!old && sameBytes(old, res.clone());
    }));
    if (same.every(Boolean)) return false;
  }

  const name = PREFIX + Date.now();
  const cache = await caches.open(name);
  await Promise.all(fresh.map(([url, res]) => cache.put(url, res)));
  await cache.put(COMPLETE, new Response("yes"));

  for (const old of await caches.keys()) {
    if (old.startsWith(PREFIX) && old !== name) await caches.delete(old);
  }
  return !!current;
}

async function refreshAndTell() {
  if (!(await refresh())) return;
  for (const client of await self.clients.matchAll({ includeUncontrolled: true })) {
    client.postMessage("clock-updated");
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(refreshAndTell().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  if (event.data === "check-for-update") event.waitUntil(refreshAndTell().catch(() => {}));
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const key = url.href === HOME ? `${HOME}index.html` : url.href;

  // Leave anything that is not part of the clock alone.
  if (event.request.method !== "GET" || !URLS.has(key)) return;

  event.respondWith((async () => {
    const current = await currentCache();
    const saved = current && (await current.cache.match(key));
    return saved || fetch(event.request);
  })());
});
