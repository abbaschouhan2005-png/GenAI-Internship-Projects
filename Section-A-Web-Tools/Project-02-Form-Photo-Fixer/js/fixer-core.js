(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FixerCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const BUILTIN_PRESETS = [
    {
      id: "ssc",
      name: "SSC (CGL / CHSL / GD)",
      notice: "SSC Official Notice — Passport Photo 3.5×4.5 cm (20–50 KB), Signature 4.0×2.0 cm (10–20 KB)",
      noticeUrl: "https://ssc.gov.in/",
      photo: { label: "3.5 × 4.5 cm", widthPx: 413, heightPx: 531, minKb: 20, maxKb: 50 },
      sign: { label: "4.0 × 2.0 cm", widthPx: 472, heightPx: 236, minKb: 10, maxKb: 20 },
    },
    {
      id: "nta",
      name: "NTA (JEE Main / NEET UG / CUET)",
      notice: "NTA Information Bulletin — Photo 3.5×4.5 cm (10–200 KB), Signature 3.5×1.5 cm (4–30 KB)",
      noticeUrl: "https://exams.nta.ac.in/",
      photo: { label: "3.5 × 4.5 cm", widthPx: 413, heightPx: 531, minKb: 10, maxKb: 200 },
      sign: { label: "3.5 × 1.5 cm", widthPx: 413, heightPx: 177, minKb: 4, maxKb: 30 },
    },
    {
      id: "gate",
      name: "GATE / JAM (IITs)",
      notice: "GATE Official Brochure — Photo 3.5×4.5 cm (5–200 KB), Signature 3:1 ratio (5–200 KB)",
      noticeUrl: "https://gate2025.iitr.ac.in/",
      photo: { label: "3.5 × 4.5 cm", widthPx: 480, heightPx: 640, minKb: 5, maxKb: 200 },
      sign: { label: "4.5 × 1.5 cm", widthPx: 480, heightPx: 160, minKb: 5, maxKb: 200 },
    },
    {
      id: "upsc",
      name: "UPSC (CSE / NDA / CDS)",
      notice: "UPSC DAF/OTR Spec — Photo 550×550 px (20–300 KB), Signature 550×300 px (20–300 KB)",
      noticeUrl: "https://upsconline.nic.in/",
      photo: { label: "4.5 × 4.5 cm (550×550 px)", widthPx: 550, heightPx: 550, minKb: 20, maxKb: 300 },
      sign: { label: "4.5 × 2.5 cm (550×300 px)", widthPx: 550, heightPx: 300, minKb: 20, maxKb: 300 },
    },
  ];

  function cmToPx(cm, dpi = 300) {
    return Math.round((Number(cm) / 2.54) * dpi);
  }

  /**
   * Binary search JPEG quality (and fallback scale if needed) so the resulting
   * blob lands just under maxKb while respecting minKb when possible.
   *
   * encodeFn(quality, scale) => Promise<{ bytes: Uint8Array, blob?: Blob }>
   */
  async function compressToTargetKb(encodeFn, minKb, maxKb) {
    const maxBytes = Math.floor(maxKb * 1024);
    const minBytes = Math.floor((minKb || 0) * 1024);

    let bestUnder = null;
    let smallestSeen = null;

    const scales = [1.0, 0.85, 0.7, 0.55];
    for (const scale of scales) {
      let low = 0.08;
      let high = 0.96;

      for (let step = 0; step < 9; step++) {
        const mid = +((low + high) / 2).toFixed(3);
        const res = await encodeFn(mid, scale);
        const size = res.bytes ? res.bytes.byteLength : res.blob.size;
        const candidate = { ...res, size, quality: mid, scale };

        if (!smallestSeen || size < smallestSeen.size) {
          smallestSeen = candidate;
        }

        if (size <= maxBytes) {
          if (!bestUnder || size > bestUnder.size) {
            bestUnder = candidate;
          }
          low = mid; // push closer to maxBytes without exceeding it
        } else {
          high = mid;
        }
      }

      if (bestUnder && bestUnder.size >= minBytes) {
        return bestUnder;
      }
      if (bestUnder && scale === 1.0) {
        return bestUnder;
      }
    }

    return bestUnder || smallestSeen;
  }

  function computeCropRect(imgW, imgH, targetW, targetH, zoom = 1, panX = 0, panY = 0) {
    const targetAspect = targetW / targetH;
    const imgAspect = imgW / imgH;

    let baseCropW, baseCropH;
    if (imgAspect > targetAspect) {
      baseCropH = imgH;
      baseCropW = imgH * targetAspect;
    } else {
      baseCropW = imgW;
      baseCropH = imgW / targetAspect;
    }

    const cropW = baseCropW / Math.max(1, zoom);
    const cropH = baseCropH / Math.max(1, zoom);

    const maxOffsetX = Math.max(0, (imgW - cropW) / 2);
    const maxOffsetY = Math.max(0, (imgH - cropH) / 2);

    const sx = (imgW - cropW) / 2 - panX * maxOffsetX;
    const sy = (imgH - cropH) / 2 - panY * maxOffsetY;

    return {
      sx: Math.max(0, Math.min(imgW - cropW, sx)),
      sy: Math.max(0, Math.min(imgH - cropH, sy)),
      sw: cropW,
      sh: cropH,
    };
  }

  return {
    BUILTIN_PRESETS,
    cmToPx,
    compressToTargetKb,
    computeCropRect,
  };
});
