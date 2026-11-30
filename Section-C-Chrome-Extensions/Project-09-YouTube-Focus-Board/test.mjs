import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const YfbUtils = require("./utils.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.permissions.includes("storage"));

assert.equal(YfbUtils.formatTimestamp(760), "12:40");
assert.equal(YfbUtils.formatTimestamp(3665), "1:01:05");
assert.equal(YfbUtils.extractVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), "dQw4w9WgXcQ");
assert.equal(YfbUtils.isGateUnlocked(Date.now() + 60000), true);
assert.equal(YfbUtils.isGateUnlocked(Date.now() - 1000), false);

console.log("ALL PROJECT 09 YOUTUBE FOCUS BOARD TESTS PASSED!");
