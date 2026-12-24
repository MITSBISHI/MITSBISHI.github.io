import { formatTime, formatDay, formatDate, getTimeOfDay } from "./time_formatters.js";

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
  function fit(shape) {
    if (shape !== lastShape) {
      lastShape = shape;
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

  function render(now) {
    const cfg = getConfig();
    const { time, ampm } = formatTime(now, {
      timeFormat: cfg.timeFormat,
      showAmPm: cfg.showAmPm,
      showSeconds: cfg.showSeconds && cfg.displayMode !== "eink",
      i18n
    });

    let changed = setText(els.timeMain, time);
    changed = setText(els.ampm, ampm) || changed;
    changed = setText(els.timeOfDay, getTimeOfDay(now, i18n)) || changed;
    changed = setText(els.day, formatDay(now, i18n)) || changed;
    changed = setText(els.date, formatDate(now, i18n)) || changed;
    els.ampm.hidden = !ampm;
    els.timeOfDay.hidden = !cfg.showTimeOfDay;

    const shape = [
      time.length, ampm, cfg.showTimeOfDay, cfg.tvMode, cfg.displayMode, i18n.getLanguage(),
      window.innerWidth, window.innerHeight
    ].join("|");
    if (changed || shape !== lastShape) fit(shape);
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

  return { refresh: tick };
}
