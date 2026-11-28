# Project 02 · Form Photo Fixer

> **Section:** `Section-A-Web-Tools` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

Get a photo and signature ready for exam and job application forms in one step, 100% offline in your browser.

---

## 🛠️ What Was Built

- [x] Upload both a photo and a signature (plus built-in **Load Sample Phone Photo** 3000×4000 offline generator).
- [x] 4 real Indian exam form presets (**SSC**, **NTA JEE/NEET**, **GATE/JAM**, **UPSC**) with exact pixel/cm dimensions and KB limits.
- [x] Interactive crop & pan canvas with dashed face/shoulders oval guide (photo) and baseline guide + optional high-contrast ink cleanup (signature).
- [x] Binary-search JPEG quality & scale compression targeting **just under the KB limit** with a live KB meter.
- [x] **+ Custom Preset** builder saved persistently in `localStorage`.
- [x] Download Photo, Signature, or both files in one click.

---

## 📋 Official Form Rules Reference

1. **SSC (CGL / CHSL / GD)** — Official portal: `https://ssc.gov.in/`  
   Photo: `3.5 × 4.5 cm` (`413 × 531 px`), `20–50 KB` · Signature: `4.0 × 2.0 cm` (`472 × 236 px`), `10–20 KB`
2. **NTA (JEE Main / NEET UG / CUET)** — Official portal: `https://exams.nta.ac.in/`  
   Photo: `3.5 × 4.5 cm` (`413 × 531 px`), `10–200 KB` · Signature: `3.5 × 1.5 cm` (`413 × 177 px`), `4–30 KB`
3. **GATE / JAM (IITs)** — Official portal: `https://gate2025.iitr.ac.in/`  
   Photo: `3.5 × 4.5 cm` (`480 × 640 px`), `5–200 KB` · Signature: `4.5 × 1.5 cm` (`480 × 160 px`), `5–200 KB`
4. **UPSC (CSE / NDA / CDS)** — Official portal: `https://upsconline.nic.in/`  
   Photo: `550 × 550 px`, `20–300 KB` · Signature: `550 × 300 px`, `20–300 KB`

---

## ✅ Done When

- [x] Output meets the rules of 3+ real forms (linked above).
- [x] Your computer's file details confirm the size in KB.
- [x] A large phone photo works with Wi-Fi off (100% client-side Canvas).

---

## 🚀 How to Run

Open [index.html](./index.html) directly in Chrome/Edge (works offline on `file://` or any local static server).

### Run Automated Tests
```powershell
npm test
```
