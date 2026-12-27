import test from "node:test";
import assert from "node:assert/strict";
import { fitTablet, isTabletShape } from "../assets/js/fit.js";

const line = (width, above = 0.75, below = 0.25) => ({ width, above, below });
const wordSets = {
  "short words": { day: line(2.7), part: line(1.4), time: line(1.7, 0.71, 0), date: line(4.1) },
  "long words": { day: line(6.5), part: line(4.9), time: line(2.6, 0.71, 0), date: line(9.5) },
  "seconds and AM/PM": { day: line(3), part: line(2), time: line(5.2, 0.71, 0), date: line(6) },
  "no date": { day: line(3), part: line(2), time: line(2.6, 0.71, 0), date: null },
  "no part of the day": { day: line(5), part: null, time: line(2.6, 0.71, 0), date: line(8) }
};

for (const [name, words] of Object.entries(wordSets)) {
  for (const [width, height] of [[1024, 748], [1024, 768], [1180, 820], [1024, 700]]) {
    test(`everything fits without touching: ${name} at ${width}x${height}`, () => {
      const placed = fitTablet(words, width, height);
      const rows = ["day", "part", "time", "date"].filter((k) => words[k]).map((k) => {
        const { size, middle, baseline } = placed[k];
        const half = (words[k].width * size) / 2;
        assert.ok(middle - half >= 0 && middle + half <= width, `${k} is too wide`);
        return [baseline - words[k].above * size, baseline + words[k].below * size];
      });
      assert.ok(rows[0][0] >= height * 0.029 && rows[rows.length - 1][1] <= height * 0.971);
      for (let i = 1; i < rows.length; i++) assert.ok(rows[i][0] - rows[i - 1][1] >= height * 0.039);
      if (words.part) {
        const { size, middle } = placed.picture;
        const left = (k) => placed[k].middle - (words[k].width * placed[k].size) / 2;
        assert.ok(middle - size / 2 >= 0 && middle + size / 2 < Math.min(left("day"), left("part")));
        assert.ok(placed.picture.top + placed.picture.size <= rows[2][0]);
      } else assert.equal(placed.picture, undefined);
    });
  }
}

test("right-to-left languages have the picture on the right", () => {
  const { picture, day } = fitTablet(wordSets["short words"], 1024, 748, { rtl: true });
  assert.ok(picture.middle - picture.size / 2 > day.middle + 1.35 * day.size && picture.middle + picture.size / 2 <= 1024);
});

test("a margin keeps everything clear of the edges when an OLED clock moves", () => {
  const { day, date } = fitTablet(wordSets["long words"], 1024, 748, { margin: 10 });
  assert.ok(day.baseline - 0.75 * day.size >= 30 && date.baseline + 0.25 * date.size <= 718);
});

test("only screens shaped like an iPad on its side use this layout", () => {
  for (const [w, h] of [[1024, 748], [1024, 768], [1024, 698], [1194, 814]]) assert.ok(isTabletShape(w, h), `${w}x${h}`);
  for (const [w, h] of [[768, 1004], [390, 844], [844, 390], [1920, 1080], [1280, 800]]) assert.ok(!isTabletShape(w, h), `${w}x${h}`);
});
