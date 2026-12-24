import { LANGUAGES } from "./i18n.js";
import { citiesIn, largestCity, COUNTRY_CODES } from "./place.js";

const STORAGE_KEY = "dementiaClockConfig";
const SCHEMA_VERSION = 4;

export const DEFAULTS = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  layout: "full",
  timeFormat: "12",
  showAmPm: false,
  showSeconds: false,
  showTimeOfDay: true,
  partTimes: "auto",
  morningStart: "05:00",
  afternoonStart: "12:00",
  eveningStart: "17:00",
  nightStart: "21:00",
  showDate: true,
  language: "en",
  settingsLanguage: "same",
  digits: "auto",
  displayMode: "standard",
  themeMode: "auto",
  country: "auto",
  city: "",
  tvMode: false,
  touchMode: false,
  keepAwake: true,
  settingsLocked: false,
  languageLocked: false,
  saveSettings: true
});

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const CHOICES = {
  partTimes: ["auto", "own"],
  layout: ["full", "simple", "classic"],
  digits: ["auto", "own", "western"],
  timeFormat: ["12", "24"],
  language: LANGUAGES,
  settingsLanguage: ["same", ...LANGUAGES],
  displayMode: ["standard", "oled", "eink"],
  themeMode: ["auto", "light", "dark"],
  country: ["auto", "fixed", ...COUNTRY_CODES]
};

/** Returns a complete, valid config whatever was saved. Unknown keys are dropped. */
export function normaliseConfig(saved) {
  const cfg = { ...DEFAULTS };
  if (!saved || typeof saved !== "object") return cfg;

  for (const key of Object.keys(DEFAULTS)) {
    const value = saved[key];
    if (/Start$/.test(key) && !CLOCK_TIME.test(value)) continue;
    if (CHOICES[key] ? CHOICES[key].includes(value) : typeof value === typeof DEFAULTS[key]) {
      cfg[key] = value;
    }
  }
  // AM/PM used to be on unless turned off. It is now off to begin with, as the
  // clock says "Morning" or "Evening" instead, so saved clocks change once too.
  if (!(saved.schemaVersion >= 4)) cfg.showAmPm = DEFAULTS.showAmPm;
  if (!citiesIn(cfg.country).has(cfg.city)) cfg.city = largestCity(cfg.country);
  cfg.schemaVersion = SCHEMA_VERSION;
  return cfg;
}

// Browser storage can be blocked or full. The clock must keep working without it.
export function loadConfig() {
  try {
    return normaliseConfig(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    return normaliseConfig(null);
  }
}

/** The language for buttons and menus, which can differ from the clock's. */
export function menuLanguage(cfg) {
  return cfg.settingsLanguage === "same" ? cfg.language : cfg.settingsLanguage;
}

// Languages usually written with 0 to 9 today, although their file has older numerals.
const USUALLY_WESTERN = ["ta"];

/** Whether the clock shows 0 to 9 in place of the language's own numerals. */
export function usesWesternDigits(cfg) {
  return cfg.digits === "western" || (cfg.digits === "auto" && USUALLY_WESTERN.includes(cfg.language));
}

/** Language and place are only locked along with the other settings. */
export function isLanguageLocked(cfg) {
  return cfg.settingsLocked && cfg.languageLocked;
}

/** Returns true if the settings will survive a reload. */
export function saveConfig(cfg) {
  // When saving is off, only that choice is remembered.
  const data = cfg.saveSettings ? cfg : { schemaVersion: SCHEMA_VERSION, saveSettings: false };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return cfg.saveSettings;
  } catch {
    return false;
  }
}

/** Forgets every saved setting, except a choice not to save. */
export function resetConfig(cfg) {
  const fresh = { ...DEFAULTS, saveSettings: cfg.saveSettings };
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was saved.
  }
  if (!fresh.saveSettings) saveConfig(fresh);
  return fresh;
}
