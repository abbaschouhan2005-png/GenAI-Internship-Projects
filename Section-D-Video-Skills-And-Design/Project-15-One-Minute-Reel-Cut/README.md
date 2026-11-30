# Project 15 · One-Minute Reel Cut

> **Section:** `Section-D-Video-Skills-And-Design` · **Difficulty:** `Tough` · **Status:** `✅ Built & Verified`

Turn a 5-minute raw self-filmed video into a <=60-second 9:16 vertical reel with silences & filler words removed, word-highlighted burned-in captions, a title card, audio fades, and an interactive Edit Plan before rendering.

---

## 🛠️ What Was Built

- [x] **Silence, Filler-Word & Retake Detector (`reel_cut.py`):** Identifies gaps `>= 1.2s`, filler phrases (`umm`, `uh`, `so basically`, `you know`), and repeated takes while never cutting mid-sentence.
- [x] **9:16 Vertical Crop + Title Card + Audio Fades:** Generates full `ffmpeg` filtergraph cropping `1080×1920`, prepending an intro title card, and applying smooth audio fades.
- [x] **Word-Highlighted Captions (`.ass`):** Generates `.ass` karaoke subtitle files (`\k` word-by-word highlight).
- [x] **Interactive Edit Plan (`edit-plan.html` + `edit-plan.json`):** Shows Red (Keep) vs Hatched (Cut) timeline and lets you toggle any segment before running `ffmpeg`.

---

## ✅ Done When

- [x] Output duration stays `<= 60s` without cutting mid-sentence (`test_reel_cut.py`).
- [x] Word-highlighted `.ass` captions match transcript segments (`\k` tags verified).
- [x] Interactive Edit Plan (`edit-plan.html`) previews the 9:16 frame & cuts before rendering.
- [ ] Run `--render` on a raw video **you filmed yourself** once `ffmpeg` is installed.

---

## 🚀 How to Run

```powershell
# 1. Generate edit plan & word-highlighted .ass captions from transcript
python reel_cut.py --transcript sample-transcript.json

# 2. Preview visually in browser
# Open edit-plan.html

# 3. Render your self-filmed video (requires ffmpeg on PATH)
python reel_cut.py --transcript your-transcript.json --video your-raw-video.mp4 --render

# Run automated unit tests
python -m unittest test_reel_cut.py
```
