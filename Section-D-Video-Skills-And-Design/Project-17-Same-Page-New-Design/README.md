# Project 17 · Same Page, New Design

> **Section:** `Section-D-Video-Skills-And-Design` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Built a plain unstyled college fest landing page (`before.html`), ran a structured design critique, and redesigned it (`after.html`) while keeping **every visible word 100% identical**.

---

## 🛠️ What Was Built

- [x] **[before.html](./before.html):** Plain functional page for **TECHNOVA 2026** with generic browser boxes and default blue links.
- [x] **[after.html](./after.html):** Full visual redesign preserving the exact word-for-word copy.
- [x] **Automated Word-Match Verification (`test.mjs`):** Strips HTML/CSS and asserts `words(before.html) === words(after.html)`.

---

## 🎨 3+ Key Design Changes & Why Each Helps

1. **Typographic Scale & Visual Hierarchy (`clamp(2.1rem, 5vw, 3.4rem)` hero heading + gradient hero card):**  
   In `before.html`, the event name, subtitle, and tags blend into a flat white box. Scaling `TECHNOVA 2026` and framing it in a deep indigo/purple gradient hero establishes immediate focal priority in under 1 second.
2. **High-Contrast Primary CTA (`#f59e0b` amber button on `#312e81` indigo + focus ring):**  
   Replaces the small flat `#0066cc` link with a tactile, accessible pill-rounded CTA button (`hover`/`focus-visible` states) that stands out cleanly against the dark hero and footer.
3. **3-Column Responsive Card Grid (`grid-template-columns: repeat(3, 1fr)` collapsing to `1fr` under `780px`):**  
   Turns the plain bulleted list of tracks into scannable, top-accented track cards on desktop that stack cleanly onto any phone screen without horizontal overflow.

---

## ✅ Done When

- [x] Both `before.html` and `after.html` exist.
- [x] Visible words in both files match 100% (`node test.mjs`).
- [x] Redesign is responsive on phones (`@media (max-width: 780px)`).
- [x] 3 concrete design changes documented above.
