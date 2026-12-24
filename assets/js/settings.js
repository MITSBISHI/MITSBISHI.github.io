import { ENGLISH } from "./english.js";
import { LANGUAGES } from "./i18n.js";

const HOLD_MS = 2000;
const CONTROLS = [
  "timeFormat", "showAmPm", "showSeconds", "showTimeOfDay", "language", "displayMode", "themeMode",
  "region", "tvMode", "touchMode", "keepAwake", "settingsLocked", "saveSettings"
];

export function createSettings({ getConfig, onChange, onReset, i18n }) {
  const byId = (id) => document.getElementById(id);
  const sheet = byId("settingsSheet");
  const controls = Object.fromEntries(CONTROLS.map((key) => [key, byId(key)]));

  for (const code of LANGUAGES) {
    const name = new Option(ENGLISH[`language.self.${code}`], code);
    name.lang = code;
    controls.language.add(name);
  }

  function showValues() {
    const cfg = getConfig();
    for (const [key, el] of Object.entries(controls)) {
      if (el.type === "checkbox") el.checked = cfg[key];
      else el.value = cfg[key];
    }
    // Grey out choices that have no effect at the moment.
    controls.showAmPm.disabled = cfg.timeFormat === "24";
    controls.showSeconds.disabled = cfg.displayMode === "eink";
    controls.themeMode.disabled = cfg.displayMode !== "standard";
    controls.region.disabled = cfg.displayMode !== "standard" || cfg.themeMode !== "auto";
  }

  function showLabels() {
    document.documentElement.lang = i18n.getLanguage();
    document.documentElement.dir = i18n.getDirection();
    for (const el of document.querySelectorAll("[data-text]")) {
      el.textContent = i18n.t(el.dataset.text);
      el.lang = i18n.langOf(el.dataset.text);
    }
    for (const el of document.querySelectorAll("[data-label]")) {
      el.setAttribute("aria-label", i18n.t(el.dataset.label));
    }
  }

  for (const [key, el] of Object.entries(controls)) {
    el.addEventListener("change", () => {
      onChange(key, el.type === "checkbox" ? el.checked : el.value);
    });
  }
  byId("resetButton").addEventListener("click", () => {
    if (confirm(i18n.t("settings.confirmReset"))) onReset();
  });

  // --- Opening and closing ---

  // After a long press opens the panel, letting go must not press whatever is now under the finger.
  let held = false;
  let ignoreClicksUntil = 0;

  function open(focusEl) {
    if (sheet.open) return;
    showValues();
    sheet.showModal();
    focusEl.focus();
  }

  function released() {
    if (!held) return;
    held = false;
    ignoreClicksUntil = performance.now() + 400;
  }
  for (const type of ["pointerup", "pointercancel", "keyup"]) {
    window.addEventListener(type, released, true);
  }
  window.addEventListener("blur", released); // Not capturing: only when the whole window loses focus.

  sheet.addEventListener("click", (e) => {
    if (held || performance.now() < ignoreClicksUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) sheet.close(); // The area outside the panel.
  });
  byId("closeSettings").addEventListener("click", () => sheet.close());

  function wireOpenButton(button, focusEl) {
    let timer = null;
    const cancel = () => clearTimeout(timer);

    function startHold() {
      cancel();
      if (!getConfig().settingsLocked) return;
      timer = setTimeout(() => {
        held = true;
        open(focusEl);
      }, HOLD_MS);
    }

    button.addEventListener("click", () => {
      if (!getConfig().settingsLocked) open(focusEl);
    });
    button.addEventListener("pointerdown", startHold);
    button.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) startHold();
    });
    for (const type of ["pointerup", "pointercancel", "pointerleave", "keyup", "blur"]) {
      button.addEventListener(type, cancel);
    }
    button.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  wireOpenButton(byId("settingsButton"), byId("closeSettings"));
  wireOpenButton(byId("langButton"), controls.language);

  return { showValues, showLabels, isOpen: () => sheet.open };
}
