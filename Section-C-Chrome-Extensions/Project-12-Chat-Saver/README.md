# Project 12 · Chat Saver

> **Section:** `Section-C-Chrome-Extensions` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Save any AI chat (ChatGPT, Claude, or Gemini) as a clean Markdown `.md` or printable PDF in one click—100% offline with zero server uploads.

---

## 🛠️ What Was Built

- [x] **Multi-Site AI Chat Extractors (`popup.js`):** Supports ChatGPT (`chatgpt.com`), Claude (`claude.ai`), and Gemini (`gemini.google.com`) plus a generic fallback.
- [x] **Full Chat or Selective Export:** Interactive message checkboxes let you save the entire conversation or only checked turns.
- [x] **Rich Formatting Preservation:** Converts headings, nested/ordered lists, Markdown tables, blockquotes, and fenced code blocks with language tags cleanly.
- [x] **Dual Export (Markdown & PDF):** `.md` file download + styled print-to-PDF viewer keeping code blocks and tables crisp.
- [x] **Automatic Title Filename:** Sanitizes the chat title into a clean filename.

---

## ✅ Done When

- [x] Preserves 50+ messages, code blocks, and Markdown tables (`test.mjs`).
- [x] Supports 3 AI chat platforms (ChatGPT, Claude, Gemini).
- [x] Sends nothing to any server.

---

## 🚀 How to Install in Chrome

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `Project-12-Chat-Saver`.
3. Open a conversation on ChatGPT, Claude, or Gemini and click **Save as PDF** or **Save as Markdown**.
