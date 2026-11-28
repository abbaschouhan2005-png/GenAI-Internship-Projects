# Prompt Log — Project 01 · PDF Studio

Prompts used while planning, building, and testing this project.

## 1. Folder Initialization
> Scaffolded `Section-A-Web-Tools/Project-01-PDF-Studio` with requirements and verification checklist from the Week 2 GenAI Internship guide.

## 2. Offline Library Setup & Architecture
> Installed `pdf-lib`, `pdfjs-dist`, and `jszip`, then copied their prebuilt browser UMD bundles into `vendor/` so the app runs completely offline with zero CDN dependencies and zero build step.

## 3. Core PDF Engine (`js/pdf-engine.js`) & 29 Tools UI (`index.html`, `styles.css`, `js/app.js`)
> Built all 5 tool groups (Organise, Edit, Stamp, Convert, Finish) with a 50-page sample PDF generator, drag-and-drop page thumbnails, signature pad, AcroForm editor, lossless/strong compression with before/after size comparison, side-by-side PDF comparison, and true pixel-flattened redaction so redacted text cannot be selected or searched afterwards.

## 4. Automated Verification (`test.mjs`)
> Created and ran `node test.mjs` to verify 50-page generation, merge, split, rotate, delete, duplicate, extract, blank insert, crop, annotations, permanent redaction text-removal, form filling/flattening, stamps, images-to-PDF, compression sizes, and metadata editing/removal.
