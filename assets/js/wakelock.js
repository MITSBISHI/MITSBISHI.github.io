/** Keeps the screen on where the browser allows it. */
export function createWakeLock() {
  let lock = null;
  let wanted = false;
  let pending = false;

  async function update() {
    if (!wanted) {
      const old = lock;
      lock = null;
      if (old) await old.release().catch(() => {});
      return;
    }
    if (pending || (lock && !lock.released)) return;
    if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;

    pending = true;
    try {
      lock = await navigator.wakeLock.request("screen");
    } catch {
      // Refused, for example on low battery. The next call tries again.
    }
    pending = false;
    if (!wanted) await update();
  }

  // The browser drops the lock whenever the page is hidden.
  document.addEventListener("visibilitychange", update);

  /** Safe to call often: it only acts when something needs to change. */
  return {
    set(on) {
      wanted = on;
      update();
    }
  };
}
