function inspectPageStylesInDom() {
  const colorScores = {};
  const fontBuckets = {};

  function addColor(cssVal, weight) {
    const m = String(cssVal || "").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i);
    if (!m) return;
    if (m[4] !== undefined && Number(m[4]) === 0) return;
    const hex = `#${[m[1], m[2], m[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`.toLowerCase();
    colorScores[hex] = (colorScores[hex] || 0) + weight;
  }

  const els = Array.from(document.querySelectorAll("body, body *")).slice(0, 800);
  for (const el of els) {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;

    const area = Math.min(rect.width * rect.height, 400000);
    addColor(cs.backgroundColor, area * 0.9);
    addColor(cs.color, Math.max(200, (el.textContent || "").trim().length * 14));
    if (parseFloat(cs.borderTopWidth) > 0) addColor(cs.borderTopColor, area * 0.15);

    const hasDirectText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (hasDirectText) {
      const fam = cs.fontFamily.split(",")[0].replace(/['"]/g, "").trim();
      const key = `${fam}|${cs.fontWeight}|${cs.fontSize}`;
      fontBuckets[key] = (fontBuckets[key] || 0) + el.textContent.trim().length;
    }
  }

  const colors = Object.entries(colorScores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([hex, score]) => ({ hex, score: Math.round(score) }));

  const fonts = Object.entries(fontBuckets)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([k]) => {
      const [family, weight, size] = k.split("|");
      return { family, weight, size };
    });

  return { host: location.hostname || "local-page", colors, fonts };
}

(() => {
  const { exportKitAsCss } = window.StyleSpyCore;
  let currentKit = { name: "Current Page", colors: [], fonts: [] };

  const toastEl = document.getElementById("toast");
  function copyText(text, label = "Copied!") {
    navigator.clipboard.writeText(text);
    toastEl.textContent = `${label} (${text.slice(0, 28)})`;
    toastEl.hidden = false;
    setTimeout(() => (toastEl.hidden = true), 1500);
  }

  function renderPalette() {
    const cg = document.getElementById("colorsGrid");
    cg.innerHTML = "";
    currentKit.colors.forEach((c) => {
      const card = document.createElement("div");
      card.className = "swatch";
      card.innerHTML = `<div class="swatch-box" style="background:${c.hex}"></div><div class="swatch-hex">${c.hex}</div>`;
      card.addEventListener("click", () => copyText(c.hex, "Copied colour"));
      cg.appendChild(card);
    });

    const fl = document.getElementById("fontsList");
    fl.innerHTML = "";
    currentKit.fonts.forEach((f, idx) => {
      const row = document.createElement("div");
      row.className = "font-row";
      row.innerHTML = `<strong>${f.family}</strong><span>${f.weight} · ${f.size}${idx === 0 ? " (top)" : ""}</span>`;
      row.addEventListener("click", () => copyText(`font-family: "${f.family}"; font-weight: ${f.weight}; font-size: ${f.size};`, "Copied font"));
      fl.appendChild(row);
    });
  }

  function renderSavedKits() {
    chrome.storage.local.get({ kits: [] }, ({ kits }) => {
      const list = document.getElementById("savedKitsList");
      list.innerHTML = "";
      kits.forEach((kit, idx) => {
        const item = document.createElement("div");
        item.className = "kit-item";
        item.innerHTML = `<span><strong>${kit.name}</strong> (${kit.colors.length} cols)</span><div><button class="btn" data-act="css">CSS</button> <button class="btn" data-act="del">✕</button></div>`;
        item.querySelector('[data-act="css"]').addEventListener("click", () => copyText(exportKitAsCss(kit), "Copied CSS kit"));
        item.querySelector('[data-act="del"]').addEventListener("click", () => {
          kits.splice(idx, 1);
          chrome.storage.local.set({ kits }, renderSavedKits);
        });
        list.appendChild(item);
      });
    });
  }

  chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
    if (!tab?.id) return;
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: inspectPageStylesInDom,
      });
      if (result) {
        currentKit = { name: result.host, colors: result.colors, fonts: result.fonts };
        document.getElementById("siteHost").textContent = result.host;
        document.getElementById("kitNameInp").value = result.host;
        renderPalette();
      }
    } catch (_) {
      document.getElementById("siteHost").textContent = "Cannot inspect restricted page";
    }
  });

  document.getElementById("copyCssBtn").addEventListener("click", () => {
    copyText(exportKitAsCss(currentKit), "Copied CSS variables");
  });

  document.getElementById("saveKitBtn").addEventListener("click", () => {
    const name = document.getElementById("kitNameInp").value.trim() || currentKit.name;
    chrome.storage.local.get({ kits: [] }, ({ kits }) => {
      kits.unshift({ ...currentKit, name });
      chrome.storage.local.set({ kits }, renderSavedKits);
    });
  });

  renderSavedKits();
})();
