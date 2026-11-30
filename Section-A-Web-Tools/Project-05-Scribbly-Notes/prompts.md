# Prompt Log — Project 05 · Scribbly Notes

## 1. Folder Initialization
> Scaffolded `Section-A-Web-Tools/Project-05-Scribbly-Notes` with requirements and verification checklist.

## 2. Offline Handwriting Fonts & Pagination Engine (`fonts/`, `js/scribbly-core.js`)
> Bundled 3 open-source handwriting `.ttf` fonts locally (`Caveat`, `Patrick Hand`, `Indie Flower`), implemented deterministic seeded per-word variation, and built a 24-line-per-page word wrapper so lines never cut across page breaks.

## 3. Canvas Renderer & PDF/ZIP Export (`index.html`, `styles.css`, `js/app.js`, `test.mjs`)
> Built ruled, grid, and cream dot-grid notebook backgrounds, multi-page live canvas preview, PNG/ZIP & A4 PDF export via local `pdf-lib`/`jszip`, and verified font files + 3-page pagination in `node test.mjs`.
