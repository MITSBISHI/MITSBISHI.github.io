import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { ENGLISH } from "../assets/js/english.js";
import { LANGUAGES } from "../assets/js/i18n.js";
import { COUNTRY_CODES } from "../assets/js/place.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const FILES = vm.runInNewContext(`${read("sw.js")}\nFILES`, {
  URL, self: { location: "https://example.test/sw.js", addEventListener() {} }
});

test("the offline list holds every file the clock uses, and nothing missing", () => {
  for (const file of FILES) assert.ok(existsSync(new URL(file, root)), `${file} does not exist`);
  const needed = [
    ...["assets/js", "assets/css", "assets/fonts", "assets/icons"].flatMap((dir) => readdirSync(new URL(dir, root)).map((f) => `${dir}/${f}`)),
    ...LANGUAGES.filter((code) => code !== "en").map((code) => `config/languages/${code}.json`)
  ];
  for (const file of needed) assert.ok(FILES.includes(file), `${file} is not in the list in sw.js`);
});

test("no code calls another website", () => {
  for (const file of FILES.filter((f) => /\.(js|css|json)$/.test(f))) {
    assert.doesNotMatch(read(file), /https?:\/\//, file);
  }
});

test("both pages block outside connections", () => {
  for (const page of ["index.html", "privacy.html"]) {
    const policy = read(page).match(/Content-Security-Policy" content="([^"]+)"/)[1];
    assert.match(policy, /default-src 'none'/);
    assert.doesNotMatch(policy, /https?:|\*|unsafe/);
  }
});

test("every font is used, and has its copyright line beside the licence", () => {
  const css = read("assets/css/styles.css");
  const licence = read("assets/fonts/OFL.txt");
  assert.match(licence, /SIL OPEN FONT LICENSE Version 1\.1/);
  for (const font of readdirSync(new URL("assets/fonts", root)).filter((f) => f.endsWith(".woff2"))) {
    assert.ok(css.includes(`../fonts/${font}`), `${font} is not used`);
    assert.match(licence, new RegExp(`${font}\\n  Copyright `), `${font} has no copyright line`);
  }
});

test("the large layouts have a font chosen for every language", () => {
  const css = read("assets/css/styles.css");
  for (const code of LANGUAGES.filter((c) => c !== "en")) assert.ok(css.includes(`:lang(${code})`), code);
});

test("every label on the page has English text", () => {
  for (const [, key] of read("index.html").matchAll(/data-(?:text|label)="([^"]+)"/g)) {
    assert.ok(ENGLISH[key], `${key} is missing from english.js`);
  }
});

test("every country has an English name for browsers without their own", () => {
  const names = JSON.parse(read("config/country_names.json"));
  for (const code of COUNTRY_CODES) assert.ok(names[code], code);
});

// Old iPads stop at Safari 12. Anything newer needs a fallback, like those in sheets.js.
test("the code avoids common features that Safari 12 does not have", () => {
  const tooNew = {
    js: /\?\.(?!\d)|\?\?|^await |Object\.hasOwn|\.replaceChildren\(|\.replaceAll\(|\.at\(/m,
    css: /\bclamp\(|\binset(-\w+)*:|:is\(|:where\(|:has\(|@layer/
  };
  for (const file of FILES.filter((f) => /\.(js|css)$/.test(f))) assert.doesNotMatch(read(file), tooNew[file.split(".").pop()], file);
});
