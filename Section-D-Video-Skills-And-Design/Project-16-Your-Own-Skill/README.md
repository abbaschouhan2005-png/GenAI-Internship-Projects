# Project 16 · Your Own Skill (`/viva`)

> **Section:** `Section-D-Video-Skills-And-Design` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Created a reusable `/viva` oral-examiner agent skill (`viva/SKILL.md`) that turns any study notes into an interactive 5-question viva, asking one question at a time and ending with a `Score: X/5` and exact revision pointers.

---

## 🛠️ What Was Built

- [x] **`viva/SKILL.md`:** Complete Agent Skill specification with crisp trigger `description`, 5-step question progression, partial-credit rubric, and scorecard template.
- [x] **3 Tested Inputs (`sample-inputs.md`):** Thermodynamics, Data Structures & Algorithms, and Computer Networks.
- [x] **With vs Without Skill Evaluation (`evaluation-report.md`):** Side-by-side comparison proving why structured pacing, examiner feedback, and revision pointers improve over unguided prompting.
- [x] **Workspace Skill Install:** Also mirrored at `.agents/skills/viva/SKILL.md` at the repo root so fresh agent sessions in this workspace detect `/viva` automatically.

---

## ✅ Done When

- [x] Starts cleanly in a fresh session (`SKILL.md` frontmatter validated by `test.mjs`).
- [x] Tested across 3 different inputs (`sample-inputs.md`).
- [x] Compared against running the same task without the skill (`evaluation-report.md`).
