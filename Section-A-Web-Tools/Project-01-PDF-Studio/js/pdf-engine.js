(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("pdf-lib"));
  } else {
    root.PDFEngine = factory(root.PDFLib);
  }
})(typeof self !== "undefined" ? self : this, function (PDFLib) {
  const { PDFDocument, StandardFonts, rgb, degrees, PDFTextField, PDFCheckBox, PDFDropdown, PDFRadioGroup } = PDFLib;

  function hexToRgbColor(hex) {
    const clean = (hex || "#000000").replace("#", "");
    const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    return rgb(r, g, b);
  }

  function parsePageRanges(rangeStr, totalPages) {
    const groups = [];
    const parts = (rangeStr || "").split(",").map((s) => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.includes("-")) {
        const [aRaw, bRaw] = part.split("-").map((x) => parseInt(x.trim(), 10));
        if (!Number.isFinite(aRaw) || !Number.isFinite(bRaw)) continue;
        const start = Math.max(1, Math.min(aRaw, bRaw));
        const end = Math.min(totalPages, Math.max(aRaw, bRaw));
        const indices = [];
        for (let p = start; p <= end; p++) indices.push(p - 1);
        if (indices.length) groups.push(indices);
      } else {
        const p = parseInt(part, 10);
        if (Number.isFinite(p) && p >= 1 && p <= totalPages) {
          groups.push([p - 1]);
        }
      }
    }
    return groups;
  }

  async function createSamplePdf(pageCount = 50) {
    const doc = await PDFDocument.create();
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await doc.embedFont(StandardFonts.Helvetica);

    doc.setTitle("Thermodynamics Sem 4 Notes");
    doc.setAuthor("R. Sharma (Sample)");
    doc.setSubject("Week 2 PDF Studio Offline Test Document");

    const form = doc.getForm();

    for (let i = 0; i < pageCount; i++) {
      const page = doc.addPage([595.28, 841.89]);
      const { height } = page.getSize();
      page.drawText(`Thermodynamics · Lecture Notes (Page ${i + 1} of ${pageCount})`, {
        x: 50,
        y: height - 60,
        size: 16,
        font: fontBold,
        color: rgb(0.12, 0.12, 0.14),
      });
      page.drawText(
        `Section ${(i % 5) + 1}: Energy conservation, entropy balance, and Carnot efficiency fundamentals.`,
        { x: 50, y: height - 95, size: 11, font: fontReg, color: rgb(0.25, 0.25, 0.28) }
      );
      page.drawText(
        `Sample equation on page ${i + 1}: dU = dQ - dW | Efficiency eta = 1 - Tc/Th`,
        { x: 50, y: height - 125, size: 11, font: fontReg, color: rgb(0.2, 0.2, 0.25) }
      );
      if (i === 0) {
        page.drawText("CONFIDENTIAL TEST CODE: SECRET_TOKEN_42", {
          x: 50,
          y: height - 165,
          size: 12,
          font: fontBold,
          color: rgb(0.7, 0.1, 0.1),
        });
        page.drawText("Student Name:", { x: 50, y: height - 220, size: 11, font: fontBold });
        const nameField = form.createTextField("student_name");
        nameField.setText("Riya Sharma");
        nameField.addToPage(page, { x: 145, y: height - 228, width: 220, height: 22 });

        page.drawText("Verified Offline:", { x: 50, y: height - 260, size: 11, font: fontBold });
        const checkField = form.createCheckBox("verified_offline");
        checkField.addToPage(page, { x: 145, y: height - 264, width: 16, height: 16 });
      }
      page.drawText(`Page ${i + 1}`, {
        x: 280,
        y: 35,
        size: 10,
        font: fontReg,
        color: rgb(0.45, 0.45, 0.45),
      });
    }
    return await doc.save();
  }

  async function mergePdfs(pdfBytesList) {
    const merged = await PDFDocument.create();
    for (const bytes of pdfBytesList) {
      const src = await PDFDocument.load(bytes);
      const copied = await merged.copyPages(src, src.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    }
    return await merged.save();
  }

  async function splitPdf(pdfBytes, mode, param) {
    const src = await PDFDocument.load(pdfBytes);
    const total = src.getPageCount();
    let groups = [];

    if (mode === "all") {
      groups = Array.from({ length: total }, (_, i) => [i]);
    } else if (mode === "every") {
      const n = Math.max(1, parseInt(param, 10) || 1);
      for (let i = 0; i < total; i += n) {
        const g = [];
        for (let j = i; j < Math.min(i + n, total); j++) g.push(j);
        groups.push(g);
      }
    } else if (mode === "ranges") {
      groups = parsePageRanges(param, total);
    }

    if (!groups.length) throw new Error("No valid page ranges selected for split.");

    const outputs = [];
    for (let idx = 0; idx < groups.length; idx++) {
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, groups[idx]);
      copied.forEach((p) => outDoc.addPage(p));
      outputs.push({
        name: `split-part-${idx + 1}.pdf`,
        bytes: await outDoc.save(),
      });
    }
    return outputs;
  }

  async function reorderPages(pdfBytes, newOrderZeroBased) {
    const src = await PDFDocument.load(pdfBytes);
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, newOrderZeroBased);
    copied.forEach((p) => out.addPage(p));
    copyMetadata(src, out);
    return await out.save();
  }

  async function rotatePages(pdfBytes, pageIndices, deltaDeg) {
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();
    for (const idx of pageIndices) {
      if (pages[idx]) {
        const curr = pages[idx].getRotation().angle || 0;
        pages[idx].setRotation(degrees((curr + deltaDeg + 360) % 360));
      }
    }
    return await doc.save();
  }

  async function deletePages(pdfBytes, pageIndices) {
    const doc = await PDFDocument.load(pdfBytes);
    const total = doc.getPageCount();
    const toDelete = new Set(pageIndices);
    if (toDelete.size >= total) {
      throw new Error("Cannot delete all pages from the PDF.");
    }
    const sortedDesc = Array.from(toDelete).sort((a, b) => b - a);
    for (const idx of sortedDesc) {
      if (idx >= 0 && idx < doc.getPageCount()) doc.removePage(idx);
    }
    return await doc.save();
  }

  async function duplicatePages(pdfBytes, pageIndices) {
    const src = await PDFDocument.load(pdfBytes);
    const total = src.getPageCount();
    const dupSet = new Set(pageIndices);
    const order = [];
    for (let i = 0; i < total; i++) {
      order.push(i);
      if (dupSet.has(i)) order.push(i);
    }
    return await reorderPages(pdfBytes, order);
  }

  async function extractPages(pdfBytes, pageIndices) {
    if (!pageIndices.length) throw new Error("Select at least one page to extract.");
    const src = await PDFDocument.load(pdfBytes);
    const out = await PDFDocument.create();
    const copied = await out.copyPages(src, pageIndices);
    copied.forEach((p) => out.addPage(p));
    return await out.save();
  }

  async function insertBlankPage(pdfBytes, indexZeroBased, where = "after") {
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();
    const refPage = pages[Math.min(Math.max(indexZeroBased, 0), pages.length - 1)];
    const { width, height } = refPage ? refPage.getSize() : { width: 595.28, height: 841.89 };
    const insertAt = where === "before" ? indexZeroBased : indexZeroBased + 1;
    doc.insertPage(Math.max(0, Math.min(insertAt, pages.length)), [width, height]);
    return await doc.save();
  }

  async function cropPages(pdfBytes, pageIndices, margins) {
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();
    const top = Number(margins.top) || 0;
    const right = Number(margins.right) || 0;
    const bottom = Number(margins.bottom) || 0;
    const left = Number(margins.left) || 0;

    for (const idx of pageIndices) {
      const p = pages[idx];
      if (!p) continue;
      const box = p.getCropBox() || p.getMediaBox();
      const newW = Math.max(36, box.width - left - right);
      const newH = Math.max(36, box.height - top - bottom);
      p.setCropBox(box.x + left, box.y + bottom, newW, newH);
      p.setMediaBox(box.x + left, box.y + bottom, newW, newH);
    }
    return await doc.save();
  }

  async function applyPageAnnotations(pdfBytes, pageIndex, annotations, flattenedRedactedPngBytes = null) {
    const doc = await PDFDocument.load(pdfBytes);
    const pages = doc.getPages();
    const targetPage = pages[pageIndex];
    if (!targetPage) return pdfBytes;

    const { width, height } = targetPage.getSize();

    if (flattenedRedactedPngBytes) {
      const pngImg = await doc.embedPng(flattenedRedactedPngBytes);
      doc.removePage(pageIndex);
      const cleanPage = doc.insertPage(pageIndex, [width, height]);
      cleanPage.drawImage(pngImg, { x: 0, y: 0, width, height });
      return await doc.save();
    }

    const fontReg = await doc.embedFont(StandardFonts.Helvetica);
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

    for (const ann of annotations) {
      if (ann.type === "text") {
        const font = ann.bold ? fontBold : fontReg;
        const size = ann.fontSize || 14;
        const pdfX = ann.xNorm * width;
        const pdfY = height - ann.yNorm * height - size;
        targetPage.drawText(ann.text || "", {
          x: pdfX,
          y: pdfY,
          size,
          font,
          color: hexToRgbColor(ann.color || "#111827"),
        });
      } else if (ann.type === "highlight") {
        const x = Math.min(ann.x1, ann.x2) * width;
        const y = height - Math.max(ann.y1, ann.y2) * height;
        const w = Math.abs(ann.x2 - ann.x1) * width;
        const h = Math.abs(ann.y2 - ann.y1) * height;
        targetPage.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          color: hexToRgbColor(ann.color || "#fde047"),
          opacity: 0.38,
        });
      } else if (ann.type === "whiteout") {
        const x = Math.min(ann.x1, ann.x2) * width;
        const y = height - Math.max(ann.y1, ann.y2) * height;
        const w = Math.abs(ann.x2 - ann.x1) * width;
        const h = Math.abs(ann.y2 - ann.y1) * height;
        targetPage.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          color: rgb(1, 1, 1),
          opacity: 1,
        });
      } else if (ann.type === "rect") {
        const x = Math.min(ann.x1, ann.x2) * width;
        const y = height - Math.max(ann.y1, ann.y2) * height;
        const w = Math.abs(ann.x2 - ann.x1) * width;
        const h = Math.abs(ann.y2 - ann.y1) * height;
        targetPage.drawRectangle({
          x,
          y,
          width: w,
          height: h,
          borderColor: hexToRgbColor(ann.color || "#c2410c"),
          borderWidth: ann.strokeWidth || 2,
        });
      } else if (ann.type === "circle") {
        const cx = ((ann.x1 + ann.x2) / 2) * width;
        const cy = height - ((ann.y1 + ann.y2) / 2) * height;
        const rx = (Math.abs(ann.x2 - ann.x1) * width) / 2;
        const ry = (Math.abs(ann.y2 - ann.y1) * height) / 2;
        targetPage.drawEllipse({
          x: cx,
          y: cy,
          xScale: Math.max(1, rx),
          yScale: Math.max(1, ry),
          borderColor: hexToRgbColor(ann.color || "#c2410c"),
          borderWidth: ann.strokeWidth || 2,
        });
      } else if (ann.type === "line" || ann.type === "arrow") {
        const sx = ann.x1 * width;
        const sy = height - ann.y1 * height;
        const ex = ann.x2 * width;
        const ey = height - ann.y2 * height;
        const col = hexToRgbColor(ann.color || "#c2410c");
        const sw = ann.strokeWidth || 2;
        targetPage.drawLine({ start: { x: sx, y: sy }, end: { x: ex, y: ey }, thickness: sw, color: col });
        if (ann.type === "arrow") {
          const angle = Math.atan2(ey - sy, ex - sx);
          const headLen = 10;
          targetPage.drawLine({
            start: { x: ex, y: ey },
            end: { x: ex - headLen * Math.cos(angle - Math.PI / 6), y: ey - headLen * Math.sin(angle - Math.PI / 6) },
            thickness: sw,
            color: col,
          });
          targetPage.drawLine({
            start: { x: ex, y: ey },
            end: { x: ex - headLen * Math.cos(angle + Math.PI / 6), y: ey - headLen * Math.sin(angle + Math.PI / 6) },
            thickness: sw,
            color: col,
          });
        }
      } else if (ann.type === "draw" && Array.isArray(ann.points) && ann.points.length > 1) {
        const col = hexToRgbColor(ann.color || "#1d4ed8");
        const sw = ann.strokeWidth || 2;
        for (let i = 1; i < ann.points.length; i++) {
          targetPage.drawLine({
            start: { x: ann.points[i - 1].x * width, y: height - ann.points[i - 1].y * height },
            end: { x: ann.points[i].x * width, y: height - ann.points[i].y * height },
            thickness: sw,
            color: col,
          });
        }
      } else if ((ann.type === "image" || ann.type === "sign") && ann.imageBytes) {
        const img =
          ann.mime === "image/jpeg"
            ? await doc.embedJpg(ann.imageBytes)
            : await doc.embedPng(ann.imageBytes);
        const w = ann.wNorm * width;
        const h = ann.hNorm * height;
        const x = ann.xNorm * width;
        const y = height - ann.yNorm * height - h;
        targetPage.drawImage(img, { x, y, width: w, height: h });
      }
    }

    return await doc.save();
  }

  async function addWatermark(pdfBytes, opts) {
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const text = opts.text || "DRAFT";
    const size = Number(opts.fontSize) || 54;
    const opacity = Number(opts.opacity ?? 0.22);
    const angle = Number(opts.angle ?? 45);
    const color = hexToRgbColor(opts.color || "#b91c1c");
    const targets = opts.pageIndices?.length ? opts.pageIndices : doc.getPageIndices();

    for (const idx of targets) {
      const p = pages[idx];
      if (!p) continue;
      const { width, height } = p.getSize();
      const textWidth = font.widthOfTextAtSize(text, size);
      p.drawText(text, {
        x: Math.max(20, (width - textWidth * Math.cos((angle * Math.PI) / 180)) / 2),
        y: height / 2 - size / 2,
        size,
        font,
        color,
        opacity,
        rotate: degrees(angle),
      });
    }
    return await doc.save();
  }

  async function addPageNumbers(pdfBytes, opts) {
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const total = pages.length;
    const startNum = Number(opts.startAt || 1);
    const size = Number(opts.fontSize || 10);
    const pos = opts.position || "bottom-center";
    const fmt = opts.format || "1 / N";

    pages.forEach((p, idx) => {
      const { width, height } = p.getSize();
      const num = idx + startNum;
      let label = String(num);
      if (fmt === "1 / N") label = `${num} / ${total + startNum - 1}`;
      else if (fmt === "Page 1 of N") label = `Page ${num} of ${total + startNum - 1}`;

      const tw = font.widthOfTextAtSize(label, size);
      let x = (width - tw) / 2;
      if (pos.endsWith("left")) x = 36;
      if (pos.endsWith("right")) x = width - tw - 36;
      const y = pos.startsWith("top") ? height - 28 : 22;

      p.drawText(label, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) });
    });
    return await doc.save();
  }

  async function addHeaderFooter(pdfBytes, opts) {
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const pages = doc.getPages();
    const size = Number(opts.fontSize || 10);
    const margin = Number(opts.margin || 26);

    pages.forEach((p) => {
      const { width, height } = p.getSize();
      const drawSlot = (text, align, y) => {
        if (!text) return;
        const tw = font.widthOfTextAtSize(text, size);
        let x = margin;
        if (align === "center") x = (width - tw) / 2;
        if (align === "right") x = width - tw - margin;
        p.drawText(text, { x, y, size, font, color: rgb(0.25, 0.25, 0.28) });
      };
      drawSlot(opts.headerLeft, "left", height - margin);
      drawSlot(opts.headerCenter, "center", height - margin);
      drawSlot(opts.headerRight, "right", height - margin);
      drawSlot(opts.footerLeft, "left", margin - 6);
      drawSlot(opts.footerCenter, "center", margin - 6);
      drawSlot(opts.footerRight, "right", margin - 6);
    });
    return await doc.save();
  }

  async function addDateStamp(pdfBytes, opts) {
    const doc = await PDFDocument.load(pdfBytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const pages = doc.getPages();
    const text = opts.dateText || new Date().toISOString().slice(0, 10);
    const size = Number(opts.fontSize || 11);
    const color = hexToRgbColor(opts.color || "#1d4ed8");
    const targets = opts.pageIndices?.length ? opts.pageIndices : doc.getPageIndices();

    for (const idx of targets) {
      const p = pages[idx];
      if (!p) continue;
      const { width, height } = p.getSize();
      const tw = font.widthOfTextAtSize(text, size);
      let x = width - tw - 36;
      let y = height - 32;
      if (opts.position === "bottom-right") y = 26;
      if (opts.position === "bottom-left") { x = 36; y = 26; }
      if (opts.position === "top-left") { x = 36; y = height - 32; }
      p.drawText(text, { x, y, size, font, color });
    }
    return await doc.save();
  }

  async function imagesToPdf(imageItems, fitMode = "a4") {
    const doc = await PDFDocument.create();
    for (const item of imageItems) {
      const img =
        item.mime === "image/jpeg" || item.mime === "image/jpg"
          ? await doc.embedJpg(item.bytes)
          : await doc.embedPng(item.bytes);

      const dims = img.scale(1);
      let pageW = dims.width;
      let pageH = dims.height;
      let drawW = dims.width;
      let drawH = dims.height;
      let x = 0;
      let y = 0;

      if (fitMode === "a4") {
        pageW = 595.28;
        pageH = 841.89;
        const margin = 24;
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const ratio = Math.min(maxW / dims.width, maxH / dims.height);
        drawW = dims.width * ratio;
        drawH = dims.height * ratio;
        x = (pageW - drawW) / 2;
        y = (pageH - drawH) / 2;
      }

      const page = doc.addPage([pageW, pageH]);
      page.drawImage(img, { x, y, width: drawW, height: drawH });
    }
    return await doc.save();
  }

  function copyMetadata(src, dest) {
    if (src.getTitle()) dest.setTitle(src.getTitle());
    if (src.getAuthor()) dest.setAuthor(src.getAuthor());
    if (src.getSubject()) dest.setSubject(src.getSubject());
    if (src.getCreator()) dest.setCreator(src.getCreator());
    if (src.getProducer()) dest.setProducer(src.getProducer());
  }

  async function getMetadata(pdfBytes) {
    const doc = await PDFDocument.load(pdfBytes);
    return {
      title: doc.getTitle() || "",
      author: doc.getAuthor() || "",
      subject: doc.getSubject() || "",
      keywords: doc.getKeywords() || "",
      creator: doc.getCreator() || "",
      producer: doc.getProducer() || "",
    };
  }

  async function setMetadata(pdfBytes, meta) {
    const doc = await PDFDocument.load(pdfBytes);
    doc.setTitle(meta.title || "");
    doc.setAuthor(meta.author || "");
    doc.setSubject(meta.subject || "");
    doc.setKeywords((meta.keywords || "").split(",").map((s) => s.trim()).filter(Boolean));
    doc.setCreator(meta.creator || "");
    doc.setProducer(meta.producer || "");
    return await doc.save();
  }

  async function removeMetadata(pdfBytes) {
    const src = await PDFDocument.load(pdfBytes);
    const clean = await PDFDocument.create();
    const copied = await clean.copyPages(src, src.getPageIndices());
    copied.forEach((p) => clean.addPage(p));
    clean.setTitle("");
    clean.setAuthor("");
    clean.setSubject("");
    clean.setKeywords([]);
    clean.setCreator("");
    clean.setProducer("");
    return await clean.save({ useObjectStreams: true });
  }

  async function getFormFields(pdfBytes) {
    const doc = await PDFDocument.load(pdfBytes);
    const form = doc.getForm();
    const fields = form.getFields();
    return fields.map((f) => {
      const name = f.getName();
      if (f instanceof PDFTextField) return { name, type: "text", value: f.getText() || "" };
      if (f instanceof PDFCheckBox) return { name, type: "checkbox", value: f.isChecked() };
      if (f instanceof PDFDropdown) return { name, type: "dropdown", options: f.getOptions(), value: f.getSelected()[0] || "" };
      if (f instanceof PDFRadioGroup) return { name, type: "radio", options: f.getOptions(), value: f.getSelected() || "" };
      return { name, type: "unknown", value: "" };
    });
  }

  async function fillFormFields(pdfBytes, values, flatten = false) {
    const doc = await PDFDocument.load(pdfBytes);
    const form = doc.getForm();
    for (const [name, val] of Object.entries(values)) {
      try {
        const field = form.getField(name);
        if (field instanceof PDFTextField) field.setText(String(val ?? ""));
        else if (field instanceof PDFCheckBox) (val ? field.check() : field.uncheck());
        else if (field instanceof PDFDropdown && val) field.select(String(val));
        else if (field instanceof PDFRadioGroup && val) field.select(String(val));
      } catch (_) {}
    }
    if (flatten) form.flatten();
    return await doc.save();
  }

  async function compressPdfLossless(pdfBytes) {
    const beforeSize = pdfBytes.byteLength;
    const src = await PDFDocument.load(pdfBytes);
    const clean = await PDFDocument.create();
    const copied = await clean.copyPages(src, src.getPageIndices());
    copied.forEach((p) => clean.addPage(p));
    copyMetadata(src, clean);
    const outBytes = await clean.save({ useObjectStreams: true });
    return {
      bytes: outBytes,
      beforeSize,
      afterSize: outBytes.byteLength,
    };
  }

  async function compressPdfFromJpegs(beforeSize, pageImages) {
    const doc = await PDFDocument.create();
    for (const item of pageImages) {
      const jpg = await doc.embedJpg(item.jpegBytes);
      const p = doc.addPage([item.width, item.height]);
      p.drawImage(jpg, { x: 0, y: 0, width: item.width, height: item.height });
    }
    const outBytes = await doc.save({ useObjectStreams: true });
    return {
      bytes: outBytes,
      beforeSize,
      afterSize: outBytes.byteLength,
    };
  }

  return {
    createSamplePdf,
    mergePdfs,
    splitPdf,
    reorderPages,
    rotatePages,
    deletePages,
    duplicatePages,
    extractPages,
    insertBlankPage,
    cropPages,
    applyPageAnnotations,
    addWatermark,
    addPageNumbers,
    addHeaderFooter,
    addDateStamp,
    imagesToPdf,
    getMetadata,
    setMetadata,
    removeMetadata,
    getFormFields,
    fillFormFields,
    compressPdfLossless,
    compressPdfFromJpegs,
  };
});
