import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ResumeCore = require("./js/resume-core.js");

const longResume = ResumeCore.createLongSampleResume();
assert.ok(longResume.experience.length >= 3, "Long sample should span 2 pages");
assert.ok(longResume.projects.length >= 5);

const reordered = ResumeCore.reorderSectionList(longResume.sectionOrder, 0, 3);
assert.equal(reordered[3], longResume.sectionOrder[0]);
assert.equal(reordered.length, ResumeCore.DEFAULT_ORDER.length);

longResume.template = "classic";
longResume.sectionOrder = reordered;

const json = ResumeCore.serializeResume(longResume);
const restored = ResumeCore.parseResumeJson(json);
assert.equal(restored.template, "classic");
assert.deepEqual(restored.sectionOrder, reordered);
assert.equal(restored.profile.fullName, longResume.profile.fullName);
assert.equal(restored.projects.length, longResume.projects.length);

console.log("ALL PROJECT 03 RESUME BUILDER TESTS PASSED!");
