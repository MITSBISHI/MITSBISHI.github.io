import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ENGLISH } from "../assets/js/english.js";
import { LANGUAGES } from "../assets/js/i18n.js";
import { DEFAULTS, isLanguageLocked, menuLanguage, normaliseConfig, usesWesternDigits } from "../assets/js/config.js";
import { formatTime, formatDate, formatDay, getTimeOfDay } from "../assets/js/time_formatters.js";
import { COUNTRY_CODES, citiesIn, findPlace, largestCity } from "../assets/js/place.js";
import { isNight } from "../assets/js/sun.js";
import { pixelShift, resolveTheme } from "../assets/js/display.js";

process.env.TZ = "Europe/London";

const dictionary = (code) =>
  code === "en" ? ENGLISH : JSON.parse(readFileSync(new URL(`../config/languages/${code}.json`, import.meta.url)));
const i18nFor = (code) => {
  const dict = dictionary(code);
  return { t: (key) => dict[key] ?? ENGLISH[key] ?? key };
};
const en = i18nFor("en");
const time = (h, m, s, options) => {
  const r = formatTime(new Date(2026, 0, 5, h, m, s), { timeFormat: "12", showAmPm: true, i18n: en, ...options });
  return [r.time, r.ampm];
};

test("12-hour time, including midnight and noon", () => {
  assert.deepEqual(time(0, 5, 0), ["12:05", "AM"]);
  assert.deepEqual(time(11, 59, 0), ["11:59", "AM"]);
  assert.deepEqual(time(12, 0, 0), ["12:00", "PM"]);
  assert.deepEqual(time(23, 59, 0), ["11:59", "PM"]);
});

test("seconds come before AM/PM, and AM/PM can be turned off", () => {
  assert.deepEqual(time(4, 19, 7, { showSeconds: true }), ["4:19:07", "AM"]);
  assert.deepEqual(time(4, 19, 7, { showAmPm: false }), ["4:19", ""]);
});

test("24-hour time has no AM/PM", () => {
  assert.deepEqual(time(0, 5, 9, { timeFormat: "24", showSeconds: true }), ["00:05:09", ""]);
});

test("times are right either side of the UK clock changes", () => {
  const at = (iso) => formatTime(new Date(iso), { timeFormat: "24", i18n: en }).time;
  assert.equal(at("2026-03-29T00:59:00Z"), "00:59");
  assert.equal(at("2026-03-29T01:00:00Z"), "02:00");
  assert.equal(at("2026-10-25T00:59:00Z"), "01:59");
  assert.equal(at("2026-10-25T01:00:00Z"), "01:00");
});

test("times of day change at 5am, noon, 5pm and 9pm", () => {
  const names = [4, 5, 11, 12, 16, 17, 20, 21].map((h) => getTimeOfDay(new Date(2026, 0, 5, h), en));
  assert.deepEqual(names, ["Night", "Morning", "Morning", "Afternoon", "Afternoon", "Evening", "Evening", "Night"]);
});

for (const code of LANGUAGES) {
  test(`language ${code} has every word the clock face needs`, () => {
    const dict = dictionary(code);
    const face = Object.keys(ENGLISH).filter((k) => /^(weekday|month|timeofday)\.|^(am|pm|digits|dateTemplate)$/.test(k));
    for (const key of face) {
      assert.ok(dict[key]?.trim(), `${code} is missing ${key}`);
      if (code !== "en" && /^(weekday|month|timeofday)\./.test(key)) {
        assert.notEqual(dict[key], ENGLISH[key], `${code} has not translated ${key}`);
      }
    }
    assert.equal(dict.digits.split(",").length, 10);

    const i18n = i18nFor(code);
    for (let month = 0; month < 12; month++) {
      const text = formatDate(new Date(2026, month, 23), i18n);
      assert.ok(text.includes(dict[`month.${month + 1}`]) && !/[{}]/.test(text));
    }
    assert.equal(formatDay(new Date(2026, 0, 5), i18n), dict["weekday.1"]);
  });
}

test("damaged or old saved settings still give a complete config", () => {
  assert.deepEqual(normaliseConfig(null), DEFAULTS);
  assert.deepEqual(normaliseConfig("nonsense"), DEFAULTS);
  assert.deepEqual(normaliseConfig({ timeFormat: 7, displayMode: "x", tvMode: "yes" }), DEFAULTS);
  const old = normaliseConfig({ schemaVersion: 2, language: "gu", timeFormat: "24", useLocationForTheme: true });
  assert.deepEqual(old, { ...DEFAULTS, language: "gu", timeFormat: "24" });
});

// Published times: London sunrise 08:05 and sunset 15:55 on 24 December; 04:43 and 21:21 on 21 June.
test("sunrise and sunset in London are within five minutes of published times", () => {
  const night = (iso) => isNight(new Date(iso), findPlace({ country: "GB", city: "London" }));
  assert.equal(night("2026-12-24T08:00:00Z"), true);
  assert.equal(night("2026-12-24T08:10:00Z"), false);
  assert.equal(night("2026-12-24T15:50:00Z"), false);
  assert.equal(night("2026-12-24T16:00:00Z"), true);
  assert.equal(night("2026-06-21T03:38:00Z"), true);
  assert.equal(night("2026-06-21T03:48:00Z"), false);
  assert.equal(night("2026-06-21T20:16:00Z"), false);
  assert.equal(night("2026-06-21T20:26:00Z"), true);
});

// Published times: Mumbai sunrise 07:07 and sunset 18:07 (UTC+5:30), and Sydney sunrise 05:42
// and sunset 20:07 (UTC+11), on 24 December.
test("sunrise and sunset are right in other parts of the world", () => {
  const night = (country, city, iso) => isNight(new Date(iso), findPlace({ country, city }));
  assert.equal(night("IN", "Mumbai", "2026-12-24T07:00:00+05:30"), true);
  assert.equal(night("IN", "Mumbai", "2026-12-24T07:16:00+05:30"), false);
  assert.equal(night("IN", "Mumbai", "2026-12-24T17:58:00+05:30"), false);
  assert.equal(night("IN", "Mumbai", "2026-12-24T18:14:00+05:30"), true);
  assert.equal(night("AU", "Sydney", "2026-12-24T05:35:00+11:00"), true);
  assert.equal(night("AU", "Sydney", "2026-12-24T05:51:00+11:00"), false);
  assert.equal(night("AU", "Sydney", "2026-12-24T19:59:00+11:00"), false);
  assert.equal(night("AU", "Sydney", "2026-12-24T20:15:00+11:00"), true);
});

test("every country has cities with real coordinates", () => {
  assert.ok(COUNTRY_CODES.length > 200);
  for (const code of COUNTRY_CODES) {
    assert.ok(citiesIn(code).size > 0, code);
    for (const [name, [lat, lon]] of citiesIn(code)) {
      assert.ok(name && Math.abs(lat) <= 90 && Math.abs(lon) <= 180, `${code} ${name}`);
    }
  }
});

test("every time zone a browser can report gives a place, and others use fixed hours", () => {
  for (const zone of Intl.supportedValuesOf("timeZone").filter((z) => z !== "UTC")) {
    assert.ok(findPlace({ country: "auto" }, zone), zone);
  }
  assert.ok(findPlace({ country: "auto" }, "Asia/Kolkata") && findPlace({ country: "auto" }, "Asia/Calcutta"));
  assert.equal(findPlace({ country: "auto" }, "UTC"), null);
  assert.equal(findPlace({ country: "fixed" }, "Europe/London"), null);
});

test("menus follow the clock language unless another is chosen", () => {
  assert.equal(menuLanguage(normaliseConfig({ language: "gu" })), "gu");
  assert.equal(menuLanguage(normaliseConfig({ language: "gu", settingsLanguage: "en" })), "en");
  assert.equal(menuLanguage(normaliseConfig({ language: "gu", settingsLanguage: "xx" })), "gu");
});

test("language and place lock only when both locks are on", () => {
  const locked = (settingsLocked, languageLocked) => isLanguageLocked(normaliseConfig({ settingsLocked, languageLocked }));
  assert.equal(locked(true, true), true);
  assert.equal(locked(true, false), false);
  assert.equal(locked(false, true), false);
  assert.equal(isLanguageLocked(DEFAULTS), false);
});

test("Tamil starts with 0 to 9, other languages with their own numerals, and either can be chosen", () => {
  const western = (language, digits) => usesWesternDigits(normaliseConfig({ language, digits }));
  assert.deepEqual([western("ta"), western("ta", "own"), western("gu"), western("gu", "western")], [true, false, false, true]);
  const date = new Date(2026, 11, 24, 10, 35);
  assert.equal(formatTime(date, { timeFormat: "12", i18n: i18nFor("gu") }).time, "૧૦:૩૫");
  assert.equal(formatTime(date, { timeFormat: "12", i18n: i18nFor("gu"), westernDigits: true }).time, "10:35");
  assert.equal(formatDate(date, i18nFor("gu"), true), "24 ડિસેમ્બર 2026");
});

test("AM/PM turns off once for older saved clocks, and is then left alone", () => {
  assert.equal(normaliseConfig({ schemaVersion: 3, showAmPm: true }).showAmPm, false);
  assert.equal(normaliseConfig({ schemaVersion: 4, showAmPm: true }).showAmPm, true);
});

test("the date shows unless it is turned off, including on clocks saved before the switch existed", () => {
  assert.equal(normaliseConfig({ schemaVersion: 4, layout: "full" }).showDate, true);
  assert.equal(normaliseConfig({ schemaVersion: 4, showDate: false }).showDate, false);
});

test("an unknown country or city falls back to something that works", () => {
  assert.equal(normaliseConfig({ country: "ZZ", city: "Nowhere" }).country, "auto");
  assert.equal(normaliseConfig({ country: "constructor" }).country, "auto");
  assert.equal(normaliseConfig({ country: "IN", city: "Nowhere" }).city, largestCity("IN"));
  assert.equal(normaliseConfig({ country: "IN", city: "Pune" }).city, "Pune");
});

test("OLED is always dark and moves; e-ink is always light and still", () => {
  const noon = new Date(2026, 5, 1, 12);
  const oled = { ...DEFAULTS, displayMode: "oled", themeMode: "light" };
  const eink = { ...DEFAULTS, displayMode: "eink", themeMode: "dark" };
  assert.equal(resolveTheme(oled, noon), "dark");
  assert.equal(resolveTheme(eink, noon), "light");
  const places = new Set([...Array(9)].map((_, i) => String(pixelShift(oled, new Date(noon.getTime() + i * 120000)))));
  assert.equal(places.size, 9);
  assert.deepEqual(pixelShift(eink, noon), [0, 0]);
});
