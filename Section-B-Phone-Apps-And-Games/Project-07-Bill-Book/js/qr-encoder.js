/**
 * Minimal 100% offline ISO/IEC 18004 QR Code Generator (Versions 1-6, Error Correction L, Byte Mode).
 * Sufficient for up to ~134 UTF-8 bytes (covers all standard NPCI `upi://pay?...` URIs cleanly).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.OfflineQR = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  // GF(256) with prime polynomial 0x11d (285)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = res[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          res[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return res.slice(data.length);
  }

  // Version table for EC Level L: [version, totalDataBytes, ecBytesPerBlock, numBlocks, alignPositions]
  const VERSIONS = [
    { v: 1, data: 19, ec: 7, blocks: 1, align: [] },
    { v: 2, data: 34, ec: 10, blocks: 1, align: [6, 18] },
    { v: 3, data: 55, ec: 15, blocks: 1, align: [6, 22] },
    { v: 4, data: 80, ec: 20, blocks: 1, align: [6, 26] },
    { v: 5, data: 108, ec: 26, blocks: 1, align: [6, 30] },
    { v: 6, data: 136, ec: 18, blocks: 2, align: [6, 34] },
    { v: 7, data: 156, ec: 20, blocks: 2, align: [6, 22, 38] },
  ];

  // Format info strings for EC L (01) and masks 0..7 (15 bits pre-XORed with 101010000010010)
  const FORMAT_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];

  function encodeMatrix(text) {
    const utf8 = new TextEncoder().encode(text);
    const spec = VERSIONS.find((s) => utf8.length + 2 <= s.data);
    if (!spec) throw new Error("QR payload too long for offline encoder (max ~154 bytes).");

    // Build bit stream: Mode 0100 (4 bits) + len (8 bits) + data + terminator
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(utf8.length, 8);
    for (const b of utf8) pushBits(b, 8);
    const maxBits = spec.data * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      codewords.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (codewords.length < spec.data) {
      codewords.push(padBytes[pIdx++ % 2]);
    }

    // Split into blocks & interleave
    const blockDataLen = Math.floor(spec.data / spec.blocks);
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let b = 0; b < spec.blocks; b++) {
      const len = blockDataLen + (b >= spec.blocks - (spec.data % spec.blocks) ? 1 : 0);
      const slice = codewords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(Array.from(rsRemainder(slice, spec.ec)));
    }

    const finalBytes = [];
    const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) finalBytes.push(blk[i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const blk of ecBlocks) finalBytes.push(blk[i]);
    }

    const size = spec.v * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setMod = (r, c, val, fn = true) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = val ? 1 : 0;
      if (fn) isFunc[r][c] = 1;
    };

    const drawFinder = (top, left) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = top + dr;
          const c = left + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            inBox &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setMod(r, c, dark, true);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setMod(r + dr, c + dc, dark, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }
    setMod(size - 8, 8, 1, true); // Dark module

    // Reserve format areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      isFunc[8][size - 1 - i] = 1;
      isFunc[size - 1 - i][8] = 1;
    }

    // Place data bits (mask 0: (r + c) % 2 === 0)
    const allBits = [];
    for (const b of finalBytes) {
      for (let i = 7; i >= 0; i--) allBits.push((b >> i) & 1);
    }

    let bitIdx = 0;
    let up = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < size; i++) {
        const r = up ? size - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
            const masked = (r + c) % 2 === 0 ? bit ^ 1 : bit;
            mat[r][c] = masked;
          }
        }
      }
      up = !up;
    }

    // Write format info for mask 0
    const fmt = FORMAT_L[0];
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> i) & 1;
      if (i < 6) mat[i][8] = bit;
      else if (i < 8) mat[i + 1][8] = bit;
      else mat[size - 15 + i][8] = bit;

      if (i < 8) mat[8][size - 1 - i] = bit;
      else if (i < 9) mat[8][15 - i] = bit;
      else mat[8][14 - i] = bit;
    }

    return mat;
  }

  return { encodeMatrix };
});
