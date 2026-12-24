import { findPlace } from "./place.js";
import { isNight } from "./sun.js";

export const PARTS = ["morning", "afternoon", "evening", "night"];

/** The setting that holds a part's own start time, such as "morningStart". */
export const startKey = (part) => `${part}Start`;

// Used when there is no place to work out the sun from.
const FIXED = { morning: "05:00", afternoon: "12:00", evening: "17:00", night: "21:00" };

const toMinutes = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
const toText = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Morning starts at sunrise, but never before 5am or after 9am. Evening starts at
 * sunset, but never before 4pm or after 6pm. Night starts half an hour after
 * sunset, but never before 9pm or after 10pm. The limits keep the words sensible
 * in midsummer and midwinter, and where the sun does not rise or set at all.
 */
function followSun(now, place) {
  const isDark = (minutes) =>
    isNight(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, minutes), place);
  const firstMinute = (from, to, test) => {
    let minutes = from * 60;
    while (minutes < to * 60 && !test(minutes)) minutes++;
    return minutes;
  };
  const darkFrom = firstMinute(16, 22, isDark);
  return {
    morning: toText(firstMinute(5, 9, (m) => !isDark(m))),
    afternoon: "12:00",
    evening: toText(Math.min(darkFrom, 18 * 60)),
    night: toText(Math.min(Math.max(darkFrom + 30, 21 * 60), 22 * 60))
  };
}

let sunKey = "";
let sunStarts = null;

/** Returns when each part of the day starts today, as "HH:MM". */
export function partStarts(cfg, now, place = findPlace(cfg)) {
  if (cfg.partTimes === "own") return Object.fromEntries(PARTS.map((part) => [part, cfg[startKey(part)]]));
  if (!place) return FIXED;

  const key = [now.toDateString(), now.getTimezoneOffset(), place].join();
  if (key !== sunKey) {
    sunStarts = followSun(now, place);
    sunKey = key;
  }
  return sunStarts;
}

/** The part that started most recently. It may have started yesterday. */
export function partOfDay(now, starts) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const age = (part) => (minutes - toMinutes(starts[part]) + 1440) % 1440;
  return PARTS.reduce((best, part) => (age(part) <= age(best) ? part : best));
}
