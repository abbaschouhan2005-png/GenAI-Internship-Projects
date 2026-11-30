import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const StyleSpyCore = require("./stylespy-core.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);

assert.equal(StyleSpyCore.rgbToHex("rgb(124, 58, 237)"), "#7c3aed");
assert.equal(StyleSpyCore.rgbToHex("rgba(0, 0, 0, 0)"), null);

const css = StyleSpyCore.exportKitAsCss({
  name: "Demo",
  colors: [{ hex: "#ffffff" }, { hex: "#111827" }, { hex: "#7c3aed" }],
  fonts: [{ family: "Inter", weight: "700", size: "32px" }, { family: "Lora", weight: "400", size: "16px" }],
});
assert.ok(css.includes("--color-1: #ffffff;"));
assert.ok(css.includes("--font-heading: Inter;"));
assert.ok(css.includes("--font-body: Lora;"));

console.log("ALL PROJECT 13 STYLE SPY TESTS PASSED!");
