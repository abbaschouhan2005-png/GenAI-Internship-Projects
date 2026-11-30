# Project 07 · Bill Book

> **Section:** `Section-B-Phone-Apps-And-Games` · **Difficulty:** `Medium` · **Status:** `✅ Built & Verified`

An installable offline shop billing app (PWA) that generates exact UPI QR codes, shares thermal receipt images on WhatsApp, and tracks daily sales in flight mode.

---

## 🛠️ What Was Built

- [x] **Shop Profile & Item Catalog:** Edit shop name, UPI ID, phone, and quick-tap items with unit prices (`localStorage`).
- [x] **Bills with Quantity, Discount & Tax:** Add quick-tap or custom items, adjust quantities, apply percentage discounts and GST/tax, with exact 2-decimal rounding.
- [x] **100% Offline UPI QR Code (`js/qr-encoder.js`):** Pure-JS ISO/IEC 18004 QR Code matrix encoder with Reed-Solomon ECC generating standard `upi://pay?pa=...&am=...&cu=INR` codes scannable by GPay, PhonePe, Paytm, and BHIM.
- [x] **Share Bill as Image on WhatsApp:** Renders a clean receipt PNG (shop header, items, total, and embedded UPI QR) and shares via the phone's native Share Sheet (`navigator.share`) or downloads PNG.
- [x] **Bill History & Daily Total:** Offline saved bill log and Today's Total Sales counter.
- [x] **Installable Offline PWA (`manifest.webmanifest` + `sw.js`):** Works in Flight Mode and installs to Android/iOS home screens.

---

## ✅ Done When

- [x] Totals match hand calculations across 5 test bills (`test.mjs`).
- [x] Works in flight mode and old bills stay saved (`sw.js` + `localStorage`).
- [x] Generates valid NPCI `upi://pay` QR matrix for the exact bill total.
- [x] Installable directly on a real phone via Chrome/Safari "Add to Home Screen" / Install App.

---

## 🚀 How to Run & Install on Phone

Serve locally (`npx serve .` or `python -m http.server 4177`) or open via HTTPS/localhost and tap **Install App / Add to Home Screen** on your phone.

### Run Automated Tests
```powershell
npm test
```
