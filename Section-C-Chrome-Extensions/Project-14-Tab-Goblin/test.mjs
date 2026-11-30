import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const GoblinCore = require("./goblin-core.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.permissions.includes("tabs"));

assert.equal(GoblinCore.getGoblinMood(47, 31).label, "goblin is full");
assert.equal(GoblinCore.getGoblinMood(30, 0).label, "goblin is hungry!");

const now = Date.now();
assert.equal(GoblinCore.formatIdleAge(now - 3 * 86400 * 1000, now), "3 days old");

assert.equal(GoblinCore.isProtectedTab({ id: 1, active: false, pinned: false, audible: false, discarded: false, url: "https://example.com" }, ["https://example.com"]), true);
assert.equal(GoblinCore.isProtectedTab({ id: 2, active: false, pinned: false, audible: false, discarded: false, url: "https://example.com/2" }, ["https://example.com"]), false);

const sorted = GoblinCore.sortTabsOldestFirst([
  { id: 1, lastAccessed: 300 },
  { id: 2, lastAccessed: 100 },
  { id: 3, lastAccessed: 200 },
]);
assert.deepEqual(sorted.map((t) => t.id), [2, 3, 1]);

console.log("ALL PROJECT 14 TAB GOBLIN TESTS PASSED!");
