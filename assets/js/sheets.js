// The settings panels and presses, including on browsers as old as Safari 12, which
// have neither pointer events nor modal dialogs.

const hasPointer = "PointerEvent" in window;
export const PRESS_START = hasPointer ? ["pointerdown"] : ["touchstart", "mousedown"];
export const PRESS_END = hasPointer ? ["pointerup"] : ["touchend", "mouseup"];
export const PRESS_CANCEL = hasPointer ? ["pointercancel"] : ["touchcancel"];

/** Makes one panel. guard sees every click on it first, and can stop it. */
export function createSheet(sheet, guard) {
  const isModal = "showModal" in sheet;
  // Older browsers need something behind the panel to dim the clock and catch presses.
  const backdrop = isModal ? null : document.createElement("div");

  function close() {
    if (isModal) sheet.close();
    else {
      sheet.removeAttribute("open");
      backdrop.remove();
    }
  }

  sheet.addEventListener("click", guard, true);
  if (isModal) {
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet) close(); // The area outside the panel.
    });
  } else {
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    backdrop.className = "sheet-backdrop";
    backdrop.addEventListener("click", guard, true);
    backdrop.addEventListener("click", (e) => {
      if (!e.defaultPrevented) close();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && isOpen()) close();
    });
  }

  const isOpen = () => sheet.hasAttribute("open");

  return {
    close,
    isOpen,
    open(focusEl) {
      if (isModal) {
        sheet.showModal();
        focusEl.focus();
      } else {
        sheet.before(backdrop);
        sheet.setAttribute("open", "");
        // Safari 12 may open a list as soon as it has focus, so start on the close button.
        sheet.querySelector("button").focus();
      }
    }
  };
}
