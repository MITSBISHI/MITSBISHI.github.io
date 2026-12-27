// Works out where everything goes on a screen shaped like an iPad on its side.
// Everything here is plain sums, so tests can check it. time.js measures the words.

const SIDE = 0.96; // The most of the width that anything may use.
// These are shares of the height.
const GAP = 0.04; // Least space between lines.
const EDGE = 0.03; // Least space at the top and bottom.
const DATE = 0.145; // Largest date.
const PICTURE = [0.25, 0.35]; // Smallest and largest picture. Long words make it smaller.
const TIME_TO_WORDS = 1.6; // The time is at least this much larger than the words.

/** iPads on their side are about 4:3. Safari's toolbar makes the page a little wider. */
export function isTabletShape(width, height) {
  return width >= height * 1.2 && width <= height * 1.5;
}

/**
 * The picture goes beside the day and the part of the day. The time fills the space
 * below them, above the date.
 *
 * day, part, time and date each have a width and how far the ink goes above and below
 * the baseline, for a size of 1. part and date can be null. Letters fill only part of
 * their line, so going by the ink leaves less empty space.
 *
 * Returns a size, middle and baseline for each, and a size, middle and top for the
 * picture. A middle is measured from the left. margin is space to keep clear at every edge.
 */
export function fitTablet({ day, part, time, date }, screenWidth, screenHeight, { rtl = false, margin = 0 } = {}) {
  const width = (screenWidth - margin * 2) * SIDE;
  const height = screenHeight - margin * 2;
  const gap = GAP * height;
  const ink = (line, size) => (line ? (line.above + line.below) * size : 0);

  const words = part ? [day, part] : [day];
  const widest = Math.max(...words.map((l) => l.width));
  const wordsHeight = (size) => words.reduce((sum, l) => sum + ink(l, size), 0) + gap * (words.length - 1);

  const dateSize = date ? Math.min(DATE * height, width / date.width) : 0;
  const roomForTime = (size) =>
    height * (1 - EDGE * 2) - wordsHeight(size) - gap - (date ? ink(date, dateSize) + gap : 0);
  const widestTime = width / time.width;
  const pictureSize = (size) =>
    (part ? Math.min(PICTURE[1] * height, wordsHeight(size), width - gap - widest * size) : 0);

  function fits(size) {
    const smallest = part ? Math.min(PICTURE[0] * height, wordsHeight(size)) + gap : 0;
    return widest * size + smallest <= width &&
      roomForTime(size) >= ink(time, Math.min(TIME_TO_WORDS * size, widestTime));
  }

  let low = 0;
  let high = height;
  for (let i = 0; i < 30; i++) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }

  const size = low;
  const timeSize = Math.min(roomForTime(size) / (time.above + time.below), widestTime);
  const picture = pictureSize(size);

  // Space left over is shared out between the gaps and edges.
  const rows = date ? 3 : 2;
  const spare = Math.max(0, roomForTime(size) - ink(time, timeSize)) / (rows + 1);

  const centre = screenWidth / 2;
  const across = picture ? picture + gap : 0;
  const start = centre - (across + widest * size) / 2;
  const wordsCentre = start + (rtl ? 0 : across) + (widest * size) / 2;

  let top = margin + EDGE * height + spare;
  const place = (line, lineSize, middle) => {
    const placed = { size: lineSize, middle, baseline: top + line.above * lineSize };
    top += ink(line, lineSize);
    return placed;
  };

  const result = {};
  if (part) {
    result.picture = {
      size: picture,
      middle: (rtl ? start + widest * size + gap : start) + picture / 2,
      top: top + (wordsHeight(size) - picture) / 2
    };
  }
  result.day = place(day, size, wordsCentre);
  if (part) {
    top += gap;
    result.part = place(part, size, wordsCentre);
  }
  top += gap + spare;
  result.time = place(time, timeSize, centre);
  if (date) {
    top += gap + spare;
    result.date = place(date, dateSize, centre);
  }
  return result;
}
