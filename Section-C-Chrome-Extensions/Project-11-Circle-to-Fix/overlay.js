(() => {
  if (window.__ctfInjected) return;
  window.__ctfInjected = true;

  let activeShape = "circle";

  function inspectElementAt(x, y) {
    const el = document.elementFromPoint(x, y);
    if (!el) return { selector: "body", outerHtml: "", styles: null };
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const classes = Array.from(el.classList || []).filter((c) => !c.startsWith("ctf-"));
    const selector = window.CtfCore.buildCssSelector({
      tagName: el.tagName,
      id: el.id,
      classes,
    });
    return {
      selector,
      outerHtml: el.outerHTML || "",
      styles: {
        display: cs.display,
        fontSize: cs.fontSize,
        color: cs.color,
        backgroundColor: cs.backgroundColor,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
    };
  }

  function startOverlay(shape) {
    activeShape = shape || "circle";
    document.getElementById("ctf-root")?.remove();

    const root = document.createElement("div");
    root.id = "ctf-root";
    root.style.cssText = "position:fixed;inset:0;z-index:2147483647;cursor:crosshair;";

    const toolbar = document.createElement("div");
    toolbar.style.cssText =
      "position:fixed;top:14px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:7px 12px;border-radius:999px;display:flex;gap:8px;align-items:center;font:600 13px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);";

    ["circle", "box", "arrow"].forEach((mode) => {
      const b = document.createElement("button");
      b.textContent = mode[0].toUpperCase() + mode.slice(1);
      b.style.cssText = `border:none;padding:4px 10px;border-radius:999px;cursor:pointer;font:inherit;background:${
        activeShape === mode ? "#ef4444" : "rgba(255,255,255,.15)"
      };color:#fff;`;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        activeShape = mode;
        Array.from(toolbar.querySelectorAll("button[data-mode]")).forEach((x) => {
          x.style.background = x.dataset.mode === mode ? "#ef4444" : "rgba(255,255,255,.15)";
        });
      });
      b.dataset.mode = mode;
      toolbar.appendChild(b);
    });

    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "Esc ✕";
    cancelBtn.style.cssText = "border:none;background:transparent;color:#fca5a5;cursor:pointer;font:inherit;margin-left:4px;";
    cancelBtn.addEventListener("click", () => root.remove());
    toolbar.appendChild(cancelBtn);

    const canvas = document.createElement("canvas");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.style.cssText = "display:block;width:100%;height:100%;";
    const ctx = canvas.getContext("2d");

    root.append(canvas, toolbar);
    document.documentElement.appendChild(root);

    let drawing = false;
    let startPt = null;
    let pts = [];

    function drawShape(endPt) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (activeShape === "circle" && pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      } else if (activeShape === "box" && startPt && endPt) {
        ctx.strokeRect(startPt.x, startPt.y, endPt.x - startPt.x, endPt.y - startPt.y);
      } else if (activeShape === "arrow" && startPt && endPt) {
        ctx.beginPath();
        ctx.moveTo(startPt.x, startPt.y);
        ctx.lineTo(endPt.x, endPt.y);
        const ang = Math.atan2(endPt.y - startPt.y, endPt.x - startPt.x);
        ctx.lineTo(endPt.x - 16 * Math.cos(ang - Math.PI / 6), endPt.y - 16 * Math.sin(ang - Math.PI / 6));
        ctx.moveTo(endPt.x, endPt.y);
        ctx.lineTo(endPt.x - 16 * Math.cos(ang + Math.PI / 6), endPt.y - 16 * Math.sin(ang + Math.PI / 6));
        ctx.stroke();
      }
    }

    canvas.addEventListener("pointerdown", (e) => {
      drawing = true;
      startPt = { x: e.clientX, y: e.clientY };
      pts = [startPt];
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = { x: e.clientX, y: e.clientY };
      pts.push(p);
      drawShape(p);
    });
    canvas.addEventListener("pointerup", async (e) => {
      if (!drawing) return;
      drawing = false;
      const endPt = { x: e.clientX, y: e.clientY };
      drawShape(endPt);

      // Compute target element center
      let cx, cy;
      if (activeShape === "circle" && pts.length > 2) {
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        cx = (Math.min(...xs) + Math.max(...xs)) / 2;
        cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      } else if (activeShape === "arrow") {
        cx = endPt.x;
        cy = endPt.y;
      } else {
        cx = (startPt.x + endPt.x) / 2;
        cy = (startPt.y + endPt.y) / 2;
      }

      // Hide overlay briefly to inspect real element under drawing & capture clean screenshot
      toolbar.style.visibility = "hidden";
      root.style.pointerEvents = "none";
      const prevVis = root.style.visibility;
      root.style.visibility = "hidden";
      const info = inspectElementAt(cx, cy);
      root.style.visibility = prevVis;
      root.style.pointerEvents = "auto";

      // Capture annotated screenshot (with red drawing visible!)
      const resp = await chrome.runtime.sendMessage({ type: "CTF_CAPTURE_TAB" });
      showNoteModal(root, info, resp?.dataUrl);
    });

    const onKey = (e) => {
      if (e.key === "Escape") {
        root.remove();
        window.removeEventListener("keydown", onKey);
      }
    };
    window.addEventListener("keydown", onKey);
  }

  function showNoteModal(root, info, screenshotUrl) {
    const card = document.createElement("div");
    card.style.cssText =
      "position:fixed;bottom:20px;right:20px;width:360px;background:#111827;color:#f8fafc;border:1px solid #334155;border-radius:14px;padding:14px;font:13px system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.45);z-index:2147483647;";
    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong>Circle to Fix · ${info.selector}</strong>
        <button id="ctf-close" style="background:none;border:none;color:#94a3b8;cursor:pointer;font-size:15px;">✕</button>
      </div>
      ${screenshotUrl ? `<img src="${screenshotUrl}" style="width:100%;max-height:130px;object-fit:cover;border-radius:8px;border:1px solid #334155;margin-bottom:8px;"/>` : ""}
      <textarea id="ctf-note" rows="3" placeholder="Describe what looks wrong (e.g. text overflows on mobile)..." style="width:100%;box-sizing:border-box;border-radius:8px;border:1px solid #475569;background:#0f172a;color:#fff;padding:8px;font:inherit;margin-bottom:8px;"></textarea>
      <div style="display:flex;gap:8px;">
        <button id="ctf-copy" style="flex:1;background:#2563eb;color:#fff;border:none;padding:9px;border-radius:8px;font-weight:700;cursor:pointer;">Copy Full Prompt</button>
        ${screenshotUrl ? `<a href="${screenshotUrl}" download="circle-to-fix.png" style="background:#334155;color:#fff;text-decoration:none;padding:9px 11px;border-radius:8px;font-weight:600;">PNG</a>` : ""}
      </div>
    `;
    root.appendChild(card);

    card.querySelector("#ctf-close").addEventListener("click", () => root.remove());
    card.querySelector("#ctf-copy").addEventListener("click", async () => {
      const prompt = window.CtfCore.formatCodingAgentPrompt({
        url: window.location.href,
        viewport: { width: window.innerWidth, height: window.innerHeight },
        selector: info.selector,
        outerHtml: info.outerHtml,
        styles: info.styles,
        note: card.querySelector("#ctf-note").value.trim(),
      });
      await navigator.clipboard.writeText(prompt);
      const btn = card.querySelector("#ctf-copy");
      btn.textContent = "Prompt Copied ✓";
      btn.style.background = "#15803d";
      setTimeout(() => root.remove(), 1100);
    });
  }

  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "CTF_START") startOverlay(msg.shape);
  });
})();
