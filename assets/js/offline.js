const CACHE_PREFIX = "dementia-clock-";
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;

let lastCheck = 0;
let updateReady = false;

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("message", (e) => {
    if (e.data === "clock-updated") updateReady = true;
  });
}

/** Saves the clock for offline use, and looks for a newer version now and then. */
export async function keepOfflineCopy(now) {
  if (!("serviceWorker" in navigator) || now.getTime() - lastCheck < CHECK_EVERY_MS) return;
  lastCheck = now.getTime();
  try {
    const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    if (!reg.active) return; // The first install saves everything itself.
    await reg.update();
    // A new worker saves everything itself too.
    if (!reg.installing && !reg.waiting) reg.active.postMessage("check-for-update");
  } catch {
    // Offline or blocked. The clock carries on, and tries again later.
  }
}

export async function removeOfflineCopy() {
  lastCheck = 0;
  updateReady = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.unregister();
    for (const name of await caches.keys()) {
      if (name.startsWith(CACHE_PREFIX)) await caches.delete(name);
    }
  } catch {
    // Nothing was saved, or this browser cannot save it.
  }
}

/** An update restarts the page, so wait until nobody is likely to be looking. */
export function updateIsDue(now) {
  return updateReady && (now.getHours() === 3 || document.visibilityState === "hidden");
}
