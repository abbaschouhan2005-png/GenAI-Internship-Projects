# Project 14 · Tab Goblin

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

A mood-reactive tab manager extension that puts ignored tabs to sleep with Chrome's native `chrome.tabs.discard`, protects half-filled forms & Keep lists, and saves/restores sessions.

---

## 🛠️ What Was Built

- [x] **Mood-Reactive Goblin (`popup.js`):** Dynamic SVG goblin avatar + status (`napping`, `hungry!`, `content`, `full`) reacting to open vs asleep tab counts.
- [x] **Sorted Idle List:** Lists open tabs oldest-accessed first (`3 days old`, `4h old`, etc.) with click-to-focus.
- [x] **Safe Tab Sleeping (`chrome.tabs.discard`):** Frees RAM without closing tabs—and checks DOM forms (`hasUnsavedFormInPage`) so half-filled forms are never discarded.
- [x] **Keep List (`chrome.storage.local`):** Pin/Keep tabs so the goblin never touches them.
- [x] **Session Save & Restore:** Save current tabs as a session and restore them after Chrome restarts.

---

## ✅ Done When

- [x] Handles 30+ open tabs cleanly and sorts oldest first (`test.mjs`).
- [x] Protects Keep-listed, pinned, active, audible, and dirty-form tabs before discarding.
- [x] Saved sessions & Keep list survive Chrome restarts (`chrome.storage.local`).
- [x] Discarded tabs wake natively when clicked.

---

## 🚀 How to Install in Chrome

1. Open `chrome://extensions` and turn ON **Developer mode**.
2. Click **Load unpacked** and select `Project-14-Tab-Goblin`.
3. Click **Feed the goblin** to sleep ignored tabs without losing anything!
