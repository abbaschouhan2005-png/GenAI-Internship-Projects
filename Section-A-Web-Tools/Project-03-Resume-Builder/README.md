# Project 03 · Resume Builder

> **Section:** `Section-A-Web-Tools` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Fill in a form and watch a clean A4 resume build itself. Your data stays on your device.

---

## 🛠️ What Was Built

- [x] Live **A4 (`210 × 297 mm`)** preview with visual Page-1 boundary guide and clean multi-page print pagination (`break-inside: avoid` on entries).
- [x] **3 truly distinct templates:** `Modern Two-Column` (dark sidebar), `Classic Executive` (centered serif), and `Minimal Tech Grid` (teal accent + monospace section tags).
- [x] **Drag-and-drop section reordering** (plus ↑/↓ buttons).
- [x] **Export PDF** using native `@media print` (`@page { size: A4; margin: 0; }`) so all exported PDF text stays selectable and searchable.
- [x] **Save Data (`.json`) & Load Data** restoring all profile fields, entries, template choice, and section order (plus `localStorage` auto-save and a **Load 2-Page Sample** button).

---

## ✅ Done When

- [x] A long resume breaks cleanly across 2 pages.
- [x] The text in the PDF can be selected and copied (vector text via browser Print-to-PDF).
- [x] Loading the saved `.json` file restores everything.
- [x] Works 100% with Wi-Fi off (zero external fonts/CDNs).

---

## 🚀 How to Run

Open [index.html](./index.html) in any browser and click **Export PDF** → **Save as PDF** (enable *Background graphics* for the Modern dark sidebar).

### Run Automated Tests
```powershell
npm test
```
