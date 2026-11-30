(() => {
  const DEFAULTS = {
    hideShorts: true,
    hideRecs: true,
    hideComments: true,
    gateEnabled: true,
    gateUntilMs: 0,
    lastReason: "",
    studyList: [],
    notesByVideo: {},
    timeByDate: {},
  };

  let cfg = { ...DEFAULTS };

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function applyBodyFlags() {
    const root = document.documentElement;
    root.setAttribute("data-yfb-hide-shorts", String(Boolean(cfg.hideShorts)));
    root.setAttribute("data-yfb-hide-recs", String(Boolean(cfg.hideRecs)));
    root.setAttribute("data-yfb-hide-comments", String(Boolean(cfg.hideComments)));
  }

  function ensureGateOverlay() {
    const unlocked = !cfg.gateEnabled || Number(cfg.gateUntilMs || 0) > Date.now();
    const existing = document.getElementById("yfb-gate-overlay");
    if (unlocked) {
      if (existing) existing.remove();
      return;
    }
    if (existing || !document.body) return;

    const overlay = document.createElement("div");
    overlay.id = "yfb-gate-overlay";
    overlay.innerHTML = `
      <div id="yfb-gate-card">
        <h2>Why are you here?</h2>
        <p>Type your study or learning goal to unlock YouTube distraction-free for 60 minutes.</p>
        <input id="yfb-gate-input" type="text" placeholder="e.g. Revising thermodynamics Carnot cycle" value="${(cfg.lastReason || "").replace(/"/g, "&quot;")}" />
        <button id="yfb-gate-btn">Unlock for 60 Minutes</button>
      </div>
    `;
    document.body.appendChild(overlay);

    const input = overlay.querySelector("#yfb-gate-input");
    const btn = overlay.querySelector("#yfb-gate-btn");
    const submit = () => {
      const reason = input.value.trim();
      if (reason.length < 3) {
        input.focus();
        input.placeholder = "Please enter at least 3 characters...";
        return;
      }
      const until = Date.now() + 60 * 60 * 1000;
      cfg.gateUntilMs = until;
      cfg.lastReason = reason;
      chrome.storage.local.set({ gateUntilMs: until, lastReason: reason });
      overlay.remove();
    };
    btn.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
  }

  function loadAndApply() {
    chrome.storage.local.get(DEFAULTS, (res) => {
      cfg = { ...DEFAULTS, ...res };
      applyBodyFlags();
      ensureGateOverlay();
    });
  }

  // Track active time on YouTube every 10 seconds
  setInterval(() => {
    if (document.visibilityState !== "visible") return;
    if (document.getElementById("yfb-gate-overlay")) return;
    const key = todayKey();
    chrome.storage.local.get({ timeByDate: {} }, (res) => {
      const map = res.timeByDate || {};
      map[key] = (map[key] || 0) + 10;
      chrome.storage.local.set({ timeByDate: map });
    });
  }, 10000);

  // Re-apply cleanly across YouTube SPA video transitions without page reload
  window.addEventListener("yt-navigate-finish", loadAndApply);
  window.addEventListener("popstate", loadAndApply);
  chrome.storage.onChanged.addListener(() => loadAndApply());

  const observer = new MutationObserver(() => {
    applyBodyFlags();
    ensureGateOverlay();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // Handle popup requests (get current video info + timestamp, seek video)
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === "GET_VIDEO_CONTEXT") {
      const video = document.querySelector("video");
      const titleEl = document.querySelector("h1.ytd-watch-metadata yt-formatted-string, h1.title");
      const url = window.location.href;
      let videoId = null;
      try {
        const u = new URL(url);
        videoId = u.searchParams.get("v") || (u.pathname.startsWith("/shorts/") ? u.pathname.split("/")[2] : null);
      } catch (_) {}
      sendResponse({
        videoId,
        title: titleEl ? titleEl.textContent.trim() : document.title.replace(" - YouTube", ""),
        url,
        currentTime: video ? Math.floor(video.currentTime) : 0,
      });
      return true;
    }
    if (msg.type === "SEEK_TO") {
      const video = document.querySelector("video");
      if (video) {
        video.currentTime = Number(msg.seconds || 0);
        video.play().catch(() => {});
      }
      sendResponse({ ok: true });
      return true;
    }
  });

  loadAndApply();
})();
