import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PDFDocument } = require("pdf-lib");
const PDFEngine = require("./js/pdf-engine.js");

async function runTests() {
  console.log("1. Creating 50-page offline test PDF...");
  const pdf50 = await PDFEngine.createSamplePdf(50);
  const loaded50 = await PDFDocument.load(pdf50);
  assert.equal(loaded50.getPageCount(), 50, "Expected 50 pages");

  console.log("2. Testing Organise tools (Merge, Split, Reorder, Rotate, Delete, Duplicate, Extract, Insert Blank, Crop)...");
  const pdf2 = await PDFEngine.createSamplePdf(2);
  const merged = await PDFEngine.mergePdfs([pdf50, pdf2]);
  assert.equal((await PDFDocument.load(merged)).getPageCount(), 52);

  const splits = await PDFEngine.splitPdf(pdf50, "ranges", "1-10, 11-50");
  assert.equal(splits.length, 2);
  assert.equal((await PDFDocument.load(splits[0].bytes)).getPageCount(), 10);
  assert.equal((await PDFDocument.load(splits[1].bytes)).getPageCount(), 40);

  const rotated = await PDFEngine.rotatePages(pdf50, [0], 90);
  assert.equal((await PDFDocument.load(rotated)).getPage(0).getRotation().angle, 90);

  const deleted = await PDFEngine.deletePages(pdf50, [49]);
  assert.equal((await PDFDocument.load(deleted)).getPageCount(), 49);

  const duplicated = await PDFEngine.duplicatePages(pdf50, [0]);
  assert.equal((await PDFDocument.load(duplicated)).getPageCount(), 51);

  const extracted = await PDFEngine.extractPages(pdf50, [0, 1, 2]);
  assert.equal((await PDFDocument.load(extracted)).getPageCount(), 3);

  const withBlank = await PDFEngine.insertBlankPage(pdf50, 0, "after");
  assert.equal((await PDFDocument.load(withBlank)).getPageCount(), 51);

  const cropped = await PDFEngine.cropPages(pdf50, [0], { top: 20, right: 20, bottom: 20, left: 20 });
  const cropBox = (await PDFDocument.load(cropped)).getPage(0).getCropBox();
  assert.ok(cropBox.width < 595, "Expected cropped width < 595");

  console.log("3. Testing Edit & Form tools (Text, Highlight, Whiteout, Shapes, Draw, Redact flattening, Fill Forms)...");
  const annotated = await PDFEngine.applyPageAnnotations(pdf50, 0, [
    { type: "text", text: "Approved", xNorm: 0.2, yNorm: 0.2, fontSize: 16, color: "#15803d" },
    { type: "highlight", x1: 0.1, y1: 0.1, x2: 0.4, y2: 0.15, color: "#fde047" },
    { type: "whiteout", x1: 0.5, y1: 0.5, x2: 0.6, y2: 0.55 },
    { type: "rect", x1: 0.1, y1: 0.3, x2: 0.2, y2: 0.4, color: "#c2410c" },
    { type: "draw", points: [{ x: 0.1, y: 0.8 }, { x: 0.2, y: 0.85 }], color: "#1d4ed8" },
  ]);
  assert.ok(annotated.byteLength > 0);

  // Test 1x1 PNG flattening for true redaction (strips page text stream)
  const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64"
  );
  const redacted = await PDFEngine.applyPageAnnotations(pdf50, 0, [{ type: "redact", x1: 0.1, y1: 0.2, x2: 0.5, y2: 0.3 }], tinyPng);
  const redactedStr = Buffer.from(redacted).toString("latin1");
  assert.ok(!redactedStr.includes("SECRET_TOKEN_42"), "Redacted page must not contain original text operators");

  const fields = await PDFEngine.getFormFields(pdf50);
  assert.equal(fields.length, 2);
  const filled = await PDFEngine.fillFormFields(pdf50, { student_name: "Aarav Verma", verified_offline: true }, true);
  const filledFields = await PDFEngine.getFormFields(filled);
  assert.equal(filledFields.length, 0, "Flattened form should have 0 interactive fields");

  console.log("4. Testing Stamp, Convert (Images to PDF), and Finish (Compress, Metadata)...");
  const stamped = await PDFEngine.addWatermark(pdf50, { text: "DRAFT" });
  const numbered = await PDFEngine.addPageNumbers(stamped, { position: "bottom-center", format: "1 / N" });
  const hf = await PDFEngine.addHeaderFooter(numbered, { headerLeft: "BSERC", footerRight: "Offline" });
  const dated = await PDFEngine.addDateStamp(hf, { dateText: "2026-11-28" });
  assert.equal((await PDFDocument.load(dated)).getPageCount(), 50);

  const imgPdf = await PDFEngine.imagesToPdf([{ bytes: tinyPng, mime: "image/png" }], "a4");
  assert.equal((await PDFDocument.load(imgPdf)).getPageCount(), 1);

  const compressed = await PDFEngine.compressPdfLossless(dated);
  assert.ok(compressed.beforeSize > 0 && compressed.afterSize > 0, "Compress must report before & after sizes");

  const metaUpdated = await PDFEngine.setMetadata(pdf50, { title: "New Title", author: "Tester" });
  assert.equal((await PDFEngine.getMetadata(metaUpdated)).title, "New Title");
  const metaCleared = await PDFEngine.removeMetadata(metaUpdated);
  assert.equal((await PDFEngine.getMetadata(metaCleared)).title, "");

  console.log("ALL PROJECT 01 PDF ENGINE TESTS PASSED!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
