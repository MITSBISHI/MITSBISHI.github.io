import { findPlace } from "./place.js";
import { isNight } from "./sun.js";

export function resolveTheme(config, now) {
  if (config.displayMode === "oled") return "dark";
  if (config.displayMode === "eink") return "light";
  if (config.themeMode !== "auto") return config.themeMode;
  return isNight(now, findPlace(config)) ? "dark" : "light";
}

// OLED screens can keep a faint mark of anything that never moves, so the whole
// display steps around a small path, one step every two minutes.
const SHIFT_PATH = [
  [0, 0], [5, -5], [10, 0], [5, 5], [0, 10], [-5, 5], [-10, 0], [-5, -5], [0, -10]
];

export function pixelShift(config, now) {
  if (config.displayMode !== "oled") return [0, 0];
  return SHIFT_PATH[Math.floor(now.getTime() / 120000) % SHIFT_PATH.length];
}

export function applyDisplay(config, now) {
  const root = document.documentElement;
  root.dataset.layout = config.layout;
  root.dataset.display = config.displayMode;
  root.dataset.theme = resolveTheme(config, now);
  root.dataset.touch = String(config.touchMode);
  root.dataset.tv = String(config.tvMode);

  const [x, y] = pixelShift(config, now);
  root.style.setProperty("--shift-x", `${x}px`);
  root.style.setProperty("--shift-y", `${y}px`);
}
