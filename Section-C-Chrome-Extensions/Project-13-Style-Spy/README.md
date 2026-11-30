# Project 13 · Style Spy

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Click any website to grab its ranked colour palette and typography, copy values in one click, save named kits across Chrome restarts, and export CSS variables.

---

## 🛠️ What Was Built

- [x] **Ranked Colour Extractor:** Reads `getComputedStyle` across visible elements, weights by bounding area & text usage, and displays top `#hex` swatches.
- [x] **Typography Inspector:** Shows font family, weight, and size ranked by usage.
- [x] **Click Anything to Copy:** Click any swatch or font row to copy immediately.
- [x] **Named Style Kits (`chrome.storage.local`):** Save and reload kits across Chrome restarts.
- [x] **Export as CSS Variables:** Copies ready-to-paste `:root { --color-1: ...; --font-heading: ...; }` variables.

---

## ✅ Done When

- [x] Extracts colours & fonts cleanly from websites (`test.mjs` verifies RGB→Hex & CSS export).
- [x] Saved kits survive Chrome restarts (`chrome.storage.local`).
- [x] Pasting the exported CSS kit into a plain HTML page applies the palette & fonts immediately.

---

## 🚀 How to Install in Chrome

1. Open `chrome://extensions` and turn ON **Developer mode**.
2. Click **Load unpacked** and select `Project-13-Style-Spy`.
3. Click the extension on any website to inspect colours, fonts, and copy CSS variables!
