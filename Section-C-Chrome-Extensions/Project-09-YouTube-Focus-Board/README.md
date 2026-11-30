# Project 09 · YouTube Focus Board

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

YouTube with distractions gone—plus a Study List, timestamped clickable notes, daily time tracker, and a 60-minute `"Why are you here?"` gate.

---

## 🛠️ What Was Built

- [x] **Distraction Switches:** Toggle Shorts, Recommendations, and Comments independently via CSS root attributes (`focus.css` + `content.js`).
- [x] **SPA Navigation Safe:** Uses `yt-navigate-finish`, `popstate`, and `MutationObserver` so hiding & gate rules keep working across video transitions without reload.
- [x] **Study List & Timestamped Notes:** Save current YouTube videos, check them off, pin notes to `video.currentTime`, and click any note to jump straight to that timestamp.
- [x] **Daily Time Tracker & 60-Min Gate:** Tracks active time today and locks YouTube behind a `"Why are you here?"` intention prompt.
- [x] **Persisted Across Chrome Restarts:** Uses `chrome.storage.local`.

---

## ✅ Done When

- [x] Keeps working across YouTube video navigation without page reload.
- [x] Clicking a note seeks the video player to the exact timestamp.
- [x] Settings, study list, notes, and timer survive Chrome restart.
- [x] Clear friend-ready install guide below + MV3 automated tests (`test.mjs`).

---

## 🚀 How to Install in Chrome

1. Open `chrome://extensions` in Google Chrome.
2. Turn ON **Developer mode** (top right).
3. Click **Load unpacked** and select this folder (`Project-09-YouTube-Focus-Board`).
4. Open YouTube—enter your study goal in the gate, and pin the extension icon to manage switches, Study List, and timestamped notes!
