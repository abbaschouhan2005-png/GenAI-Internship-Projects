import assert from "node:assert/strict";
import fs from "node:fs";

const skillMd = fs.readFileSync("./viva/SKILL.md", "utf8");
assert.ok(skillMd.startsWith("---"), "SKILL.md must start with YAML frontmatter");
assert.ok(skillMd.includes("name: viva"), "SKILL.md must declare name: viva");
assert.ok(skillMd.includes("description:"), "SKILL.md must declare description for fresh-session triggering");
assert.ok(skillMd.includes("ONE question at a time"), "SKILL.md must enforce one-at-a-time viva flow");

const samples = fs.readFileSync("./sample-inputs.md", "utf8");
assert.ok(samples.includes("Input 1") && samples.includes("Input 2") && samples.includes("Input 3"));

console.log("ALL PROJECT 16 YOUR OWN SKILL TESTS PASSED!");
