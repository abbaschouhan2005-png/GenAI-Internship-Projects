# Prompt Log — Project 02 · Form Photo Fixer

## 1. Folder Initialization
> Scaffolded `Section-A-Web-Tools/Project-02-Form-Photo-Fixer` with requirements and verification checklist.

## 2. Core Cropper, Face Guide & Binary-Search KB Compressor (`js/fixer-core.js`, `js/app.js`)
> Built 4 official Indian exam presets (SSC, NTA, GATE, UPSC), custom preset storage in `localStorage`, interactive drag/zoom cropper with face-oval and signature-baseline overlays, high-contrast signature ink filter, and binary-search JPEG compression targeting just under each preset's KB limit.

## 3. Offline Large Phone Photo Sample & Tests (`test.mjs`)
> Added a 3000×4000 offline phone photo + signature sample generator and verified `cmToPx`, `computeCropRect`, and `compressToTargetKb` via `node test.mjs`.
