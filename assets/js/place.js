import { COUNTRIES, ZONES } from "./places.js";

export const COUNTRY_CODES = Object.keys(COUNTRIES);

const cache = new Map();

/** Returns a Map of city name to [latitude, longitude], largest city first. */
export function citiesIn(country) {
  if (!Object.hasOwn(COUNTRIES, country)) return new Map();
  if (!cache.has(country)) {
    cache.set(country, new Map(COUNTRIES[country].split("|").map((entry) => {
      const [name, lat, lon] = entry.split(";");
      return [name, [Number(lat), Number(lon)]];
    })));
  }
  return cache.get(country);
}

export function largestCity(country) {
  return citiesIn(country).keys().next().value ?? "";
}

function deviceTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Returns [latitude, longitude] for the chosen place, or null to use fixed hours.
 * "auto" goes by the device's time zone, which needs no permission or internet.
 */
export function findPlace({ country, city }, timeZone = deviceTimeZone()) {
  if (country === "fixed") return null;
  if (country === "auto") return ZONES[timeZone] ?? null;
  return citiesIn(country).get(city) ?? null;
}
