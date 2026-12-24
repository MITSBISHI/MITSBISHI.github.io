import { isLanguageLocked } from "./config.js";
import { PARTS, partStarts, startKey } from "./day_parts.js";
import { ENGLISH } from "./english.js";
import { LANGUAGES } from "./i18n.js";
import { citiesIn, COUNTRY_CODES } from "./place.js";
import { createSheet, PRESS_CANCEL, PRESS_END, PRESS_START } from "./sheets.js";

const HOLD_MS = 2000;
const CONTROLS = [
  "layout", "digits",
  "timeFormat", "showAmPm", "showSeconds", "showTimeOfDay", "showDate", "partTimes", ...PARTS.map(startKey), "language", "settingsLanguage", "displayMode", "themeMode",
  "country", "city", "tvMode", "touchMode", "keepAwake", "settingsLocked", "languageLocked",
  "saveSettings"
];

export function createSettings({ getConfig, onChange, onReset, clockI18n, menuI18n }) {
  const byId = (id) => document.getElementById(id);
  const controls = Object.fromEntries(CONTROLS.map((key) => [key, byId(key)]));

  for (const code of LANGUAGES) {
    for (const list of [controls.language, controls.settingsLanguage]) {
      const name = new Option(ENGLISH[`language.self.${code}`], code);
      name.lang = code;
      list.add(name);
    }
  }

  // Replaces everything in a list.
  function fill(list, options) {
    list.textContent = "";
    list.append(...options);
  }

  // Browsers without country names of their own, such as Safari 12, use a saved English list.
  let savedNames = {};
  if (!Intl.DisplayNames) {
    fetch("config/country_names.json").then((r) => r.json()).then((names) => {
      savedNames = names;
      listCountries();
      showValues();
    }).catch((e) => console.warn(e)); // The list then shows country codes.
  }

  // Country names come from the browser, in the language on show where it knows them.
  function listCountries() {
    const languages = [menuI18n.getLanguage(), "en"];
    const names = Intl.DisplayNames
      ? new Intl.DisplayNames(languages, { type: "region" })
      : { of: (code) => savedNames[code] || code };
    const order = new Intl.Collator(languages);
    const options = COUNTRY_CODES
      .map((code) => new Option(names.of(code), code))
      .sort((a, b) => order.compare(a.text, b.text));

    const list = controls.country;
    const chosen = list.value;
    fill(list, [...list.querySelectorAll("[data-text]"), ...options]);
    list.value = chosen;
  }

  let citiesShownFor = null;
  function listCities(country) {
    if (country === citiesShownFor) return;
    citiesShownFor = country;
    const names = [...citiesIn(country).keys()].sort(new Intl.Collator("en").compare);
    fill(controls.city, names.map((name) => new Option(name, name)));
    byId("cityRow").hidden = !names.length;
  }

  function showValues() {
    const cfg = getConfig();
    listCities(cfg.country);
    for (const [key, el] of Object.entries(controls)) {
      if (el.type === "checkbox") el.checked = cfg[key];
      else if (el.type !== "time") el.value = cfg[key];
    }
    // These show the times in use today, even when they are automatic.
    const starts = partStarts(cfg, new Date());
    for (const part of PARTS) {
      const el = controls[startKey(part)];
      if (el.value !== starts[part]) el.value = starts[part]; // Setting it again would interrupt typing.
      el.disabled = cfg.partTimes !== "own";
    }
    // Grey out choices that have no effect at the moment.
    const noTime = cfg.layout === "simple";
    controls.timeFormat.disabled = noTime;
    controls.showAmPm.disabled = noTime || cfg.timeFormat === "24";
    controls.showSeconds.disabled = noTime || cfg.displayMode === "eink";
    controls.showTimeOfDay.disabled = noTime;
    controls.showDate.disabled = noTime;
    controls.digits.disabled = noTime;
    controls.tvMode.disabled = cfg.layout !== "classic"; // The others always fill the screen.
    controls.themeMode.disabled = cfg.displayMode !== "standard";
    const themeFollowsSun = cfg.displayMode === "standard" && cfg.themeMode === "auto";
    controls.country.disabled = !themeFollowsSun && cfg.partTimes !== "auto";
    controls.city.disabled = controls.country.disabled;
    controls.languageLocked.disabled = !cfg.settingsLocked;
    byId("placeHint").hidden = !controls.country.disabled;
  }

  function showLabels() {
    // The page follows the menu language, and the clock face has its own.
    for (const [el, i18n] of [[document.documentElement, menuI18n], [byId("clock"), clockI18n]]) {
      el.lang = i18n.getLanguage();
      el.dir = i18n.getDirection();
    }
    for (const el of document.querySelectorAll("[data-text]")) {
      el.textContent = menuI18n.t(el.dataset.text);
      el.lang = menuI18n.langOf(el.dataset.text);
    }
    for (const el of document.querySelectorAll("[data-label]")) {
      el.setAttribute("aria-label", menuI18n.t(el.dataset.label));
    }
    listCountries();
  }

  for (const [key, el] of Object.entries(controls)) {
    if (el.type === "time") el.addEventListener("blur", showValues); // Puts back a time left unfinished.
    el.addEventListener("change", () => {
      if (el.type === "time" && !el.value) return;
      onChange(key, el.type === "checkbox" ? el.checked : el.value);
    });
  }
  byId("resetButton").addEventListener("click", () => {
    if (confirm(menuI18n.t("settings.confirmReset"))) onReset();
  });

  // --- Opening and closing ---

  // After a long press opens a panel, letting go must not press whatever is now under the finger.
  let held = false;
  let ignoreClicksUntil = 0;

  function released() {
    if (!held) return;
    held = false;
    ignoreClicksUntil = performance.now() + 400;
  }
  for (const type of [...PRESS_END, ...PRESS_CANCEL, "keyup"]) {
    window.addEventListener(type, released, true);
  }
  window.addEventListener("blur", released); // Not capturing: only when the whole window loses focus.

  function ignoreEarlyClicks(e) {
    if (held || performance.now() < ignoreClicksUntil) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  const settingsSheet = createSheet(byId("settingsSheet"), ignoreEarlyClicks);
  const languageSheet = createSheet(byId("languageSheet"), ignoreEarlyClicks);
  byId("closeSettings").addEventListener("click", settingsSheet.close);
  byId("closeLanguage").addEventListener("click", languageSheet.close);

  function open(sheet, focusEl) {
    if (sheet.isOpen()) return;
    showValues();
    sheet.open(focusEl);
  }

  // A press opens the panel. When locked, the button must be held down for two seconds.
  function wireOpenButton(button, isLocked, openPanel) {
    let timer = null;
    const cancel = () => clearTimeout(timer);

    function startHold() {
      cancel();
      if (!isLocked(getConfig())) return;
      timer = setTimeout(() => {
        held = true;
        openPanel();
      }, HOLD_MS);
    }

    button.addEventListener("click", () => {
      if (!isLocked(getConfig())) openPanel();
    });
    for (const type of PRESS_START) button.addEventListener(type, startHold);
    button.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !e.repeat) startHold();
    });
    for (const type of [...PRESS_END, ...PRESS_CANCEL, "pointerleave", "keyup", "blur"]) {
      button.addEventListener(type, cancel);
    }
    button.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  wireOpenButton(byId("settingsButton"), (cfg) => cfg.settingsLocked, () => open(settingsSheet, byId("closeSettings")));
  wireOpenButton(byId("langButton"), isLanguageLocked, () => open(languageSheet, controls.language));

  return { showValues, showLabels, isOpen: () => settingsSheet.isOpen() || languageSheet.isOpen() };
}
