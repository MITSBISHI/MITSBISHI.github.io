import { usesWesternDigits } from "./config.js";
import { partOfDay, partStarts } from "./day_parts.js";
import { formatTime, formatDay, formatDate } from "./time_formatters.js";

// Only touch the page when the words change. This matters most for e-ink.
function setText(el, text) {
  if (el.textContent === text) return false;
  el.textContent = text;
  return true;
}

export function startClock({ els, getConfig, i18n, onMinute }) {
  let timer = null;
  let lastMinute = null;
  let lastShape = "";
  let fitTime = 1;

  // Shrinks the clock when it would run off the screen. While the layout stays
  // the same it only ever shrinks, so the size does not wobble as digits change.
  function fitClassic(isNew) {
    if (isNew) {
      fitTime = 1;
      els.clock.style.setProperty("--fit", 1);
      els.clock.style.setProperty("--fit-time", 1);
    }

    const box = getComputedStyle(els.clock);
    const width = els.clock.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight);
    const height = els.clock.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom);

    const timeWidth = els.time.offsetWidth;
    if (timeWidth > width) {
      fitTime *= (width / timeWidth) * 0.98;
      els.clock.style.setProperty("--fit-time", fitTime);
    }

    let used = 0;
    for (const el of els.clock.children) {
      if (!el.hidden) used += el.offsetHeight + parseFloat(getComputedStyle(el).marginTop);
    }
    if (used > height && height > 0) {
      const current = parseFloat(els.clock.style.getPropertyValue("--fit"));
      els.clock.style.setProperty("--fit", current * (height / used) * 0.98);
    }
  }

  // Makes the lines as large as the screen allows. Sizes are set again only
  // when the layout or words change. As the time ticks, it can only shrink.
  function fitLarge(isNew) {
    const width = els.clock.clientWidth * 0.93;
    const height = els.clock.clientHeight * 0.94;
    const lines = [...els.clock.children].filter((el) => getComputedStyle(el).display !== "none");

    if (!isNew) {
      for (const el of lines) {
        if (el.offsetWidth > width) {
          const now = parseFloat(getComputedStyle(el).fontSize);
          el.style.setProperty("--line", `${(now * width * 0.98) / el.offsetWidth}px`);
        }
      }
      return;
    }

    // Measure once at a known size, then work the rest out without touching the page.
    const unit = 100;
    els.clock.style.setProperty("--unit", `${unit}px`);
    for (const el of els.clock.children) el.style.removeProperty("--line");
    const sizes = lines.map((el) => ({
      el, w: el.offsetWidth / unit, h: el.offsetHeight / unit, font: parseFloat(getComputedStyle(el).fontSize) / unit
    }));
    const shrink = (line, size) => Math.min(1, width / (line.w * size));

    let size = height;
    while (size > 1 && sizes.reduce((sum, l) => sum + l.h * size * shrink(l, size), 0) > height) size *= 0.98;
    for (const line of sizes) line.el.style.setProperty("--line", `${line.font * size * shrink(line, size)}px`);
  }

  function render(now) {
    const cfg = getConfig();
    const westernDigits = usesWesternDigits(cfg);
    const part = partOfDay(now, partStarts(cfg, now));
    const { time, ampm } = formatTime(now, {
      timeFormat: cfg.timeFormat,
      showAmPm: cfg.showAmPm,
      showSeconds: cfg.showSeconds && cfg.displayMode !== "eink",
      westernDigits,
      i18n
    });

    let changed = setText(els.timeMain, time);
    changed = setText(els.ampm, ampm) || changed;
    changed = setText(els.timeOfDayText, i18n.t(`timeofday.${part}`)) || changed;
    changed = setText(els.day, formatDay(now, i18n)) || changed;
    changed = setText(els.date, formatDate(now, i18n, westernDigits)) || changed;
    els.ampm.hidden = !ampm;
    els.timeOfDay.hidden = !cfg.showTimeOfDay && cfg.layout !== "simple";
    els.date.hidden = !cfg.showDate;
    els.clock.dataset.part = part;

    const shape = [
      time.length, ampm, cfg.showTimeOfDay, cfg.showDate, cfg.tvMode, cfg.displayMode, i18n.getLanguage(),
      cfg.layout, westernDigits, window.innerWidth, window.innerHeight,
      ...(cfg.layout === "classic" ? [] : [els.day.textContent, els.timeOfDayText.textContent, els.date.textContent])
    ].join("|");
    if (!changed && shape === lastShape) return;
    const isNew = shape !== lastShape;
    lastShape = shape;
    if (cfg.layout === "classic") fitClassic(isNew);
    else fitLarge(isNew);
  }

  function tick() {
    clearTimeout(timer);
    const now = new Date();
    // Set the next tick first, so that nothing below can ever stop the clock.
    timer = setTimeout(tick, 1010 - now.getMilliseconds());
    render(now);

    const minute = Math.floor(now.getTime() / 60000);
    if (minute !== lastMinute) {
      lastMinute = minute;
      onMinute(now);
    }
  }

  tick();
  // Catch up at once after sleep, or when the screen is turned round.
  document.addEventListener("visibilitychange", tick);
  window.addEventListener("pageshow", tick);
  window.addEventListener("resize", tick);
  // A font that has just loaded can be wider or taller than the one it replaces.
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener("loadingdone", () => {
      lastShape = "";
      tick();
    });
  }

  return { refresh: tick };
}
