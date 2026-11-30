# Project 10 · Job Clipper

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

One-click job & internship clipper Chrome extension with editable fields, drag-and-drop Kanban board, deadline notifications, search, and CSV export.

---

## 🛠️ What Was Built

- [x] **One-Click Page Extraction (`popup.js`):** Extracts Role, Company, Link, and Deadline via JSON-LD `JobPosting` schema plus selectors for LinkedIn, Internshala, Greenhouse, Lever, and generic sites.
- [x] **Fully Editable Fields:** Edit every field in the popup before adding or directly on any card on the board.
- [x] **4-Column Drag-and-Drop Board (`board.html`):** `Saved`, `Applied`, `Interview`, and `Result` columns persisted in `chrome.storage.local`.
- [x] **Deadline Reminders (`background.js`):** Hourly `chrome.alarms` check + `chrome.notifications` alerts within 48 hours of any active deadline (plus manual **Check Reminders** button).
- [x] **Search & RFC-4180 CSV Export:** Live filter across role/company/notes + spreadsheet-ready `.csv` download.

---

## ✅ Done When

- [x] Works across 3+ job portals (JSON-LD + LinkedIn/Internshala/Greenhouse/Lever + manual edit fallback).
- [x] Manual typing works when auto-detection isn't available.
- [x] Deadline reminder fires via `chrome.notifications`.
- [x] CSV properly escapes commas/quotes for Excel and Google Sheets (`test.mjs`).

---

## 🚀 How to Install in Chrome

1. Go to `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `Project-10-Job-Clipper`.
3. Visit any job post, click the extension icon to save, and manage applications on the full Kanban Board.
