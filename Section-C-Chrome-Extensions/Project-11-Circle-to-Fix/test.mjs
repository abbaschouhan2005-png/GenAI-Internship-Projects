import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const CtfCore = require("./ctf-core.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.commands["start-circle-to-fix"]);

const sel = CtfCore.buildCssSelector({ tagName: "BUTTON", id: "", classes: ["buy", "primary"] });
assert.equal(sel, "button.buy.primary");

const prompt = CtfCore.formatCodingAgentPrompt({
  url: "https://my-project.app/pricing",
  viewport: { width: 390, height: 844 },
  selector: sel,
  outerHtml: '<button class="buy primary">Buy ₹299</button>',
  styles: { display: "inline-flex", fontSize: "14px", color: "rgb(0,0,0)", backgroundColor: "rgb(255,255,255)", width: 64, height: 32 },
  note: "text overflows on phone",
});
assert.ok(prompt.includes("button.buy.primary"));
assert.ok(prompt.includes("text overflows on phone"));
assert.ok(prompt.includes("<button class=\"buy primary\">"));

console.log("ALL PROJECT 11 CIRCLE TO FIX TESTS PASSED!");
