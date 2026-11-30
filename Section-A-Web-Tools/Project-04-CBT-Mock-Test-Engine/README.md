# Project 04 · CBT Mock Test Engine

> **Section:** `Section-A-Web-Tools` · **Difficulty:** `Tough` · **Status:** `✅ Built & Verified`

A real computer-based exam screen that runs any `.json` or `.csv` question file completely offline.

---

## 🛠️ What Was Built

- [x] **Load questions from file:** Supports `.json` and `.csv` question banks plus 2 built-in sample question banks (`samples/jee-15q.json` and `samples/cs-rapid-6q.json`) with zero code changes.
- [x] **Countdown timer with auto-submit:** Live countdown pill (turns urgent red under 60s) that automatically submits on `00:00`.
- [x] **Question palette:** 5-state NTA-style status indicators (`Answered`, `Visited`, `Marked`, `Answered + Marked`, `Not Visited`).
- [x] **Mark for review & subject tabs:** Switch directly between subject sections (`Physics`, `Chemistry`, `Mathematics`, etc.) with configurable positive and negative marking.
- [x] **Reload-safe persistence:** Every answer, review flag, current question index, per-question time spent, and remaining seconds persist in `localStorage` across refreshes.
- [x] **Detailed result page:** Total score, accuracy %, subject-wise table, average time per question, and full question-by-question review with explanations.

---

## ✅ Done When

- [x] A refresh mid-test loses nothing, including the timer.
- [x] Score matches hand calculation on 15 questions (`10×4 - 3×1 = 37`, verified in `test.mjs`).
- [x] A second question file (`samples/cs-rapid-6q.json` and CSV import) works with zero code changes.

---

## 🚀 How to Run

Open [index.html](./index.html) in any browser.

### Run Automated Tests
```powershell
npm test
```
