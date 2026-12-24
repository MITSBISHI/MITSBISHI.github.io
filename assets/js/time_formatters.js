function two(n) {
  return String(n).padStart(2, "0");
}

function localDigits(str, i18n, westernDigits) {
  if (westernDigits) return str;
  const digits = i18n.t("digits").split(",").map((s) => s.trim());
  if (digits.length !== 10) return str;
  return str.replace(/[0-9]/g, (d) => digits[d]);
}

/** Returns the time, with AM/PM kept separate so that it can be shown smaller. */
export function formatTime(date, { timeFormat, showSeconds, showAmPm, i18n, westernDigits }) {
  const h = date.getHours();
  const is24 = timeFormat === "24";

  let time = `${is24 ? two(h) : h % 12 || 12}:${two(date.getMinutes())}`;
  if (showSeconds) time += `:${two(date.getSeconds())}`;

  return {
    time: localDigits(time, i18n, westernDigits),
    ampm: is24 || !showAmPm ? "" : i18n.t(h >= 12 ? "pm" : "am")
  };
}

export function formatDay(date, i18n) {
  return i18n.t(`weekday.${date.getDay()}`);
}

export function formatDate(date, i18n, westernDigits) {
  const text = i18n.t("dateTemplate")
    .replace("{day}", String(date.getDate()))
    .replace("{month}", i18n.t(`month.${date.getMonth() + 1}`))
    .replace("{year}", String(date.getFullYear()));
  return localDigits(text, i18n, westernDigits);
}

/** Returns "morning", "afternoon", "evening" or "night". */
export function partOfDay(date) {
  const h = date.getHours();
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "evening";
  return "night";
}

export function getTimeOfDay(date, i18n) {
  return i18n.t(`timeofday.${partOfDay(date)}`);
}
