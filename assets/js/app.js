import { loadConfig, saveConfig, resetConfig, menuLanguage } from "./config.js";
import { createI18n } from "./i18n.js";
import { largestCity } from "./place.js";
import { startClock } from "./time.js";
import { applyDisplay } from "./display.js";
import { createSettings } from "./settings.js";
import { hideButtonsWhenIdle } from "./idle.js";
import { createWakeLock } from "./wakelock.js";
import { keepOfflineCopy, removeOfflineCopy, updateIsDue } from "./offline.js";

let config = loadConfig();
let savedOk = true;
let languageQueue = Promise.resolve();

const clockI18n = createI18n();
const menuI18n = createI18n(); // Buttons and menus can be in another language.
const wakeLock = createWakeLock();

const settings = createSettings({
  getConfig: () => config,
  clockI18n,
  menuI18n,
  onChange: changeSetting,
  onReset: async () => {
    config = resetConfig(config);
    savedOk = config.saveSettings;
    await loadLanguages(() => config);
    applyAll();
  }
});

// The time appears first, in English. Everything after this is an extra that may fail.
applyDisplay(config, new Date());
const clock = startClock({
  els: {
    clock: document.getElementById("clock"),
    time: document.getElementById("timeText"),
    timeMain: document.getElementById("timeMain"),
    ampm: document.getElementById("ampmText"),
    timeOfDay: document.getElementById("timeOfDay"),
    timeOfDayText: document.getElementById("timeOfDayText"),
    day: document.getElementById("dayText"),
    date: document.getElementById("dateText")
  },
  getConfig: () => config,
  i18n: clockI18n,
  onMinute
});

hideButtonsWhenIdle();
await loadLanguages(() => config);
applyAll();

// One change at a time, so that quick changes to both languages cannot overlap.
function loadLanguages(getWanted) {
  languageQueue = languageQueue.then(async () => {
    const wanted = getWanted();
    const results = await Promise.all([
      clockI18n.setLanguage(wanted.language),
      menuI18n.setLanguage(menuLanguage(wanted))
    ]);
    return results.every(Boolean);
  });
  return languageQueue;
}

function languagesAreRight() {
  return clockI18n.getLanguage() === config.language && menuI18n.getLanguage() === menuLanguage(config);
}

function applyAll() {
  applyDisplay(config, new Date());
  settings.showLabels();
  settings.showValues();
  wakeLock.set(config.keepAwake);
  clock.refresh();
}

function onMinute(now) {
  applyDisplay(config, now);
  wakeLock.set(config.keepAwake);
  if (config.saveSettings) keepOfflineCopy(now);
  if (!languagesAreRight()) retryLanguages();
  if (savedOk && !settings.isOpen() && updateIsDue(now)) location.reload();
}

// The saved language may have failed to load when the clock started.
async function retryLanguages() {
  await loadLanguages(() => config);
  if (languagesAreRight()) applyAll();
}

async function changeSetting(key, value) {
  if (key === "language" || key === "settingsLanguage") {
    if (!(await loadLanguages(() => ({ ...config, [key]: value })))) {
      await loadLanguages(() => config);
      settings.showValues(); // It could not load, so show the language still in use.
      return;
    }
  }

  config = { ...config, [key]: value };
  if (key === "country") config.city = largestCity(value);
  savedOk = saveConfig(config);

  if (key === "saveSettings") {
    if (value) keepOfflineCopy(new Date());
    else await removeOfflineCopy();
  }
  applyAll();
}
