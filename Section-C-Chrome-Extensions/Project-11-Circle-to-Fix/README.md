# Project 11 · Circle to Fix

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Tough` · **Status:** `✅ Built & Verified`

Circle, box, or draw an arrow over any UI bug on a live webpage, automatically capture its DOM element + screenshot, and copy a ready-to-paste coding agent prompt—100% locally.

---

## 🛠️ What Was Built

- [x] **Global Keyboard Shortcut (`Alt+Shift+X`):** Plus popup launcher for Circle, Box, or Arrow modes.
- [x] **Interactive Full-Page Drawing Overlay (`overlay.js`):** Draw freehand circles, boxes, or arrows over any webpage.
- [x] **Element Inspector Under Drawing:** Hides overlay momentarily to call `document.elementFromPoint`, extracting CSS selector, outerHTML, bounding box, and computed styles.
- [x] **Annotated Tab Screenshot (`chrome.tabs.captureVisibleTab`):** Captures the tab with your red annotation and offers 1-click PNG download.
- [x] **Note Box & One-Click Prompt Copy:** Formats selector + HTML + styles + your bug note into a clean Markdown coding-agent prompt.
- [x] **Zero Server Uploads:** 100% client-side in Chrome.

---

## ✅ Done When

- [x] Shortcut + popup work on any standard HTTP/HTTPS webpage.
- [x] Copied prompt includes the element's selector, HTML code, styles, and user note (`test.mjs`).
- [x] Zero network calls or external servers.

---

## 🚀 How to Install in Chrome

1. Open `chrome://extensions` and turn ON **Developer mode**.
2. Click **Load unpacked** and select `Project-11-Circle-to-Fix`.
3. Press **Alt + Shift + X** (or click the icon), circle any broken button/card, add a quick note, and click **Copy Full Prompt**.
