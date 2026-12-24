import { citiesIn, largestCity, COUNTRY_CODES } from "./place.js";

const STORAGE_KEY = "dementiaClockConfig";
const SCHEMA_VERSION = 3;

export const DEFAULTS = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  timeFormat: "12",
  showAmPm: true,
  showSeconds: false,
  showTimeOfDay: true,
  language: "en",
  displayMode: "standard",
  themeMode: "auto",
  country: "auto",
  city: "",
  tvMode: false,
  touchMode: false,
  keepAwake: true,
  settingsLocked: false,
  saveSettings: true
});

const CHOICES = {
  timeFormat: ["12", "24"],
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
    if (CHOICES[key] ? CHOICES[key].includes(value) : typeof value === typeof DEFAULTS[key]) {
      cfg[key] = value;
    }
  }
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
