import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const CbtCore = require("./js/cbt-core.js");

const jeeRaw = JSON.parse(fs.readFileSync("./samples/jee-15q.json", "utf8"));
const csRaw = JSON.parse(fs.readFileSync("./samples/cs-rapid-6q.json", "utf8"));

const jee = CbtCore.normalizeExam(jeeRaw);
assert.equal(jee.questions.length, 15);
assert.deepEqual(jee.subjects, ["Physics", "Chemistry", "Mathematics"]);

// Hand-verified 15-question scoring: 10 right (+40), 3 wrong (-3), 2 skipped (0) => 37
const answers = {};
for (let i = 0; i < 10; i++) answers[i] = jee.questions[i].answerIndex;
for (let i = 10; i < 13; i++) answers[i] = (jee.questions[i].answerIndex + 1) % 4;
const report = CbtCore.evaluateExam(jee, {
  answers,
  marked: { 13: true },
  visited: { 0: true, 13: true },
  timeSpentSec: { 0: 12, 1: 18, 2: 15 },
});
assert.equal(report.totalScore, 37);
assert.equal(report.correct, 10);
assert.equal(report.wrong, 3);
assert.equal(report.unattempted, 2);
assert.equal(report.accuracyPct, 76.9);

// Verify second question file loads cleanly with different marking scheme (+2 / -0.5)
const cs = CbtCore.normalizeExam(csRaw);
assert.equal(cs.questions.length, 6);
const csReport = CbtCore.evaluateExam(cs, {
  answers: { 0: 1, 1: 0 }, // 1 right (+2), 1 wrong (-0.5) => 1.5
  timeSpentSec: { 0: 5, 1: 10 },
});
assert.equal(csReport.totalScore, 1.5);

// Verify CSV import works too
const csvExam = CbtCore.parseCsvQuestions(
  `id,subject,prompt,optionA,optionB,optionC,optionD,answer,positive,negative\nQ1,Math,"2+2=?",3,4,5,6,B,4,1`
);
assert.equal(csvExam.questions[0].answerIndex, 1);

console.log("ALL PROJECT 04 CBT MOCK TEST ENGINE TESTS PASSED!");
