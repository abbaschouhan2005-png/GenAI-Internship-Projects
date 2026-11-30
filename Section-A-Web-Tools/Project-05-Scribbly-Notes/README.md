# Project 05 · Scribbly Notes

> **Section:** `Section-A-Web-Tools` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Type plain notes and get realistic hand-drawn notebook pages, ready to save as PNGs or multi-page PDF completely offline.

---

## 🛠️ What Was Built

- [x] Live high-DPI canvas notebook preview (`1190 × 1684 px` A4 ratio).
- [x] **3 bundled local handwriting fonts** stored inside `fonts/` (`Caveat-Regular.ttf`, `PatrickHand-Regular.ttf`, `IndieFlower-Regular.ttf`).
- [x] **4 ink colours** (Blue Ballpoint, Black Gel Pen, Teal Fountain, Red Margin) and **3 paper styles** (Ruled Notebook with margin & punch holes, Grid/Graph Paper, Cream Dot-Grid).
- [x] **Natural deterministic variation:** seeded per-word y-jitter, micro-rotation, font-size variance, and spacing variance controlled by a slider.
- [x] **Clean multi-page pagination:** fixed 24-line notebook grid guarantees no line is ever sliced in half across pages.
- [x] **Offline PNG/ZIP & Multi-page PDF export** (using local `vendor/pdf-lib.min.js` and `vendor/jszip.min.js`) + Print support.

---

## ✅ Done When

- [x] A 3-page note splits cleanly with zero lines cut in half (tested via **Load 3-Page Sample** & `test.mjs`).
- [x] Fonts are stored inside `fonts/`, working 100% with Wi-Fi off.
- [x] Exported pages print cleanly on A4 paper.

---

## 🚀 How to Run

Open [index.html](./index.html) in any browser (or serve locally).  
*(Rule: For your own study notes only—never submit generated pages as handwritten schoolwork.)*

### Run Automated Tests
```powershell
npm test
```
