import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ScribblyCore = require("./js/scribbly-core.js");

// Verify bundled local fonts exist and are non-empty TTF files
for (const fontFile of ["Caveat-Regular.ttf", "PatrickHand-Regular.ttf", "IndieFlower-Regular.ttf"]) {
  const stat = fs.statSync(`./fonts/${fontFile}`);
  assert.ok(stat.size > 50000, `Expected ${fontFile} to be a valid local font`);
}

// Verify 3+ page pagination splits cleanly with <= 24 lines per page
const pages = ScribblyCore.paginateText(
  ScribblyCore.SAMPLE_3PAGE_NOTES,
  960,
  (s) => s.length * 16,
  24
);
assert.ok(pages.length >= 3, `Expected >= 3 pages for sample notes, got ${pages.length}`);
assert.ok(pages.every((p) => p.length <= 24 && p.length > 0));

// Verify deterministic jitter
const j1 = ScribblyCore.wordJitter(0, 2, 3, 1.0);
const j2 = ScribblyCore.wordJitter(0, 2, 3, 1.0);
assert.deepEqual(j1, j2, "Word jitter should be deterministic");

console.log("ALL PROJECT 05 SCRIBBLY NOTES TESTS PASSED!");
