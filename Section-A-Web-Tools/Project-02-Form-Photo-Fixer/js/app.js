(() => {
  const STORAGE_KEY = "form-photo-fixer-custom-presets-v1";
  const { BUILTIN_PRESETS, cmToPx, compressToTargetKb, computeCropRect } = window.FixerCore;

  function loadPresets() {
    let custom = [];
    try {
      custom = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    } catch (_) { }
    return [...BUILTIN_PRESETS, ...custom];
  }

  const state = {
    presets: loadPresets(),
    selectedPresetId: "ssc",
    mode: "photo", // 'photo' | 'sign'
    assets: {
      photo: { img: null, zoom: 1, panX: 0, panY: 0, outputBlob: null, outputUrl: null, sizeKb: 0, dims: null },
      sign: { img: null, zoom: 1, panX: 0, panY: 0, outputBlob: null, outputUrl: null, sizeKb: 0, dims: null },
    },
    showGuide: true,
    bwSign: false,
    dragging: false,
    lastPt: null,
  };

  const els = {
    presetSelect: document.getElementById("presetSelect"),
    presetNotice: document.getElementById("presetNotice"),
    cropHeading: document.getElementById("cropHeading"),
    uploadLabel: document.getElementById("uploadLabel"),
    fileInput: document.getElementById("fileInput"),
    cropCanvas: document.getElementById("cropCanvas"),
    emptyOverlay: document.getElementById("emptyOverlay"),
    zoomRange: document.getElementById("zoomRange"),
    faceGuideToggle: document.getElementById("faceGuideToggle"),
    bwWrap: document.getElementById("bwWrap"),
    bwSignToggle: document.getElementById("bwSignToggle"),
    resetCropBtn: document.getElementById("resetCropBtn"),
    statusBadge: document.getElementById("statusBadge"),
    resultPreview: document.getElementById("resultPreview"),
    resultPlaceholder: document.getElementById("resultPlaceholder"),
    targetDims: document.getElementById("targetDims"),
    targetLimit: document.getElementById("targetLimit"),
    actualSize: document.getElementById("actualSize"),
    kbBar: document.getElementById("kbBar"),
    kbMessage: document.getElementById("kbMessage"),
    downloadCurrentBtn: document.getElementById("downloadCurrentBtn"),
    downloadBothBtn: document.getElementById("downloadBothBtn"),
    sampleAssetsBtn: document.getElementById("sampleAssetsBtn"),
    customPresetBtn: document.getElementById("customPresetBtn"),
    presetModal: document.getElementById("presetModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    cancelModalBtn: document.getElementById("cancelModalBtn"),
    customPresetForm: document.getElementById("customPresetForm"),
  };

  function currentPreset() {
    return state.presets.find((p) => p.id === state.selectedPresetId) || state.presets[0];
  }

  function currentSpec() {
    return currentPreset()[state.mode];
  }

  function renderPresetOptions() {
    els.presetSelect.innerHTML = "";
    state.presets.forEach((p) => {
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.name;
      if (p.id === state.selectedPresetId) o.selected = true;
      els.presetSelect.appendChild(o);
    });
    els.presetNotice.textContent = currentPreset().notice || "";
  }

  function drawCropStage() {
    const canvas = els.cropCanvas;
    const ctx = canvas.getContext("2d");
    const spec = currentSpec();
    const asset = state.assets[state.mode];

    // Size the interactive frame proportionally to the preset aspect ratio
    const maxW = 440;
    const maxH = 340;
    const ratio = spec.widthPx / spec.heightPx;
    let frameW = maxW;
    let frameH = frameW / ratio;
    if (frameH > maxH) {
      frameH = maxH;
      frameW = frameH * ratio;
    }
    canvas.width = Math.round(frameW);
    canvas.height = Math.round(frameH);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (asset.img) {
      els.emptyOverlay.hidden = true;
      const rect = computeCropRect(
        asset.img.naturalWidth,
        asset.img.naturalHeight,
        spec.widthPx,
        spec.heightPx,
        asset.zoom,
        asset.panX,
        asset.panY
      );
      ctx.drawImage(asset.img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, canvas.width, canvas.height);
    } else {
      els.emptyOverlay.hidden = false;
    }

    if (state.showGuide) {
      ctx.save();
      ctx.strokeStyle = "#0f766e";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      if (state.mode === "photo") {
        // Face oval + shoulders guide (upper 65% head area)
        ctx.beginPath();
        ctx.ellipse(canvas.width / 2, canvas.height * 0.42, canvas.width * 0.27, canvas.height * 0.28, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(canvas.width / 2, canvas.height * 0.88, canvas.width * 0.38, Math.PI, Math.PI * 2);
        ctx.stroke();
      } else {
        // Signature baseline guide
        const pad = 18;
        ctx.strokeRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
        ctx.beginPath();
        ctx.moveTo(pad * 1.5, canvas.height * 0.72);
        ctx.lineTo(canvas.width - pad * 1.5, canvas.height * 0.72);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  let compressToken = 0;
  async function processAndCompressCurrent() {
    const myToken = ++compressToken;
    const spec = currentSpec();
    const asset = state.assets[state.mode];

    els.targetDims.textContent = `${spec.label} (${spec.widthPx}×${spec.heightPx} px)`;
    els.targetLimit.textContent = `${spec.minKb}–${spec.maxKb} KB`;
    els.downloadCurrentBtn.textContent = `Download Processed ${state.mode === "photo" ? "Photo" : "Signature"}`;

    if (!asset.img) {
      els.resultPreview.hidden = true;
      els.resultPlaceholder.hidden = false;
      els.actualSize.textContent = "—";
      els.kbBar.style.width = "0%";
      els.statusBadge.textContent = "Waiting for image";
      els.statusBadge.className = "status-pill";
      els.downloadCurrentBtn.disabled = true;
      updateDownloadBothState();
      return;
    }

    const rect = computeCropRect(
      asset.img.naturalWidth,
      asset.img.naturalHeight,
      spec.widthPx,
      spec.heightPx,
      asset.zoom,
      asset.panX,
      asset.panY
    );

    const encodeFn = async (quality, scale) => {
      const outW = Math.max(80, Math.round(spec.widthPx * scale));
      const outH = Math.max(60, Math.round(spec.heightPx * scale));
      const off = document.createElement("canvas");
      off.width = outW;
      off.height = outH;
      const ctx = off.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(asset.img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, outW, outH);

      if (state.mode === "sign" && state.bwSign) {
        const imgData = ctx.getImageData(0, 0, outW, outH);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const v = gray > 165 ? 255 : Math.max(0, gray * 0.65);
          d[i] = d[i + 1] = d[i + 2] = v;
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const blob = await new Promise((res) => off.toBlob(res, "image/jpeg", quality));
      return { blob, width: outW, height: outH };
    };

    const result = await compressToTargetKb(encodeFn, spec.minKb, spec.maxKb);
    if (myToken !== compressToken) return;

    if (asset.outputUrl) URL.revokeObjectURL(asset.outputUrl);
    asset.outputBlob = result.blob;
    asset.outputUrl = URL.createObjectURL(result.blob);
    asset.sizeKb = +(result.size / 1024).toFixed(1);
    asset.dims = `${result.width}×${result.height}`;

    els.resultPreview.src = asset.outputUrl;
    els.resultPreview.hidden = false;
    els.resultPlaceholder.hidden = true;
    els.actualSize.textContent = `${asset.sizeKb} KB (${asset.dims} px)`;

    const pct = Math.min(100, Math.round((asset.sizeKb / spec.maxKb) * 100));
    els.kbBar.style.width = `${pct}%`;

    const withinMax = asset.sizeKb <= spec.maxKb;
    const aboveMin = asset.sizeKb >= spec.minKb;
    if (withinMax && aboveMin) {
      els.kbBar.style.background = "var(--ok)";
      els.statusBadge.textContent = "✓ Ready to upload";
      els.statusBadge.className = "status-pill ready";
      els.kbMessage.textContent = `${asset.sizeKb} KB of ${spec.maxKb} KB limit (Quality ${(result.quality * 100).toFixed(0)}%)`;
    } else if (withinMax) {
      els.kbBar.style.background = "var(--warn)";
      els.statusBadge.textContent = "Under min KB";
      els.statusBadge.className = "status-pill warn";
      els.kbMessage.textContent = `${asset.sizeKb} KB is below ${spec.minKb} KB minimum; try zooming or a higher-res source.`;
    } else {
      els.kbBar.style.background = "var(--bad)";
      els.statusBadge.textContent = "Over limit";
      els.statusBadge.className = "status-pill warn";
      els.kbMessage.textContent = `Smallest possible at min quality: ${asset.sizeKb} KB.`;
    }

    els.downloadCurrentBtn.disabled = false;
    updateDownloadBothState();
  }

  function updateDownloadBothState() {
    els.downloadBothBtn.disabled = !(state.assets.photo.outputBlob && state.assets.sign.outputBlob);
  }

  function switchMode(mode) {
    state.mode = mode;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    els.cropHeading.textContent = mode === "photo" ? "Crop Photo with Face Guide" : "Crop Signature with Baseline Guide";
    els.uploadLabel.textContent = mode === "photo" ? "Photo" : "Signature";
    els.bwWrap.hidden = mode !== "sign";
    els.zoomRange.value = String(state.assets[mode].zoom);
    drawCropStage();
    processAndCompressCurrent();
  }

  function loadImageFile(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const a = state.assets[state.mode];
      a.img = img;
      a.zoom = 1;
      a.panX = 0;
      a.panY = 0;
      els.zoomRange.value = "1";
      drawCropStage();
      processAndCompressCurrent();
    };
    img.src = url;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  // Generate a large offline 3000×4000 phone photo + 1800×700 signature for zero-internet testing
  els.sampleAssetsBtn.addEventListener("click", () => {
    const pCanvas = document.createElement("canvas");
    pCanvas.width = 3000;
    pCanvas.height = 4000;
    const pctx = pCanvas.getContext("2d");
    pctx.fillStyle = "#f1f5f9";
    pctx.fillRect(0, 0, 3000, 4000);
    // Studio gradient + person silhouette
    const grad = pctx.createRadialGradient(1500, 1500, 200, 1500, 2000, 2200);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(1, "#cbd5e1");
    pctx.fillStyle = grad;
    pctx.fillRect(0, 0, 3000, 4000);
    // Shoulders
    pctx.fillStyle = "#1e3a8a";
    pctx.beginPath();
    pctx.ellipse(1500, 3650, 960, 750, 0, Math.PI, Math.PI * 2);
    pctx.fill();
    // Face
    pctx.fillStyle = "#d9a074";
    pctx.beginPath();
    pctx.ellipse(1500, 1650, 520, 660, 0, 0, Math.PI * 2);
    pctx.fill();
    // Hair
    pctx.fillStyle = "#1c1917";
    pctx.beginPath();
    pctx.ellipse(1500, 1180, 530, 320, 0, Math.PI, Math.PI * 2);
    pctx.fill();
    // Eyes & smile
    pctx.fillStyle = "#1c1917";
    pctx.beginPath();
    pctx.arc(1310, 1600, 42, 0, Math.PI * 2);
    pctx.arc(1690, 1600, 42, 0, Math.PI * 2);
    pctx.fill();
    pctx.strokeStyle = "#7c2d12";
    pctx.lineWidth = 22;
    pctx.beginPath();
    pctx.arc(1500, 1820, 150, 0.15 * Math.PI, 0.85 * Math.PI);
    pctx.stroke();

    const photoImg = new Image();
    photoImg.onload = () => {
      state.assets.photo.img = photoImg;
      state.assets.photo.zoom = 1;
      state.assets.photo.panX = 0;
      state.assets.photo.panY = 0;

      const sCanvas = document.createElement("canvas");
      sCanvas.width = 1800;
      sCanvas.height = 700;
      const sctx = sCanvas.getContext("2d");
      sctx.fillStyle = "#ffffff";
      sctx.fillRect(0, 0, 1800, 700);
      sctx.font = "italic 220px Georgia, serif";
      sctx.fillStyle = "#0f172a";
      sctx.fillText("R. Sharma", 260, 430);
      const signImg = new Image();
      signImg.onload = () => {
        state.assets.sign.img = signImg;
        state.assets.sign.zoom = 1;
        state.assets.sign.panX = 0;
        state.assets.sign.panY = 0;
        switchMode("photo");
        // Pre-compress signature too
        const prev = state.mode;
        state.mode = "sign";
        processAndCompressCurrent().then(() => {
          state.mode = prev;
          drawCropStage();
          processAndCompressCurrent();
        });
      };
      signImg.src = sCanvas.toDataURL("image/jpeg", 0.95);
    };
    photoImg.src = pCanvas.toDataURL("image/jpeg", 0.95);
  });

  // Event listeners
  els.presetSelect.addEventListener("change", () => {
    state.selectedPresetId = els.presetSelect.value;
    els.presetNotice.textContent = currentPreset().notice || "";
    drawCropStage();
    processAndCompressCurrent();
  });

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => switchMode(b.dataset.mode));
  });

  els.fileInput.addEventListener("change", () => {
    if (els.fileInput.files?.[0]) loadImageFile(els.fileInput.files[0]);
  });

  els.zoomRange.addEventListener("input", () => {
    state.assets[state.mode].zoom = Number(els.zoomRange.value);
    drawCropStage();
    processAndCompressCurrent();
  });

  els.faceGuideToggle.addEventListener("change", () => {
    state.showGuide = els.faceGuideToggle.checked;
    drawCropStage();
  });

  els.bwSignToggle.addEventListener("change", () => {
    state.bwSign = els.bwSignToggle.checked;
    processAndCompressCurrent();
  });

  els.resetCropBtn.addEventListener("click", () => {
    const a = state.assets[state.mode];
    a.zoom = 1;
    a.panX = 0;
    a.panY = 0;
    els.zoomRange.value = "1";
    drawCropStage();
    processAndCompressCurrent();
  });

  els.cropCanvas.addEventListener("pointerdown", (e) => {
    if (!state.assets[state.mode].img) return;
    state.dragging = true;
    state.lastPt = { x: e.clientX, y: e.clientY };
    els.cropCanvas.setPointerCapture(e.pointerId);
  });

  els.cropCanvas.addEventListener("pointermove", (e) => {
    if (!state.dragging || !state.lastPt) return;
    const dx = e.clientX - state.lastPt.x;
    const dy = e.clientY - state.lastPt.y;
    state.lastPt = { x: e.clientX, y: e.clientY };
    const a = state.assets[state.mode];
    a.panX = Math.max(-1, Math.min(1, a.panX + dx / 120));
    a.panY = Math.max(-1, Math.min(1, a.panY + dy / 120));
    drawCropStage();
  });

  els.cropCanvas.addEventListener("pointerup", () => {
    if (!state.dragging) return;
    state.dragging = false;
    processAndCompressCurrent();
  });

  els.downloadCurrentBtn.addEventListener("click", () => {
    const a = state.assets[state.mode];
    if (!a.outputBlob) return;
    const fname = `${currentPreset().id}-${state.mode}.jpg`;
    downloadBlob(a.outputBlob, fname);
    if (window.InternshipDB) {
      window.InternshipDB.save("project-02", "exports", `${Date.now()}`, {
        preset: currentPreset().name,
        mode: state.mode,
        sizeKb: a.sizeKb,
        dims: a.dims,
        fileName: fname,
      });
    }
  });

  els.downloadBothBtn.addEventListener("click", () => {
    if (state.assets.photo.outputBlob) downloadBlob(state.assets.photo.outputBlob, `${currentPreset().id}-photo.jpg`);
    setTimeout(() => {
      if (state.assets.sign.outputBlob) downloadBlob(state.assets.sign.outputBlob, `${currentPreset().id}-signature.jpg`);
    }, 250);
  });

  // Custom preset modal
  const closeM = () => els.presetModal.classList.remove("open");
  els.customPresetBtn.addEventListener("click", () => els.presetModal.classList.add("open"));
  els.closeModalBtn.addEventListener("click", closeM);
  els.cancelModalBtn.addEventListener("click", closeM);

  els.customPresetForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = `custom-${Date.now()}`;
    const pw = Number(document.getElementById("cpPhotoW").value);
    const ph = Number(document.getElementById("cpPhotoH").value);
    const sw = Number(document.getElementById("cpSignW").value);
    const sh = Number(document.getElementById("cpSignH").value);

    const newPreset = {
      id,
      name: document.getElementById("cpName").value.trim(),
      notice: "User-defined custom preset (saved locally)",
      photo: {
        label: `${pw} × ${ph} cm`,
        widthPx: cmToPx(pw),
        heightPx: cmToPx(ph),
        minKb: Number(document.getElementById("cpPhotoMin").value),
        maxKb: Number(document.getElementById("cpPhotoMax").value),
      },
      sign: {
        label: `${sw} × ${sh} cm`,
        widthPx: cmToPx(sw),
        heightPx: cmToPx(sh),
        minKb: Number(document.getElementById("cpSignMin").value),
        maxKb: Number(document.getElementById("cpSignMax").value),
      },
    };

    const existingCustom = state.presets.filter((p) => p.id.startsWith("custom-"));
    existingCustom.push(newPreset);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(existingCustom));
    state.presets = loadPresets();
    state.selectedPresetId = id;
    renderPresetOptions();
    drawCropStage();
    processAndCompressCurrent();
    closeM();
  });

  renderPresetOptions();
  drawCropStage();
  processAndCompressCurrent();
})();
