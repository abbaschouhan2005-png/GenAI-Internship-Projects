import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ClipperCore = require("./clipper-core.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);
assert.ok(manifest.permissions.includes("alarms"));
assert.ok(manifest.permissions.includes("notifications"));

const sampleJobs = [
  { role: "Data Analyst, Intern", company: "Nova Labs", stage: "Saved", deadline: "2026-12-01", link: "https://example.com/1", notes: "SQL + Python" },
  { role: "SWE Intern", company: "Acme", stage: "Interview", deadline: "2026-12-10", link: "https://example.com/2", notes: "" },
];

const filtered = ClipperCore.filterJobs(sampleJobs, "nova");
assert.equal(filtered.length, 1);

const csv = ClipperCore.exportJobsCsv(sampleJobs);
assert.ok(csv.includes('"Data Analyst, Intern"'), "CSV should escape commas cleanly");
assert.ok(csv.startsWith("Role,Company,Stage,Deadline,Link,Notes,Saved At"));

const now = Date.parse("2026-11-30T10:00:00Z");
assert.equal(ClipperCore.isDeadlineWithinHours("2026-12-01", 48, now), true);
assert.equal(ClipperCore.isDeadlineWithinHours("2026-12-10", 48, now), false);

console.log("ALL PROJECT 10 JOB CLIPPER TESTS PASSED!");
