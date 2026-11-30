(() => {
  const { getGoblinMood, formatIdleAge, isProtectedTab, sortTabsOldestFirst } = window.GoblinCore;
  const KEEP_KEY = "tabGoblinKeepUrls";
  const SESS_KEY = "tabGoblinSessions";

  const els = {
    tabStats: document.getElementById("tabStats"),
    goblinStatus: document.getElementById("goblinStatus"),
    goblinAvatar: document.getElementById("goblinAvatar"),
    tabsList: document.getElementById("tabsList"),
    saveSessionBtn: document.getElementById("saveSessionBtn"),
    restoreSessionBtn: document.getElementById("restoreSessionBtn"),
    feedGoblinBtn: document.getElementById("feedGoblinBtn"),
    sessionsWrap: document.getElementById("sessionsWrap"),
    sessionsList: document.getElementById("sessionsList"),
  };

  function renderGoblinSvg(mood) {
    els.goblinAvatar.style.background = mood.color;
    const eyeRadius = mood.eyes === "wide" ? 6 : mood.eyes === "sleepy" ? 2 : 4.5;
    els.goblinAvatar.innerHTML = `
      <svg width="36" height="36" viewBox="0 0 36 36">
        <circle cx="12" cy="15" r="5" fill="#fff"/>
        <circle cx="24" cy="15" r="5" fill="#fff"/>
        <circle cx="12.5" cy="15" r="${eyeRadius}" fill="#111827"/>
        <circle cx="24.5" cy="15" r="${eyeRadius}" fill="#111827"/>
        <path d="M11 25 Q18 ${mood.state === "hungry" ? 21 : 29} 25 25" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      </svg>
    `;
  }

  function hasUnsavedFormInPage() {
    const inputs = document.querySelectorAll("input:not([type=hidden]):not([type=submit]):not([type=button]), textarea");
    for (const el of inputs) {
      if (el.type === "checkbox" || el.type === "radio") {
        if (el.checked !== el.defaultChecked) return true;
      } else if ((el.value || "").trim() !== (el.defaultValue || "").trim() && (el.value || "").trim().length > 0) {
        return true;
      }
    }
    return false;
  }

  async function refresh() {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const { [KEEP_KEY]: keepUrls = [], [SESS_KEY]: sessions = [] } = await chrome.storage.local.get({
      [KEEP_KEY]: [],
      [SESS_KEY]: [],
    });

    const asleepCount = tabs.filter((t) => t.discarded).length;
    const mood = getGoblinMood(tabs.length, asleepCount);
    els.tabStats.textContent = `${tabs.length} tabs open`;
    els.goblinStatus.textContent = `${asleepCount} asleep · ${mood.label}`;
    renderGoblinSvg(mood);

    const sorted = sortTabsOldestFirst(tabs);
    els.tabsList.innerHTML = "";
    sorted.forEach((tab) => {
      const kept = keepUrls.includes(tab.url);
      const row = document.createElement("div");
      row.className = `tab-row${tab.discarded ? " asleep" : ""}`;
      row.innerHTML = `
        <span class="tab-title" title="${(tab.title || "").replace(/"/g, "&quot;")}">${tab.discarded ? "💤 " : ""}${tab.title || tab.url}</span>
        <span class="tab-age">${formatIdleAge(tab.lastAccessed)}</span>
        <button class="keep-btn${kept ? " kept" : ""}">${kept ? "Keep" : "Pin"}</button>
      `;
      row.querySelector(".tab-title").addEventListener("click", () => {
        chrome.tabs.update(tab.id, { active: true });
      });
      row.querySelector(".keep-btn").addEventListener("click", async () => {
        const next = kept ? keepUrls.filter((u) => u !== tab.url) : [...keepUrls, tab.url];
        await chrome.storage.local.set({ [KEEP_KEY]: next });
        refresh();
      });
      els.tabsList.appendChild(row);
    });

    if (sessions.length) {
      els.sessionsWrap.hidden = false;
      els.sessionsList.innerHTML = "";
      sessions.slice(0, 4).forEach((s) => {
        const div = document.createElement("div");
        div.className = "sess-row";
        div.innerHTML = `<span>${s.name} (${s.urls.length} tabs)</span><button class="keep-btn">Restore</button>`;
        div.querySelector("button").addEventListener("click", () => {
          s.urls.forEach((u) => chrome.tabs.create({ url: u, active: false }));
        });
        els.sessionsList.appendChild(div);
      });
    } else {
      els.sessionsWrap.hidden = true;
    }
  }

  els.feedGoblinBtn.addEventListener("click", async () => {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const { [KEEP_KEY]: keepUrls = [] } = await chrome.storage.local.get({ [KEEP_KEY]: [] });

    for (const tab of tabs) {
      if (isProtectedTab(tab, keepUrls)) continue;
      // Protect any tab containing half-filled unsaved form fields!
      let dirtyForm = false;
      try {
        const [{ result }] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: hasUnsavedFormInPage,
        });
        dirtyForm = Boolean(result);
      } catch (_) {}
      if (!dirtyForm) {
        await chrome.tabs.discard(tab.id).catch(() => {});
      }
    }
    refresh();
  });

  els.saveSessionBtn.addEventListener("click", async () => {
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const urls = tabs.map((t) => t.url).filter((u) => u && (u.startsWith("http://") || u.startsWith("https://")));
    const { [SESS_KEY]: sessions = [] } = await chrome.storage.local.get({ [SESS_KEY]: [] });
    sessions.unshift({ name: `Session ${new Date().toLocaleTimeString()}`, urls });
    await chrome.storage.local.set({ [SESS_KEY]: sessions.slice(0, 10) });
    refresh();
  });

  els.restoreSessionBtn.addEventListener("click", async () => {
    const { [SESS_KEY]: sessions = [] } = await chrome.storage.local.get({ [SESS_KEY]: [] });
    if (!sessions.length) return;
    sessions[0].urls.forEach((u) => chrome.tabs.create({ url: u, active: false }));
  });

  refresh();
})();
