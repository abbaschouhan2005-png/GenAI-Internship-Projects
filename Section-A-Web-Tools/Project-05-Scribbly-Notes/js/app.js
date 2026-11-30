(() => {
  const { paginateText, wordJitter, SAMPLE_3PAGE_NOTES } = window.ScribblyCore;

  // High-DPI A4 portrait canvas coordinates (794 x 1123 px @ 96dpi -> 2x = 1588 x 2246)
  const PAGE_W = 1190;
  const PAGE_H = 1684;
  const MARGIN_LEFT = 148;
  const MARGIN_RIGHT = 72;
  const TOP_PAD = 150;
  const LINE_H = 58;
  const LINES_PER_PAGE = 24;

  const els = {
    notesInput: document.getElementById("notesInput"),
    fontSelect: document.getElementById("fontSelect"),
    inkSelect: document.getElementById("inkSelect"),
    paperSelect: document.getElementById("paperSelect"),
    jitterRange: document.getElementById("jitterRange"),
    sizeRange: document.getElementById("sizeRange"),
    pageCountBadge: document.getElementById("pageCountBadge"),
    pagesPreview: document.getElementById("pagesPreview"),
    loadSampleBtn: document.getElementById("loadSampleBtn"),
    exportPngsBtn: document.getElementById("exportPngsBtn"),
    exportPdfBtn: document.getElementById("exportPdfBtn"),
    printBtn: document.getElementById("printBtn"),
  };

  let renderedCanvases = [];

  function drawPaperBackground(ctx, paperStyle, pageNumber, totalPages) {
    ctx.fillStyle = paperStyle === "cream" ? "#fdf8ec" : "#ffffff";
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    if (paperStyle === "lined") {
      // Horizontal notebook rules aligned to text baselines
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < LINES_PER_PAGE; i++) {
        const y = TOP_PAD + i * LINE_H + 8;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(PAGE_W, y);
        ctx.stroke();
      }
      // Classic red vertical margin
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(MARGIN_LEFT - 24, 0);
      ctx.lineTo(MARGIN_LEFT - 24, PAGE_H);
      ctx.stroke();

      // 3 binder punch holes
      ctx.fillStyle = "#e7e5e4";
      [260, PAGE_H / 2, PAGE_H - 260].forEach((hy) => {
        ctx.beginPath();
        ctx.arc(54, hy, 18, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (paperStyle === "grid") {
      ctx.strokeStyle = "#dbeafe";
      ctx.lineWidth = 1.2;
      const step = LINE_H / 2;
      for (let x = 0; x <= PAGE_W; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, PAGE_H);
        ctx.stroke();
      }
      for (let y = 0; y <= PAGE_H; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(PAGE_W, y);
        ctx.stroke();
      }
    } else {
      // Cream dot-grid
      ctx.fillStyle = "#cbd5e1";
      const step = LINE_H / 2;
      for (let y = 80; y < PAGE_H - 60; y += step) {
        for (let x = 70; x < PAGE_W - 50; x += step) {
          ctx.beginPath();
          ctx.arc(x, y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Subtle page number top-right
    ctx.fillStyle = "#94a3b8";
    ctx.font = `24px "${els.fontSelect.value}", cursive`;
    ctx.fillText(`p. ${pageNumber}/${totalPages}`, PAGE_W - 150, 74);
  }

  function renderAllPages() {
    const fontFamily = els.fontSelect.value;
    const inkColor = els.inkSelect.value;
    const paperStyle = els.paperSelect.value;
    const intensity = Number(els.jitterRange.value);
    const baseFontSize = Number(els.sizeRange.value) * 1.65;

    const measureCanvas = document.createElement("canvas");
    const mctx = measureCanvas.getContext("2d");
    mctx.font = `${baseFontSize}px "${fontFamily}", cursive`;

    const maxW = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;
    const pages = paginateText(
      els.notesInput.value,
      maxW,
      (str) => mctx.measureText(str).width,
      LINES_PER_PAGE
    );

    els.pageCountBadge.textContent = `${pages.length} page${pages.length === 1 ? "" : "s"}`;
    if (window.InternshipDB) {
      clearTimeout(renderAllPages._t);
      renderAllPages._t = setTimeout(() => {
        window.InternshipDB.save("project-05", "notes", "latest-note", {
          font: fontFamily,
          paper: paperStyle,
          pages: pages.length,
          preview: els.notesInput.value.slice(0, 180),
        });
      }, 700);
    }
    els.pagesPreview.innerHTML = "";
    renderedCanvases = [];

    pages.forEach((lines, pageIdx) => {
      const canvas = document.createElement("canvas");
      canvas.width = PAGE_W;
      canvas.height = PAGE_H;
      canvas.className = "page-canvas";
      const ctx = canvas.getContext("2d");

      drawPaperBackground(ctx, paperStyle, pageIdx + 1, pages.length);

      ctx.fillStyle = inkColor;
      ctx.textBaseline = "alphabetic";

      lines.forEach((line, lineIdx) => {
        if (!line) return;
        const words = line.split(" ");
        let cursorX = MARGIN_LEFT + (Math.sin(lineIdx * 2.1 + pageIdx) * 3 * intensity);
        const baseY = TOP_PAD + lineIdx * LINE_H;

        words.forEach((word, wordIdx) => {
          const j = wordJitter(pageIdx, lineIdx, wordIdx, intensity);
          const fSize = baseFontSize + j.sizeDelta;
          ctx.font = `${fSize}px "${fontFamily}", cursive`;
          ctx.save();
          ctx.translate(cursorX, baseY + j.dy);
          ctx.rotate(j.rotRad);
          ctx.fillText(word, 0, 0);
          ctx.restore();
          cursorX += ctx.measureText(`${word} `).width + j.gapDelta;
        });
      });

      els.pagesPreview.appendChild(canvas);
      renderedCanvases.push(canvas);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  els.exportPngsBtn.addEventListener("click", async () => {
    if (renderedCanvases.length === 1) {
      const blob = await new Promise((r) => renderedCanvases[0].toBlob(r, "image/png"));
      return downloadBlob(blob, "scribbly-page-1.png");
    }
    const zip = new window.JSZip();
    for (let i = 0; i < renderedCanvases.length; i++) {
      const blob = await new Promise((r) => renderedCanvases[i].toBlob(r, "image/png"));
      zip.file(`scribbly-page-${i + 1}.png`, await blob.arrayBuffer());
    }
    const zipBlob = await zip.generateAsync({ type: "blob" });
    downloadBlob(zipBlob, "scribbly-notes-pages.zip");
  });

  els.exportPdfBtn.addEventListener("click", async () => {
    const { PDFDocument } = window.PDFLib;
    const doc = await PDFDocument.create();
    for (const c of renderedCanvases) {
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.92));
      const jpg = await doc.embedJpg(new Uint8Array(await blob.arrayBuffer()));
      const p = doc.addPage([595.28, 841.89]);
      p.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
    }
    const bytes = await doc.save();
    downloadBlob(new Blob([bytes], { type: "application/pdf" }), "scribbly-notes.pdf");
  });

  els.printBtn.addEventListener("click", () => window.print());

  els.loadSampleBtn.addEventListener("click", () => {
    els.notesInput.value = SAMPLE_3PAGE_NOTES;
    renderAllPages();
  });

  [els.notesInput, els.fontSelect, els.inkSelect, els.paperSelect, els.jitterRange, els.sizeRange].forEach(
    (el) => el.addEventListener("input", renderAllPages)
  );

  els.notesInput.value = "Ohm's law: V = IR. Current rises with voltage.\n\nClick 'Load 3-Page Sample' above to test clean multi-page notebook pagination!";
  // Wait for bundled local fonts to finish loading so canvas metrics match
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(renderAllPages);
  } else {
    renderAllPages();
  }
})();
