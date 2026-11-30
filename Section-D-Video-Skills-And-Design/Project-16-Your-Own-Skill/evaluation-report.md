# Evaluation Report — With `/viva` Skill vs Without Skill

Tested across 3 distinct subjects (Thermodynamics, Data Structures, Computer Networks) in fresh sessions.

| Criterion | Without Skill (Plain Prompt) | With `/viva` Skill |
| :--- | :--- | :--- |
| **Question Pacing** | Dumps 5–10 questions all at once like a worksheet, spoiling the interactive recall test. | Enforces **strictly 1 question at a time**, waiting for the student's answer before continuing. |
| **Examiner Feedback** | Gives generic "Good job!" or overly long textbook essays. | Gives crisp 1–2 sentence `Correct` / `Partly` / `Incorrect` examiner probes that pinpoint missing reasoning. |
| **Difficulty Curve** | Random mix of trivia definitions. | Structured 5-step arc: Definition → Mechanism → Edge Case → Applied Check → Synthesis. |
| **Actionable Ending** | No consistent numeric score or revision pointer. | Always outputs `Score: X/5` plus exact **Revise** page/section targets. |

## Fresh-Session Verification
- Skill manifest frontmatter (`name: viva`, `description: ...`) validated in `test.mjs`.
- Copied into `.agents/skills/viva/SKILL.md` so any fresh session opened in this workspace discovers `/viva` automatically.
