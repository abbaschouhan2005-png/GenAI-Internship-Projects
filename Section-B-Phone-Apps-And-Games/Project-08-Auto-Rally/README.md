# Project 08 · Auto Rally

> **Section:** `Section-B-Phone-Apps-And-Games` · **Difficulty:** `Tough` · **Status:** `✅ Built & Verified`

A cute offline 3-lap auto-rickshaw racing game that installs onto phones as a PWA and works smoothly in flight mode with keyboard or multi-touch controls.

---

## 🛠️ What Was Built

- [x] **Driveable Auto-Rickshaw on a Looping Circuit:** Catmull-Rom closed circuit spline (`js/rally-core.js`) with curbs, dashed road markings, and animated Tuk-Tuk sprite.
- [x] **Keyboard & Touch Controls:** Arrow keys / `WASD` plus ergonomic multi-touch on-screen Left/Right + Gas/Brake buttons.
- [x] **Coins, Obstacles & Power-Ups:** Collectible gold coins, traffic cone obstacles (fair bounce + brief invulnerability blink), and ⚡ Nitro Chai speed boost.
- [x] **3 Laps with Checkpoint Timer:** 4-sector checkpoint verification prevents missed or double-counted laps.
- [x] **Saved Best Time:** Persisted in `localStorage` across phone/browser restarts.
- [x] **Offline Sound Effects + Mute:** Procedural Web Audio API sound effects (coin chime, nitro boost, crash thud, lap & checkered-flag fanfare) with a Mute toggle.
- [x] **Flight-Mode PWA (`sw.js` + `manifest.webmanifest`):** Installable on phones with zero internet needed.

---

## ✅ Done When

- [x] Full 3-lap race plays smoothly on mobile or desktop in flight mode.
- [x] Fair collision cooldowns & checkpoint-verified lap counting (`test.mjs`).
- [x] Best time persists across restarts (`localStorage`).

---

## 🚀 How to Play

Serve locally (`npx serve .` or `python -m http.server 4178`) or open `index.html`, then install on your phone via **Add to Home Screen** for flight-mode play.

### Run Automated Tests
```powershell
npm test
```
