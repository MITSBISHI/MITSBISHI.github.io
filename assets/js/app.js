import { loadConfig, saveConfig, resetConfig } from "./config.js";
import { createI18n } from "./i18n.js";
import { largestCity } from "./place.js";
import { startClock } from "./time.js";
import { applyDisplay } from "./display.js";
import { createSettings } from "./settings.js";
import { createWakeLock } from "./wakelock.js";
import { keepOfflineCopy, removeOfflineCopy, updateIsDue } from "./offline.js";

let config = loadConfig();
let savedOk = true;

const i18n = createI18n();
const wakeLock = createWakeLock();

const settings = createSettings({
  getConfig: () => config,
  i18n,
  onChange: changeSetting,
  onReset: async () => {
    config = resetConfig(config);
    savedOk = config.saveSettings;
    await i18n.setLanguage(config.language);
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
    timeOfDay: document.getElementById("timeOfDayText"),
    day: document.getElementById("dayText"),
    date: document.getElementById("dateText")
  },
  getConfig: () => config,
  i18n,
  onMinute
});

if (config.language !== "en") await i18n.setLanguage(config.language);
applyAll();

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
  if (config.language !== i18n.getLanguage()) retryLanguage();
  if (savedOk && !settings.isOpen() && updateIsDue(now)) location.reload();
}

// The saved language may have failed to load when the clock started.
async function retryLanguage() {
  if (await i18n.setLanguage(config.language)) applyAll();
}

async function changeSetting(key, value) {
  if (key === "language" && !(await i18n.setLanguage(value))) {
    settings.showValues(); // It could not load, so show the language still in use.
    return;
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
