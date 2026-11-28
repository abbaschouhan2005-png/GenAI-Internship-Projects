import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const FixerCore = require("./js/fixer-core.js");

async function runTests() {
  assert.ok(FixerCore.BUILTIN_PRESETS.length >= 4, "Should have at least 3 built-in form presets");

  // Test cm -> px conversion at 300 DPI (3.5 x 4.5 cm)
  assert.equal(FixerCore.cmToPx(3.5, 300), 413);
  assert.equal(FixerCore.cmToPx(4.5, 300), 531);

  // Test binary-search KB targeting: simulate size monotonic with quality & scale
  const mockEncode = async (quality, scale) => {
    const fakeSize = Math.round((15 + quality * 90) * scale * 1024);
    return { bytes: new Uint8Array(fakeSize) };
  };

  const sscPhoto = FixerCore.BUILTIN_PRESETS[0].photo; // 20..50 KB
  const res = await FixerCore.compressToTargetKb(mockEncode, sscPhoto.minKb, sscPhoto.maxKb);
  const resKb = res.size / 1024;
  assert.ok(resKb <= sscPhoto.maxKb, `Expected <= ${sscPhoto.maxKb} KB, got ${resKb}`);
  assert.ok(resKb >= sscPhoto.minKb, `Expected >= ${sscPhoto.minKb} KB, got ${resKb}`);
  assert.ok(resKb > 45, `Expected compression close to 50 KB limit, got ${resKb}`);

  // Test crop rectangle clamping on huge 4000x3000 phone photo
  const rect = FixerCore.computeCropRect(4000, 3000, 413, 531, 1.5, 0.5, -0.5);
  assert.ok(rect.sx >= 0 && rect.sy >= 0);
  assert.ok(rect.sx + rect.sw <= 4000.01 && rect.sy + rect.sh <= 3000.01);

  console.log("ALL PROJECT 02 FORM PHOTO FIXER TESTS PASSED!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
