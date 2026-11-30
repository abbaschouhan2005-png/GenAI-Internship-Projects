(() => {
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  }

  const TOOLS_BY_GROUP = {
    organise: [
      { id: "merge", label: "Merge" },
      { id: "split", label: "Split" },
      { id: "reorder", label: "Reorder" },
      { id: "rotate", label: "Rotate" },
      { id: "delete", label: "Delete" },
      { id: "duplicate", label: "Duplicate" },
      { id: "extract", label: "Extract pages" },
      { id: "blank", label: "Insert blank page" },
      { id: "crop", label: "Crop" },
    ],
    edit: [
      { id: "text", label: "Add text" },
      { id: "image", label: "Add image" },
      { id: "highlight", label: "Highlight" },
      { id: "draw", label: "Draw" },
      { id: "shapes", label: "Shapes" },
      { id: "whiteout", label: "Whiteout" },
      { id: "redact", label: "Redact" },
      { id: "sign", label: "Sign" },
      { id: "forms", label: "Fill forms" },
    ],
    stamp: [
      { id: "watermark", label: "Watermark" },
      { id: "pagenumbers", label: "Page numbers" },
      { id: "headerfooter", label: "Header and footer" },
      { id: "datestamp", label: "Date stamp" },
    ],
    convert: [
      { id: "img2pdf", label: "Images to PDF" },
      { id: "pdf2img", label: "PDF to images" },
      { id: "pdf2txt", label: "PDF to text" },
    ],
    finish: [
      { id: "compress", label: "Compress" },
      { id: "editmeta", label: "Edit details" },
      { id: "removemeta", label: "Remove details" },
      { id: "compare", label: "Compare two PDFs" },
    ],
  };

  const state = {
    pdfBytes: null,
    pdfJsDoc: null,
    fileName: "document.pdf",
    pageCount: 0,
    currentPage: 0, // 0-based
    zoom: 1.15,
    selectedPages: new Set(),
    activeGroup: "organise",
    activeTool: "reorder",
    overlays: [], // per-current-page annotations before baking
    editOptions: {
      color: "#c2410c",
      fontSize: 16,
      strokeWidth: 3,
      shape: "rect",
      bold: false,
    },
    pendingImagePlacement: null, // { bytes, mime, dataUrl, wRatio }
    isDrawing: false,
    dragStart: null,
    currentStroke: [],
  };

  const els = {
    openPdfInput: document.getElementById("openPdfInput"),
    openPdfBtn: document.getElementById("openPdfBtn"),
    emptyOpenBtn: document.getElementById("emptyOpenBtn"),
    emptyImgToPdfBtn: document.getElementById("emptyImgToPdfBtn"),
    emptySampleBtn: document.getElementById("emptySampleBtn"),
    gen50Btn: document.getElementById("gen50Btn"),
    undoOverlayBtn: document.getElementById("undoOverlayBtn"),
    savePdfBtn: document.getElementById("savePdfBtn"),
    fileName: document.getElementById("fileName"),
    fileStats: document.getElementById("fileStats"),
    subbar: document.getElementById("subbar"),
    emptyState: document.getElementById("emptyState"),
    canvasFrame: document.getElementById("canvasFrame"),
    stageControls: document.getElementById("stageControls"),
    pdfCanvas: document.getElementById("pdfCanvas"),
    overlayCanvas: document.getElementById("overlayCanvas"),
    prevPageBtn: document.getElementById("prevPageBtn"),
    nextPageBtn: document.getElementById("nextPageBtn"),
    zoomOutBtn: document.getElementById("zoomOutBtn"),
    zoomInBtn: document.getElementById("zoomInBtn"),
    applyEditsBtn: document.getElementById("applyEditsBtn"),
    pageIndicator: document.getElementById("pageIndicator"),
    zoomIndicator: document.getElementById("zoomIndicator"),
    thumbsList: document.getElementById("thumbsList"),
    selectAllBtn: document.getElementById("selectAllBtn"),
    modalBackdrop: document.getElementById("modalBackdrop"),
    modalTitle: document.getElementById("modalTitle"),
    modalBody: document.getElementById("modalBody"),
    modalFooter: document.getElementById("modalFooter"),
    modalCloseBtn: document.getElementById("modalCloseBtn"),
    toast: document.getElementById("toast"),
  };

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => els.toast.classList.remove("show"), 3200);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function downloadBlob(bytes, name, mime = "application/pdf") {
    const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function getTargetPageIndices() {
    if (state.selectedPages.size > 0) {
      return Array.from(state.selectedPages).sort((a, b) => a - b);
    }
    return [state.currentPage];
  }

  async function loadPdfBytes(bytes, fileName = state.fileName, keepPageIndex = false) {
    state.pdfBytes = new Uint8Array(bytes);
    state.fileName = fileName;
    state.overlays = [];
    els.undoOverlayBtn.disabled = true;

    const loadingTask = window.pdfjsLib.getDocument({ data: state.pdfBytes.slice() });
    state.pdfJsDoc = await loadingTask.promise;
    state.pageCount = state.pdfJsDoc.numPages;
    state.currentPage = keepPageIndex ? Math.min(state.currentPage, state.pageCount - 1) : 0;
    state.selectedPages = new Set(
      Array.from(state.selectedPages).filter((idx) => idx < state.pageCount)
    );

    els.emptyState.hidden = true;
    els.canvasFrame.hidden = false;
    els.stageControls.hidden = false;
    els.savePdfBtn.disabled = false;

    els.fileName.textContent = state.fileName;
    els.fileStats.textContent = `${state.pageCount} pages · ${formatBytes(state.pdfBytes.byteLength)}`;

    await renderCurrentPage();
    await renderThumbnails();
  }

  async function renderCurrentPage() {
    if (!state.pdfJsDoc) return;
    const page = await state.pdfJsDoc.getPage(state.currentPage + 1);
    const viewport = page.getViewport({ scale: state.zoom });

    els.pdfCanvas.width = viewport.width;
    els.pdfCanvas.height = viewport.height;
    els.overlayCanvas.width = viewport.width;
    els.overlayCanvas.height = viewport.height;

    const ctx = els.pdfCanvas.getContext("2d");
    await page.render({ canvasContext: ctx, viewport }).promise;

    els.pageIndicator.textContent = `Page ${state.currentPage + 1} / ${state.pageCount}`;
    els.zoomIndicator.textContent = `${Math.round(state.zoom * 100)}%`;

    document.querySelectorAll(".thumb-card").forEach((el, idx) => {
      el.classList.toggle("active", idx === state.currentPage);
    });
    redrawOverlay();
  }

  async function renderThumbnails() {
    els.thumbsList.innerHTML = "";
    if (!state.pdfJsDoc) return;
    const maxPreview = state.pageCount;

    for (let i = 0; i < maxPreview; i++) {
      const card = document.createElement("div");
      card.className = `thumb-card${i === state.currentPage ? " active" : ""}`;
      card.draggable = true;
      card.dataset.index = String(i);

      const top = document.createElement("div");
      top.className = "thumb-top";

      const checkWrap = document.createElement("label");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = state.selectedPages.has(i);
      cb.addEventListener("click", (e) => e.stopPropagation());
      cb.addEventListener("change", () => {
        if (cb.checked) state.selectedPages.add(i);
        else state.selectedPages.delete(i);
      });
      checkWrap.append(cb, ` ${i + 1}`);

      const moveBtns = document.createElement("span");
      const upBtn = document.createElement("button");
      upBtn.textContent = "↑";
      upBtn.className = "btn btn-sm";
      upBtn.title = "Move up";
      upBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (i === 0) return;
        await movePage(i, i - 1);
      });
      const downBtn = document.createElement("button");
      downBtn.textContent = "↓";
      downBtn.className = "btn btn-sm";
      downBtn.title = "Move down";
      downBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (i >= state.pageCount - 1) return;
        await movePage(i, i + 1);
      });
      moveBtns.append(upBtn, downBtn);
      top.append(checkWrap, moveBtns);

      const imgCanvas = document.createElement("canvas");
      imgCanvas.className = "thumb-img";
      card.append(top, imgCanvas);

      card.addEventListener("click", async () => {
        await commitOverlaysIfAny();
        state.currentPage = i;
        await renderCurrentPage();
      });

      card.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", String(i));
      });
      card.addEventListener("dragover", (e) => {
        e.preventDefault();
        card.classList.add("drag-over");
      });
      card.addEventListener("dragleave", () => card.classList.remove("drag-over"));
      card.addEventListener("drop", async (e) => {
        e.preventDefault();
        card.classList.remove("drag-over");
        const fromIdx = parseInt(e.dataTransfer.getData("text/plain"), 10);
        if (Number.isFinite(fromIdx) && fromIdx !== i) {
          await movePage(fromIdx, i);
        }
      });

      els.thumbsList.appendChild(card);

      // Render thumbnail asynchronously without blocking UI on 50-page PDFs
      const page = await state.pdfJsDoc.getPage(i + 1);
      const vp = page.getViewport({ scale: 0.24 });
      imgCanvas.width = vp.width;
      imgCanvas.height = vp.height;
      await page.render({ canvasContext: imgCanvas.getContext("2d"), viewport: vp }).promise;
    }
  }

  async function movePage(fromIdx, toIdx) {
    await commitOverlaysIfAny();
    const order = Array.from({ length: state.pageCount }, (_, idx) => idx);
    const [item] = order.splice(fromIdx, 1);
    order.splice(toIdx, 0, item);
    const updated = await window.PDFEngine.reorderPages(state.pdfBytes, order);
    state.currentPage = toIdx;
    await loadPdfBytes(updated, state.fileName, true);
    showToast(`Moved page ${fromIdx + 1} to position ${toIdx + 1}`);
  }

  function redrawOverlay(previewItem = null) {
    const canvas = els.overlayCanvas;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const all = previewItem ? [...state.overlays, previewItem] : state.overlays;

    for (const ann of all) {
      drawAnnotationOnCanvas(ctx, canvas.width, canvas.height, ann);
    }
    els.undoOverlayBtn.disabled = state.overlays.length === 0;
  }

  function drawAnnotationOnCanvas(ctx, w, h, ann) {
    ctx.save();
    if (ann.type === "text") {
      const pxSize = (ann.fontSize || 16) * state.zoom;
      ctx.font = `${ann.bold ? "bold " : ""}${pxSize}px Helvetica, sans-serif`;
      ctx.fillStyle = ann.color || "#111827";
      ctx.textBaseline = "top";
      ctx.fillText(ann.text || "", ann.xNorm * w, ann.yNorm * h);
    } else if (ann.type === "highlight") {
      ctx.fillStyle = ann.color || "#fde047";
      ctx.globalAlpha = 0.38;
      ctx.fillRect(
        Math.min(ann.x1, ann.x2) * w,
        Math.min(ann.y1, ann.y2) * h,
        Math.abs(ann.x2 - ann.x1) * w,
        Math.abs(ann.y2 - ann.y1) * h
      );
    } else if (ann.type === "whiteout" || ann.type === "redact") {
      ctx.fillStyle = ann.type === "redact" ? "#000000" : "#ffffff";
      ctx.fillRect(
        Math.min(ann.x1, ann.x2) * w,
        Math.min(ann.y1, ann.y2) * h,
        Math.abs(ann.x2 - ann.x1) * w,
        Math.abs(ann.y2 - ann.y1) * h
      );
    } else if (ann.type === "rect") {
      ctx.strokeStyle = ann.color || "#c2410c";
      ctx.lineWidth = (ann.strokeWidth || 2) * state.zoom;
      ctx.strokeRect(
        Math.min(ann.x1, ann.x2) * w,
        Math.min(ann.y1, ann.y2) * h,
        Math.abs(ann.x2 - ann.x1) * w,
        Math.abs(ann.y2 - ann.y1) * h
      );
    } else if (ann.type === "circle") {
      ctx.strokeStyle = ann.color || "#c2410c";
      ctx.lineWidth = (ann.strokeWidth || 2) * state.zoom;
      const cx = ((ann.x1 + ann.x2) / 2) * w;
      const cy = ((ann.y1 + ann.y2) / 2) * h;
      const rx = (Math.abs(ann.x2 - ann.x1) * w) / 2;
      const ry = (Math.abs(ann.y2 - ann.y1) * h) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ann.type === "line" || ann.type === "arrow") {
      ctx.strokeStyle = ann.color || "#c2410c";
      ctx.lineWidth = (ann.strokeWidth || 2) * state.zoom;
      const sx = ann.x1 * w;
      const sy = ann.y1 * h;
      const ex = ann.x2 * w;
      const ey = ann.y2 * h;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      if (ann.type === "arrow") {
        const angle = Math.atan2(ey - sy, ex - sx);
        const head = 12 * state.zoom;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - head * Math.cos(angle - Math.PI / 6), ey - head * Math.sin(angle - Math.PI / 6));
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - head * Math.cos(angle + Math.PI / 6), ey - head * Math.sin(angle + Math.PI / 6));
        ctx.stroke();
      }
    } else if (ann.type === "draw" && ann.points?.length > 1) {
      ctx.strokeStyle = ann.color || "#1d4ed8";
      ctx.lineWidth = (ann.strokeWidth || 2) * state.zoom;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(ann.points[0].x * w, ann.points[0].y * h);
      for (let i = 1; i < ann.points.length; i++) {
        ctx.lineTo(ann.points[i].x * w, ann.points[i].y * h);
      }
      ctx.stroke();
    } else if ((ann.type === "image" || ann.type === "sign") && ann.imgEl) {
      ctx.drawImage(ann.imgEl, ann.xNorm * w, ann.yNorm * h, ann.wNorm * w, ann.hNorm * h);
    }
    ctx.restore();
  }

  async function commitOverlaysIfAny() {
    if (!state.pdfBytes || state.overlays.length === 0) return;
    const hasRedact = state.overlays.some((a) => a.type === "redact");
    let flattenedRedactedPngBytes = null;

    if (hasRedact) {
      // Rasterize the page at high DPI (2x) and bake all black redaction boxes + edits
      // so the underlying PDF text operators are permanently removed and unsearchable.
      const page = await state.pdfJsDoc.getPage(state.currentPage + 1);
      const vp = page.getViewport({ scale: 2.0 });
      const off = document.createElement("canvas");
      off.width = vp.width;
      off.height = vp.height;
      const octx = off.getContext("2d");
      await page.render({ canvasContext: octx, viewport: vp }).promise;
      const prevZoom = state.zoom;
      state.zoom = 2.0;
      for (const ann of state.overlays) {
        drawAnnotationOnCanvas(octx, off.width, off.height, ann);
      }
      state.zoom = prevZoom;
      const blob = await new Promise((res) => off.toBlob(res, "image/png"));
      flattenedRedactedPngBytes = new Uint8Array(await blob.arrayBuffer());
    }

    const updated = await window.PDFEngine.applyPageAnnotations(
      state.pdfBytes,
      state.currentPage,
      state.overlays,
      flattenedRedactedPngBytes
    );
    state.overlays = [];
    await loadPdfBytes(updated, state.fileName, true);
    showToast(hasRedact ? "Redaction flattened permanently (text stripped)" : "Page edits applied");
  }

  // Subbar rendering
  function renderSubbar() {
    const tools = TOOLS_BY_GROUP[state.activeGroup] || [];
    els.subbar.innerHTML = "";

    for (const t of tools) {
      const btn = document.createElement("button");
      btn.className = `tool-chip${state.activeTool === t.id ? " active" : ""}`;
      btn.textContent = t.label;
      btn.addEventListener("click", () => handleToolClick(t.id));
      els.subbar.appendChild(btn);
    }

    if (state.activeGroup === "edit") {
      const opts = document.createElement("div");
      opts.className = "tool-options";

      const colorInput = document.createElement("input");
      colorInput.type = "color";
      colorInput.value = state.editOptions.color;
      colorInput.title = "Color";
      colorInput.addEventListener("input", () => (state.editOptions.color = colorInput.value));

      const sizeSel = document.createElement("select");
      [10, 12, 14, 16, 20, 26, 34].forEach((sz) => {
        const o = document.createElement("option");
        o.value = String(sz);
        o.textContent = `${sz}px`;
        if (sz === state.editOptions.fontSize) o.selected = true;
        sizeSel.appendChild(o);
      });
      sizeSel.addEventListener("change", () => (state.editOptions.fontSize = Number(sizeSel.value)));

      const shapeSel = document.createElement("select");
      [
        ["rect", "Rectangle"],
        ["circle", "Circle"],
        ["line", "Line"],
        ["arrow", "Arrow"],
      ].forEach(([val, lbl]) => {
        const o = document.createElement("option");
        o.value = val;
        o.textContent = lbl;
        if (val === state.editOptions.shape) o.selected = true;
        shapeSel.appendChild(o);
      });
      shapeSel.addEventListener("change", () => (state.editOptions.shape = shapeSel.value));

      opts.append("Color:", colorInput, "Size:", sizeSel, "Shape:", shapeSel);
      els.subbar.appendChild(opts);
    }
  }

  function openModal(title, bodyHtmlOrEl, buttons = []) {
    els.modalTitle.textContent = title;
    els.modalBody.innerHTML = "";
    if (typeof bodyHtmlOrEl === "string") els.modalBody.innerHTML = bodyHtmlOrEl;
    else els.modalBody.appendChild(bodyHtmlOrEl);

    els.modalFooter.innerHTML = "";
    for (const b of buttons) {
      const btn = document.createElement("button");
      btn.className = `btn ${b.primary ? "btn-primary" : ""} ${b.danger ? "btn-danger" : ""}`;
      btn.textContent = b.label;
      btn.addEventListener("click", () => b.onClick(closeModal));
      els.modalFooter.appendChild(btn);
    }
    els.modalBackdrop.classList.add("open");
  }

  function closeModal() {
    els.modalBackdrop.classList.remove("open");
  }

  els.modalCloseBtn.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === els.modalBackdrop) closeModal();
  });

  function requirePdf() {
    if (!state.pdfBytes) {
      showToast("Open a PDF or generate the 50-page sample first.");
      return false;
    }
    return true;
  }

  async function handleToolClick(toolId) {
    state.activeTool = toolId;
    renderSubbar();

    // Immediate canvas modes
    if (["text", "highlight", "draw", "shapes", "whiteout", "redact"].includes(toolId)) {
      if (!requirePdf()) return;
      if (toolId === "highlight" && state.editOptions.color === "#c2410c") {
        state.editOptions.color = "#fde047";
      }
      showToast(`Canvas tool active: ${toolId}. Click or drag on the page.`);
      return;
    }

    if (toolId === "reorder") {
      showToast("Drag & drop thumbnails on the right (or use ↑/↓) to reorder pages.");
      return;
    }

    if (toolId === "merge") return openMergeModal();
    if (toolId === "split") return openSplitModal();
    if (toolId === "rotate") return openRotateModal();
    if (toolId === "delete") return handleDeletePages();
    if (toolId === "duplicate") return handleDuplicatePages();
    if (toolId === "extract") return handleExtractPages();
    if (toolId === "blank") return openInsertBlankModal();
    if (toolId === "crop") return openCropModal();
    if (toolId === "image") return openAddImageModal();
    if (toolId === "sign") return openSignModal();
    if (toolId === "forms") return openFormsModal();
    if (toolId === "watermark") return openWatermarkModal();
    if (toolId === "pagenumbers") return openPageNumbersModal();
    if (toolId === "headerfooter") return openHeaderFooterModal();
    if (toolId === "datestamp") return openDateStampModal();
    if (toolId === "img2pdf") return openImagesToPdfModal();
    if (toolId === "pdf2img") return openPdfToImagesModal();
    if (toolId === "pdf2txt") return openPdfToTextModal();
    if (toolId === "compress") return openCompressModal();
    if (toolId === "editmeta") return openEditMetaModal();
    if (toolId === "removemeta") return handleRemoveMeta();
    if (toolId === "compare") return openCompareModal();
  }

  // --- Tool Modals & Handlers ---
  function openMergeModal() {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Select 1 or more PDFs to merge ${state.pdfBytes ? "after the current PDF" : "together"}:</label>
        <input type="file" id="mergeFiles" accept=".pdf,application/pdf" multiple />
      </div>
    `;
    openModal("Merge PDFs", wrap, [
      { label: "Cancel", onClick: (close) => close() },
      {
        label: "Merge PDFs",
        primary: true,
        onClick: async (close) => {
          const files = Array.from(wrap.querySelector("#mergeFiles").files || []);
          if (!files.length) return showToast("Pick at least one PDF file.");
          await commitOverlaysIfAny();
          const list = state.pdfBytes ? [state.pdfBytes] : [];
          for (const f of files) list.push(new Uint8Array(await f.arrayBuffer()));
          const merged = await window.PDFEngine.mergePdfs(list);
          await loadPdfBytes(merged, state.pdfBytes ? state.fileName : "merged.pdf");
          close();
          showToast(`Merged ${list.length} PDFs successfully.`);
        },
      },
    ]);
  }

  function openSplitModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Split Mode</label>
        <select id="splitMode">
          <option value="ranges">By page ranges (e.g. 1-3, 4-10)</option>
          <option value="every">Every N pages</option>
          <option value="all">Every single page (ZIP)</option>
        </select>
      </div>
      <div class="field-row">
        <label>Ranges or N pages</label>
        <input type="text" id="splitParam" value="1-${Math.max(1, Math.min(2, state.pageCount))}" />
      </div>
    `;
    openModal("Split PDF", wrap, [
      { label: "Cancel", onClick: (close) => close() },
      {
        label: "Split & Download",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const mode = wrap.querySelector("#splitMode").value;
          const param = wrap.querySelector("#splitParam").value;
          const parts = await window.PDFEngine.splitPdf(state.pdfBytes, mode, param);
          if (parts.length === 1) {
            downloadBlob(parts[0].bytes, parts[0].name);
          } else {
            const zip = new window.JSZip();
            parts.forEach((p) => zip.file(p.name, p.bytes));
            const zipBlob = await zip.generateAsync({ type: "blob" });
            downloadBlob(zipBlob, "split-pdfs.zip", "application/zip");
          }
          close();
          showToast(`Created ${parts.length} split PDF(s).`);
        },
      },
    ]);
  }

  function openRotateModal() {
    if (!requirePdf()) return;
    const targets = getTargetPageIndices();
    const wrap = document.createElement("div");
    wrap.innerHTML = `<p>Rotating <strong>${targets.length}</strong> page(s) (${targets.map((x) => x + 1).join(", ")}).</p>`;
    openModal("Rotate Pages", wrap, [
      {
        label: "↺ 90° Left",
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.rotatePages(state.pdfBytes, targets, -90);
          await loadPdfBytes(out, state.fileName, true);
          close();
        },
      },
      {
        label: "↻ 90° Right",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.rotatePages(state.pdfBytes, targets, 90);
          await loadPdfBytes(out, state.fileName, true);
          close();
        },
      },
      {
        label: "180°",
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.rotatePages(state.pdfBytes, targets, 180);
          await loadPdfBytes(out, state.fileName, true);
          close();
        },
      },
    ]);
  }

  async function handleDeletePages() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const targets = getTargetPageIndices();
    try {
      const out = await window.PDFEngine.deletePages(state.pdfBytes, targets);
      state.selectedPages.clear();
      await loadPdfBytes(out, state.fileName, true);
      showToast(`Deleted ${targets.length} page(s).`);
    } catch (e) {
      showToast(e.message);
    }
  }

  async function handleDuplicatePages() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const targets = getTargetPageIndices();
    const out = await window.PDFEngine.duplicatePages(state.pdfBytes, targets);
    await loadPdfBytes(out, state.fileName, true);
    showToast(`Duplicated ${targets.length} page(s).`);
  }

  async function handleExtractPages() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const targets = getTargetPageIndices();
    const out = await window.PDFEngine.extractPages(state.pdfBytes, targets);
    downloadBlob(out, `extracted-${state.fileName}`);
    showToast(`Extracted ${targets.length} page(s) as new PDF.`);
  }

  function openInsertBlankModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `<p>Insert a blank page matching the current page dimensions around page ${state.currentPage + 1}:</p>`;
    openModal("Insert Blank Page", wrap, [
      {
        label: "Before Current",
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.insertBlankPage(state.pdfBytes, state.currentPage, "before");
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Inserted blank page before current page.");
        },
      },
      {
        label: "After Current",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.insertBlankPage(state.pdfBytes, state.currentPage, "after");
          state.currentPage += 1;
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Inserted blank page after current page.");
        },
      },
    ]);
  }

  function openCropModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row"><label>Top (pt)</label><input type="number" id="cropTop" value="20" min="0" /></div>
        <div class="field-row"><label>Bottom (pt)</label><input type="number" id="cropBottom" value="20" min="0" /></div>
        <div class="field-row"><label>Left (pt)</label><input type="number" id="cropLeft" value="20" min="0" /></div>
        <div class="field-row"><label>Right (pt)</label><input type="number" id="cropRight" value="20" min="0" /></div>
      </div>
      <label><input type="checkbox" id="cropAll" /> Apply to all pages</label>
    `;
    openModal("Crop Pages", wrap, [
      { label: "Cancel", onClick: (close) => close() },
      {
        label: "Apply Crop",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const targets = wrap.querySelector("#cropAll").checked
            ? Array.from({ length: state.pageCount }, (_, i) => i)
            : getTargetPageIndices();
          const out = await window.PDFEngine.cropPages(state.pdfBytes, targets, {
            top: wrap.querySelector("#cropTop").value,
            bottom: wrap.querySelector("#cropBottom").value,
            left: wrap.querySelector("#cropLeft").value,
            right: wrap.querySelector("#cropRight").value,
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast(`Cropped ${targets.length} page(s).`);
        },
      },
    ]);
  }

  function openAddImageModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Choose PNG or JPG image to place on the page:</label>
        <input type="file" id="imgUpload" accept="image/png,image/jpeg" />
      </div>
    `;
    openModal("Add Image", wrap, [
      { label: "Cancel", onClick: (close) => close() },
      {
        label: "Place on Page",
        primary: true,
        onClick: async (close) => {
          const file = wrap.querySelector("#imgUpload").files?.[0];
          if (!file) return showToast("Pick an image file.");
          const bytes = new Uint8Array(await file.arrayBuffer());
          const dataUrl = URL.createObjectURL(file);
          const imgEl = new Image();
          await new Promise((res) => {
            imgEl.onload = res;
            imgEl.src = dataUrl;
          });
          state.pendingImagePlacement = {
            type: "image",
            bytes,
            mime: file.type === "image/jpeg" ? "image/jpeg" : "image/png",
            imgEl,
            aspect: imgEl.height / Math.max(1, imgEl.width),
          };
          close();
          showToast("Click on the PDF page where you want to stamp the image.");
        },
      },
    ]);
  }

  function openSignModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <p>Draw your signature below (or type it):</p>
      <canvas id="sigPad" width="460" height="150" style="border:1px solid #d6d3cd;border-radius:8px;background:#fff;touch-action:none;"></canvas>
      <div class="field-row">
        <label>Or type signature text:</label>
        <input type="text" id="sigText" placeholder="e.g. R. Sharma" />
      </div>
    `;
    const pad = wrap.querySelector("#sigPad");
    const pctx = pad.getContext("2d");
    pctx.strokeStyle = "#1e3a8a";
    pctx.lineWidth = 2.6;
    pctx.lineCap = "round";
    let drawing = false;

    const getPos = (e) => {
      const r = pad.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (pad.width / r.width), y: (e.clientY - r.top) * (pad.height / r.height) };
    };
    pad.addEventListener("pointerdown", (e) => {
      drawing = true;
      const p = getPos(e);
      pctx.beginPath();
      pctx.moveTo(p.x, p.y);
    });
    pad.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = getPos(e);
      pctx.lineTo(p.x, p.y);
      pctx.stroke();
    });
    window.addEventListener("pointerup", () => (drawing = false));

    openModal("Sign PDF", wrap, [
      {
        label: "Clear",
        onClick: () => {
          pctx.clearRect(0, 0, pad.width, pad.height);
          wrap.querySelector("#sigText").value = "";
        },
      },
      {
        label: "Use Signature",
        primary: true,
        onClick: async (close) => {
          const typed = wrap.querySelector("#sigText").value.trim();
          if (typed) {
            pctx.font = "italic 44px Georgia, serif";
            pctx.fillStyle = "#1e3a8a";
            pctx.fillText(typed, 24, 96);
          }
          const blob = await new Promise((res) => pad.toBlob(res, "image/png"));
          const bytes = new Uint8Array(await blob.arrayBuffer());
          const imgEl = new Image();
          const url = URL.createObjectURL(blob);
          await new Promise((res) => {
            imgEl.onload = res;
            imgEl.src = url;
          });
          state.pendingImagePlacement = {
            type: "sign",
            bytes,
            mime: "image/png",
            imgEl,
            aspect: pad.height / pad.width,
          };
          state.activeTool = "image";
          close();
          showToast("Click on the PDF page to place your signature.");
        },
      },
    ]);
  }

  async function openFormsModal() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const fields = await window.PDFEngine.getFormFields(state.pdfBytes);
    const wrap = document.createElement("div");

    if (!fields.length) {
      wrap.innerHTML = `<p>No fillable AcroForm fields were detected in this PDF. Tip: Use <strong>Add text</strong> to fill flat forms, or generate the 50-Page Sample to test interactive form fields.</p>`;
      return openModal("Fill Forms", wrap, [{ label: "Close", primary: true, onClick: (c) => c() }]);
    }

    fields.forEach((f) => {
      const row = document.createElement("div");
      row.className = "field-row";
      const lbl = document.createElement("label");
      lbl.textContent = `${f.name} (${f.type})`;
      row.appendChild(lbl);

      if (f.type === "checkbox") {
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(f.value);
        cb.dataset.field = f.name;
        row.appendChild(cb);
      } else if (f.type === "dropdown" || f.type === "radio") {
        const sel = document.createElement("select");
        sel.dataset.field = f.name;
        (f.options || []).forEach((opt) => {
          const o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          if (opt === f.value) o.selected = true;
          sel.appendChild(o);
        });
        row.appendChild(sel);
      } else {
        const inp = document.createElement("input");
        inp.type = "text";
        inp.value = f.value || "";
        inp.dataset.field = f.name;
        row.appendChild(inp);
      }
      wrap.appendChild(row);
    });

    const flatRow = document.createElement("label");
    flatRow.innerHTML = `<input type="checkbox" id="flattenForm" /> Flatten fields (lock into page)`;
    wrap.appendChild(flatRow);

    openModal("Fill PDF Form Fields", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Apply Form Values",
        primary: true,
        onClick: async (close) => {
          const values = {};
          wrap.querySelectorAll("[data-field]").forEach((el) => {
            values[el.dataset.field] = el.type === "checkbox" ? el.checked : el.value;
          });
          const flatten = wrap.querySelector("#flattenForm").checked;
          const out = await window.PDFEngine.fillFormFields(state.pdfBytes, values, flatten);
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Form fields updated.");
        },
      },
    ]);
  }

  function openWatermarkModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row"><label>Watermark Text</label><input type="text" id="wmText" value="DRAFT" /></div>
        <div class="field-row"><label>Font Size</label><input type="number" id="wmSize" value="56" /></div>
        <div class="field-row"><label>Opacity (0.05 - 1)</label><input type="number" id="wmOpacity" value="0.22" step="0.05" min="0.05" max="1" /></div>
        <div class="field-row"><label>Angle (deg)</label><input type="number" id="wmAngle" value="45" /></div>
      </div>
      <div class="field-row"><label>Color</label><input type="color" id="wmColor" value="#c2410c" /></div>
    `;
    openModal("Add Watermark", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Stamp All Pages",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.addWatermark(state.pdfBytes, {
            text: wrap.querySelector("#wmText").value,
            fontSize: wrap.querySelector("#wmSize").value,
            opacity: wrap.querySelector("#wmOpacity").value,
            angle: wrap.querySelector("#wmAngle").value,
            color: wrap.querySelector("#wmColor").value,
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Watermark applied.");
        },
      },
    ]);
  }

  function openPageNumbersModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row">
          <label>Position</label>
          <select id="pnPos">
            <option value="bottom-center">Bottom Center</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
            <option value="top-right">Top Right</option>
            <option value="top-center">Top Center</option>
          </select>
        </div>
        <div class="field-row">
          <label>Format</label>
          <select id="pnFmt">
            <option value="1 / N">1 / N</option>
            <option value="Page 1 of N">Page 1 of N</option>
            <option value="1">1, 2, 3...</option>
          </select>
        </div>
        <div class="field-row"><label>Start at</label><input type="number" id="pnStart" value="1" min="1" /></div>
        <div class="field-row"><label>Font Size</label><input type="number" id="pnSize" value="10" min="6" /></div>
      </div>
    `;
    openModal("Add Page Numbers", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Apply Page Numbers",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.addPageNumbers(state.pdfBytes, {
            position: wrap.querySelector("#pnPos").value,
            format: wrap.querySelector("#pnFmt").value,
            startAt: wrap.querySelector("#pnStart").value,
            fontSize: wrap.querySelector("#pnSize").value,
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Page numbers added.");
        },
      },
    ]);
  }

  function openHeaderFooterModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row"><label>Header Left</label><input type="text" id="hfHL" placeholder="e.g. Semester 4" /></div>
        <div class="field-row"><label>Header Center</label><input type="text" id="hfHC" /></div>
        <div class="field-row"><label>Header Right</label><input type="text" id="hfHR" /></div>
        <div class="field-row"><label>Footer Left</label><input type="text" id="hfFL" placeholder="e.g. Offline Notes" /></div>
        <div class="field-row"><label>Footer Center</label><input type="text" id="hfFC" /></div>
        <div class="field-row"><label>Footer Right</label><input type="text" id="hfFR" /></div>
      </div>
    `;
    openModal("Header & Footer", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Apply",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const out = await window.PDFEngine.addHeaderFooter(state.pdfBytes, {
            headerLeft: wrap.querySelector("#hfHL").value,
            headerCenter: wrap.querySelector("#hfHC").value,
            headerRight: wrap.querySelector("#hfHR").value,
            footerLeft: wrap.querySelector("#hfFL").value,
            footerCenter: wrap.querySelector("#hfFC").value,
            footerRight: wrap.querySelector("#hfFR").value,
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Header & footer added.");
        },
      },
    ]);
  }

  function openDateStampModal() {
    if (!requirePdf()) return;
    const today = new Date().toISOString().slice(0, 10);
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row"><label>Date Text</label><input type="text" id="dsText" value="${today}" /></div>
        <div class="field-row">
          <label>Corner</label>
          <select id="dsPos">
            <option value="top-right">Top Right</option>
            <option value="bottom-right">Bottom Right</option>
            <option value="top-left">Top Left</option>
            <option value="bottom-left">Bottom Left</option>
          </select>
        </div>
      </div>
      <label><input type="checkbox" id="dsAll" /> Stamp all pages</label>
    `;
    openModal("Date Stamp", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Stamp Date",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const all = wrap.querySelector("#dsAll").checked;
          const out = await window.PDFEngine.addDateStamp(state.pdfBytes, {
            dateText: wrap.querySelector("#dsText").value,
            position: wrap.querySelector("#dsPos").value,
            pageIndices: all ? null : getTargetPageIndices(),
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("Date stamped.");
        },
      },
    ]);
  }

  function openImagesToPdfModal() {
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Select PNG / JPG images (in order):</label>
        <input type="file" id="i2pFiles" accept="image/png,image/jpeg,image/webp" multiple />
      </div>
      <div class="field-row">
        <label>Page Sizing</label>
        <select id="i2pFit">
          <option value="a4">Fit on A4 pages</option>
          <option value="native">Match original image dimensions</option>
        </select>
      </div>
    `;
    openModal("Images to PDF", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Create & Open PDF",
        primary: true,
        onClick: async (close) => {
          const files = Array.from(wrap.querySelector("#i2pFiles").files || []);
          if (!files.length) return showToast("Pick at least one image.");
          const items = [];
          for (const f of files) {
            let bytes = new Uint8Array(await f.arrayBuffer());
            let mime = f.type;
            if (mime !== "image/png" && mime !== "image/jpeg") {
              // Convert WebP or other raster image to PNG offline via canvas
              const bmp = await createImageBitmap(f);
              const c = document.createElement("canvas");
              c.width = bmp.width;
              c.height = bmp.height;
              c.getContext("2d").drawImage(bmp, 0, 0);
              const b = await new Promise((r) => c.toBlob(r, "image/png"));
              bytes = new Uint8Array(await b.arrayBuffer());
              mime = "image/png";
            }
            items.push({ bytes, mime });
          }
          const pdfBytes = await window.PDFEngine.imagesToPdf(items, wrap.querySelector("#i2pFit").value);
          await loadPdfBytes(pdfBytes, "images-converted.pdf");
          close();
          showToast(`Converted ${items.length} image(s) into a PDF.`);
        },
      },
    ]);
  }

  function openPdfToImagesModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row">
          <label>Format</label>
          <select id="p2iFmt"><option value="image/png">PNG</option><option value="image/jpeg">JPEG</option></select>
        </div>
        <div class="field-row">
          <label>Scale / Quality</label>
          <select id="p2iScale"><option value="1.5">1.5x (Standard)</option><option value="2" selected>2x (Crisp)</option><option value="3">3x (High DPI)</option></select>
        </div>
      </div>
      <p>Exports selected pages (${getTargetPageIndices().length}) or all pages (${state.pageCount}).</p>
      <label><input type="checkbox" id="p2iAll" checked /> Export all ${state.pageCount} pages as ZIP</label>
    `;
    openModal("PDF to Images", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Export Images",
        primary: true,
        onClick: async (close) => {
          await commitOverlaysIfAny();
          const mime = wrap.querySelector("#p2iFmt").value;
          const ext = mime === "image/png" ? "png" : "jpg";
          const scale = Number(wrap.querySelector("#p2iScale").value);
          const all = wrap.querySelector("#p2iAll").checked;
          const targets = all ? Array.from({ length: state.pageCount }, (_, i) => i) : getTargetPageIndices();

          const zip = new window.JSZip();
          for (const idx of targets) {
            const page = await state.pdfJsDoc.getPage(idx + 1);
            const vp = page.getViewport({ scale });
            const c = document.createElement("canvas");
            c.width = vp.width;
            c.height = vp.height;
            await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
            const blob = await new Promise((res) => c.toBlob(res, mime, 0.92));
            if (targets.length === 1) {
              downloadBlob(blob, `page-${idx + 1}.${ext}`, mime);
              close();
              return showToast(`Exported page ${idx + 1} as ${ext.toUpperCase()}.`);
            }
            zip.file(`page-${String(idx + 1).padStart(3, "0")}.${ext}`, await blob.arrayBuffer());
          }
          const zipBlob = await zip.generateAsync({ type: "blob" });
          downloadBlob(zipBlob, "pdf-pages-images.zip", "application/zip");
          close();
          showToast(`Exported ${targets.length} pages as ZIP.`);
        },
      },
    ]);
  }

  async function openPdfToTextModal() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const chunks = [];
    for (let i = 1; i <= state.pageCount; i++) {
      const page = await state.pdfJsDoc.getPage(i);
      const tc = await page.getTextContent();
      const text = tc.items.map((it) => it.str).join(" ");
      chunks.push(`--- Page ${i} ---\n${text}`);
    }
    const fullText = chunks.join("\n\n");
    const wrap = document.createElement("div");
    wrap.innerHTML = `<textarea id="txtOut" rows="14" style="width:100%;font-family:monospace;">${fullText.replace(/</g, "&lt;")}</textarea>`;
    openModal("Extracted PDF Text", wrap, [
      {
        label: "Copy Text",
        onClick: async () => {
          await navigator.clipboard.writeText(fullText);
          showToast("Copied extracted text.");
        },
      },
      {
        label: "Download .txt",
        primary: true,
        onClick: (close) => {
          downloadBlob(new Blob([fullText], { type: "text/plain" }), `${state.fileName.replace(/\.pdf$/i, "")}.txt`, "text/plain");
          close();
        },
      },
    ]);
  }

  function openCompressModal() {
    if (!requirePdf()) return;
    const before = state.pdfBytes.byteLength;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Compression Mode</label>
        <select id="compMode">
          <option value="lossless">Standard (Object streams + metadata optimization, keeps selectable text)</option>
          <option value="strong">Strong (Rasterize & optimize JPEG quality for maximum size drop)</option>
        </select>
      </div>
      <div class="field-row">
        <label>Strong Mode JPEG Quality (0.3 - 0.9)</label>
        <input type="number" id="compQual" value="0.65" step="0.05" min="0.2" max="0.95" />
      </div>
      <div id="compResult" style="padding:10px;border-radius:8px;background:#faf9f7;border:1px solid #e2dfd7;">
        Original size: <strong>${formatBytes(before)}</strong> (${before.toLocaleString()} bytes)
      </div>
    `;

    let compressedBytes = null;
    openModal("Compress PDF", wrap, [
      { label: "Close", onClick: (c) => c() },
      {
        label: "Run Compress",
        primary: true,
        onClick: async () => {
          await commitOverlaysIfAny();
          const mode = wrap.querySelector("#compMode").value;
          const resEl = wrap.querySelector("#compResult");
          resEl.textContent = "Compressing...";

          let result;
          if (mode === "lossless") {
            result = await window.PDFEngine.compressPdfLossless(state.pdfBytes);
          } else {
            const qual = Number(wrap.querySelector("#compQual").value) || 0.65;
            const pageImages = [];
            for (let i = 1; i <= state.pageCount; i++) {
              const page = await state.pdfJsDoc.getPage(i);
              const origVp = page.getViewport({ scale: 1 });
              const vp = page.getViewport({ scale: 1.25 });
              const c = document.createElement("canvas");
              c.width = vp.width;
              c.height = vp.height;
              await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
              const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", qual));
              pageImages.push({
                jpegBytes: new Uint8Array(await blob.arrayBuffer()),
                width: origVp.width,
                height: origVp.height,
              });
            }
            result = await window.PDFEngine.compressPdfFromJpegs(state.pdfBytes.byteLength, pageImages);
          }

          compressedBytes = result.bytes;
          const savedPct = (((result.beforeSize - result.afterSize) / Math.max(1, result.beforeSize)) * 100).toFixed(1);
          resEl.innerHTML = `
            <div><strong>Before:</strong> ${formatBytes(result.beforeSize)} (${result.beforeSize.toLocaleString()} B)</div>
            <div><strong>After:</strong> ${formatBytes(result.afterSize)} (${result.afterSize.toLocaleString()} B)</div>
            <div><strong>Difference:</strong> ${savedPct}% ${result.afterSize <= result.beforeSize ? "smaller" : "larger (already compact)"}</div>
          `;
        },
      },
      {
        label: "Apply & Save",
        onClick: async (close) => {
          if (!compressedBytes) return showToast("Click 'Run Compress' first.");
          await loadPdfBytes(compressedBytes, state.fileName, true);
          downloadBlob(compressedBytes, `compressed-${state.fileName}`);
          close();
          showToast("Compressed PDF applied and downloaded.");
        },
      },
    ]);
  }

  async function openEditMetaModal() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const meta = await window.PDFEngine.getMetadata(state.pdfBytes);
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-grid">
        <div class="field-row"><label>Title</label><input type="text" id="mTitle" value="${meta.title}" /></div>
        <div class="field-row"><label>Author</label><input type="text" id="mAuthor" value="${meta.author}" /></div>
        <div class="field-row"><label>Subject</label><input type="text" id="mSubject" value="${meta.subject}" /></div>
        <div class="field-row"><label>Keywords</label><input type="text" id="mKeywords" value="${meta.keywords}" /></div>
        <div class="field-row"><label>Creator</label><input type="text" id="mCreator" value="${meta.creator}" /></div>
        <div class="field-row"><label>Producer</label><input type="text" id="mProducer" value="${meta.producer}" /></div>
      </div>
    `;
    openModal("Edit Document Details", wrap, [
      { label: "Cancel", onClick: (c) => c() },
      {
        label: "Save Details",
        primary: true,
        onClick: async (close) => {
          const out = await window.PDFEngine.setMetadata(state.pdfBytes, {
            title: wrap.querySelector("#mTitle").value,
            author: wrap.querySelector("#mAuthor").value,
            subject: wrap.querySelector("#mSubject").value,
            keywords: wrap.querySelector("#mKeywords").value,
            creator: wrap.querySelector("#mCreator").value,
            producer: wrap.querySelector("#mProducer").value,
          });
          await loadPdfBytes(out, state.fileName, true);
          close();
          showToast("PDF metadata updated.");
        },
      },
    ]);
  }

  async function handleRemoveMeta() {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const out = await window.PDFEngine.removeMetadata(state.pdfBytes);
    await loadPdfBytes(out, state.fileName, true);
    showToast("All PDF metadata details removed.");
  }

  function openCompareModal() {
    if (!requirePdf()) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <div class="field-row">
        <label>Select second PDF to compare against <strong>${state.fileName}</strong>:</label>
        <input type="file" id="cmpFile" accept=".pdf,application/pdf" />
      </div>
      <div id="cmpSummary"></div>
      <div class="compare-grid" id="cmpVisual" hidden>
        <div class="compare-pane"><div>Current PDF (Page 1)</div><canvas id="cmpA"></canvas></div>
        <div class="compare-pane"><div>Second PDF (Page 1)</div><canvas id="cmpB"></canvas></div>
      </div>
      <div class="diff-box" id="cmpText" hidden></div>
    `;
    openModal("Compare Two PDFs", wrap, [
      { label: "Close", onClick: (c) => c() },
      {
        label: "Compare",
        primary: true,
        onClick: async () => {
          const file = wrap.querySelector("#cmpFile").files?.[0];
          if (!file) return showToast("Pick a second PDF.");
          const bytes2 = new Uint8Array(await file.arrayBuffer());
          const doc2 = await window.pdfjsLib.getDocument({ data: bytes2 }).promise;

          wrap.querySelector("#cmpSummary").innerHTML = `
            <p><strong>${state.fileName}:</strong> ${state.pageCount} pages (${formatBytes(state.pdfBytes.byteLength)})<br/>
            <strong>${file.name}:</strong> ${doc2.numPages} pages (${formatBytes(bytes2.byteLength)})</p>
          `;

          const p1 = await state.pdfJsDoc.getPage(1);
          const p2 = await doc2.getPage(1);
          const vp1 = p1.getViewport({ scale: 0.65 });
          const vp2 = p2.getViewport({ scale: 0.65 });
          const cA = wrap.querySelector("#cmpA");
          const cB = wrap.querySelector("#cmpB");
          cA.width = vp1.width; cA.height = vp1.height;
          cB.width = vp2.width; cB.height = vp2.height;
          await p1.render({ canvasContext: cA.getContext("2d"), viewport: vp1 }).promise;
          await p2.render({ canvasContext: cB.getContext("2d"), viewport: vp2 }).promise;
          wrap.querySelector("#cmpVisual").hidden = false;

          const maxP = Math.min(Math.max(state.pageCount, doc2.numPages), 10);
          const diffs = [];
          for (let i = 1; i <= maxP; i++) {
            const t1 = i <= state.pageCount ? (await (await state.pdfJsDoc.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ") : "[missing]";
            const t2 = i <= doc2.numPages ? (await (await doc2.getPage(i)).getTextContent()).items.map((x) => x.str).join(" ") : "[missing]";
            if (t1 === t2) diffs.push(`Page ${i}: Identical text`);
            else diffs.push(`Page ${i}: DIFFERENT\n  - A: ${t1.slice(0, 140)}\n  + B: ${t2.slice(0, 140)}`);
          }
          const diffEl = wrap.querySelector("#cmpText");
          diffEl.textContent = diffs.join("\n\n");
          diffEl.hidden = false;
        },
      },
    ]);
  }

  // --- Canvas Pointer Interaction ---
  function normCoords(e) {
    const r = els.overlayCanvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  }

  els.overlayCanvas.addEventListener("pointerdown", (e) => {
    if (!state.pdfBytes) return;
    const pt = normCoords(e);

    if (state.pendingImagePlacement) {
      const p = state.pendingImagePlacement;
      const wNorm = 0.24;
      const hNorm = wNorm * p.aspect * (els.overlayCanvas.width / els.overlayCanvas.height);
      state.overlays.push({
        type: p.type,
        imageBytes: p.bytes,
        mime: p.mime,
        imgEl: p.imgEl,
        xNorm: pt.x,
        yNorm: pt.y,
        wNorm,
        hNorm,
      });
      state.pendingImagePlacement = null;
      redrawOverlay();
      return;
    }

    if (state.activeTool === "text") {
      const wrap = document.createElement("div");
      wrap.innerHTML = `
        <div class="field-row"><label>Text to place at selected point</label><input type="text" id="inlinePdfText" placeholder="Type text..." autofocus /></div>
        <label><input type="checkbox" id="inlinePdfBold" /> Bold</label>
      `;
      openModal("Add Text", wrap, [
        { label: "Cancel", onClick: (c) => c() },
        {
          label: "Place Text",
          primary: true,
          onClick: (close) => {
            const txt = wrap.querySelector("#inlinePdfText").value.trim();
            if (!txt) return;
            state.overlays.push({
              type: "text",
              text: txt,
              xNorm: pt.x,
              yNorm: pt.y,
              fontSize: state.editOptions.fontSize,
              color: state.editOptions.color,
              bold: wrap.querySelector("#inlinePdfBold").checked,
            });
            redrawOverlay();
            close();
          },
        },
      ]);
      return;
    }

    if (["highlight", "whiteout", "redact", "shapes", "draw"].includes(state.activeTool)) {
      state.isDrawing = true;
      state.dragStart = pt;
      state.currentStroke = [pt];
    }
  });

  els.overlayCanvas.addEventListener("pointermove", (e) => {
    if (!state.isDrawing) return;
    const pt = normCoords(e);
    if (state.activeTool === "draw") {
      state.currentStroke.push(pt);
      redrawOverlay({
        type: "draw",
        points: state.currentStroke,
        color: state.editOptions.color,
        strokeWidth: state.editOptions.strokeWidth,
      });
    } else {
      const type = state.activeTool === "shapes" ? state.editOptions.shape : state.activeTool;
      redrawOverlay({
        type,
        x1: state.dragStart.x,
        y1: state.dragStart.y,
        x2: pt.x,
        y2: pt.y,
        color: state.editOptions.color,
        strokeWidth: state.editOptions.strokeWidth,
      });
    }
  });

  els.overlayCanvas.addEventListener("pointerup", (e) => {
    if (!state.isDrawing) return;
    state.isDrawing = false;
    const pt = normCoords(e);
    if (state.activeTool === "draw") {
      if (state.currentStroke.length > 1) {
        state.overlays.push({
          type: "draw",
          points: [...state.currentStroke],
          color: state.editOptions.color,
          strokeWidth: state.editOptions.strokeWidth,
        });
      }
    } else {
      const type = state.activeTool === "shapes" ? state.editOptions.shape : state.activeTool;
      if (Math.abs(pt.x - state.dragStart.x) > 0.005 || Math.abs(pt.y - state.dragStart.y) > 0.005) {
        state.overlays.push({
          type,
          x1: state.dragStart.x,
          y1: state.dragStart.y,
          x2: pt.x,
          y2: pt.y,
          color: state.editOptions.color,
          strokeWidth: state.editOptions.strokeWidth,
        });
      }
    }
    redrawOverlay();
  });

  // --- Wire top & stage controls ---
  document.querySelectorAll(".group-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".group-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.activeGroup = btn.dataset.group;
      state.activeTool = TOOLS_BY_GROUP[state.activeGroup][0].id;
      renderSubbar();
    });
  });

  const triggerOpen = () => els.openPdfInput.click();
  els.openPdfBtn.addEventListener("click", triggerOpen);
  els.emptyOpenBtn.addEventListener("click", triggerOpen);
  els.emptyImgToPdfBtn.addEventListener("click", openImagesToPdfModal);

  els.openPdfInput.addEventListener("change", async () => {
    const file = els.openPdfInput.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    await loadPdfBytes(bytes, file.name);
    showToast(`Loaded ${file.name}`);
  });

  async function generateAndLoad50PageSample() {
    const bytes = await window.PDFEngine.createSamplePdf(50);
    await loadPdfBytes(bytes, "notes-sem4-50pages.pdf");
    showToast("Generated 50-page offline test PDF.");
  }

  els.gen50Btn.addEventListener("click", generateAndLoad50PageSample);
  els.emptySampleBtn.addEventListener("click", generateAndLoad50PageSample);

  els.undoOverlayBtn.addEventListener("click", () => {
    state.overlays.pop();
    redrawOverlay();
  });

  els.applyEditsBtn.addEventListener("click", commitOverlaysIfAny);

  els.savePdfBtn.addEventListener("click", async () => {
    if (!requirePdf()) return;
    await commitOverlaysIfAny();
    const outName = state.fileName.startsWith("edited-") ? state.fileName : `edited-${state.fileName}`;
    downloadBlob(state.pdfBytes, outName);
    if (window.InternshipDB) {
      window.InternshipDB.save("project-01", "documents", outName, {
        fileName: outName,
        pages: state.pageCount,
        sizeBytes: state.pdfBytes.byteLength,
      });
    }
    showToast("Saved PDF locally & logged to Unified DB.");
  });

  els.prevPageBtn.addEventListener("click", async () => {
    if (state.currentPage <= 0) return;
    await commitOverlaysIfAny();
    state.currentPage -= 1;
    await renderCurrentPage();
  });

  els.nextPageBtn.addEventListener("click", async () => {
    if (state.currentPage >= state.pageCount - 1) return;
    await commitOverlaysIfAny();
    state.currentPage += 1;
    await renderCurrentPage();
  });

  els.zoomInBtn.addEventListener("click", async () => {
    state.zoom = Math.min(2.6, +(state.zoom + 0.15).toFixed(2));
    await renderCurrentPage();
  });

  els.zoomOutBtn.addEventListener("click", async () => {
    state.zoom = Math.max(0.5, +(state.zoom - 0.15).toFixed(2));
    await renderCurrentPage();
  });

  els.selectAllBtn.addEventListener("click", () => {
    if (!state.pageCount) return;
    if (state.selectedPages.size === state.pageCount) state.selectedPages.clear();
    else state.selectedPages = new Set(Array.from({ length: state.pageCount }, (_, i) => i));
    renderThumbnails();
  });

  renderSubbar();
})();
