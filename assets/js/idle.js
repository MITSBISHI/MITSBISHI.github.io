import { PRESS_END } from "./sheets.js";

const IDLE_MS = 10000;

/**
 * Hides the two buttons when nobody is using the screen, so that only the clock
 * is left to look at. The first touch or key press only brings them back.
 * styles.css decides which layouts do this.
 */
export function hideButtonsWhenIdle() {
  const root = document.documentElement;
  let timer = null;

  function wake() {
    clearTimeout(timer);
    delete root.dataset.idle;
    timer = setTimeout(() => { root.dataset.idle = "true"; }, IDLE_MS);
  }

  // The buttons ignore presses while hidden. Wait until a touch is completely over,
  // or the same touch would also press a button that has just come back.
  for (const type of PRESS_END) window.addEventListener(type, () => setTimeout(wake, 350));
  window.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") wake();
  }, { passive: true });
  window.addEventListener("keyup", wake);
  wake();
}
