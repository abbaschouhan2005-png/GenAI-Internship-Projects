import assert from "node:assert/strict";
import fs from "node:fs";

function extractVisibleWords(html) {
  const withoutHead = html
    .replace(/<head[\s\S]*?<\/head>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return withoutHead;
}

const beforeHtml = fs.readFileSync("./before.html", "utf8");
const afterHtml = fs.readFileSync("./after.html", "utf8");

const beforeWords = extractVisibleWords(beforeHtml);
const afterWords = extractVisibleWords(afterHtml);

assert.equal(afterWords, beforeWords, "Visible words in before.html and after.html must match word-for-word!");
assert.ok(afterHtml.includes('name="viewport"'), "after.html must include mobile viewport tag");
assert.ok(afterHtml.includes("@media (max-width:"), "after.html must include responsive phone breakpoint");

console.log("Matched words:", afterWords);
console.log("ALL PROJECT 17 SAME PAGE NEW DESIGN TESTS PASSED!");
