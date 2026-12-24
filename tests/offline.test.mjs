import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import vm from "node:vm";
import { ENGLISH } from "../assets/js/english.js";
import { LANGUAGES } from "../assets/js/i18n.js";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const FILES = vm.runInNewContext(`${read("sw.js")}\nFILES`, {
  URL, self: { location: "https://example.test/sw.js", addEventListener() {} }
});

test("the offline list holds every file the clock uses, and nothing missing", () => {
  for (const file of FILES) assert.ok(existsSync(new URL(file, root)), `${file} does not exist`);
  const needed = [
    ...["assets/js", "assets/css", "assets/icons"].flatMap((dir) => readdirSync(new URL(dir, root)).map((f) => `${dir}/${f}`)),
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

test("every label on the page has English text", () => {
  for (const [, key] of read("index.html").matchAll(/data-(?:text|label)="([^"]+)"/g)) {
    assert.ok(ENGLISH[key], `${key} is missing from english.js`);
  }
});
