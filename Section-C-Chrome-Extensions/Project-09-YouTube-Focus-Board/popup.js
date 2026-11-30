(() => {
  const { formatTimestamp, isGateUnlocked } = window.YfbUtils;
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

  let activeTabId = null;
  let videoCtx = null;

  const els = {
    todayTime: document.getElementById("todayTime"),
    gateStatus: document.getElementById("gateStatus"),
    swShorts: document.getElementById("swShorts"),
    swRecs: document.getElementById("swRecs"),
    swComments: document.getElementById("swComments"),
    swGate: document.getElementById("swGate"),
    addVideoBtn: document.getElementById("addVideoBtn"),
    studyList: document.getElementById("studyList"),
    curTsLabel: document.getElementById("curTsLabel"),
    noteInput: document.getElementById("noteInput"),
    saveNoteBtn: document.getElementById("saveNoteBtn"),
    notesList: document.getElementById("notesList"),
  };

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function render() {
    chrome.storage.local.get(DEFAULTS, (cfg) => {
      els.swShorts.checked = Boolean(cfg.hideShorts);
      els.swRecs.checked = Boolean(cfg.hideRecs);
      els.swComments.checked = Boolean(cfg.hideComments);
      els.swGate.checked = Boolean(cfg.gateEnabled);

      const mins = Math.round(((cfg.timeByDate || {})[todayKey()] || 0) / 60);
      els.todayTime.textContent = `Today: ${mins} min`;

      if (!cfg.gateEnabled) {
        els.gateStatus.textContent = "Gate Off";
      } else if (isGateUnlocked(cfg.gateUntilMs)) {
        const left = Math.max(1, Math.ceil((cfg.gateUntilMs - Date.now()) / 60000));
        els.gateStatus.textContent = `Unlocked (${left}m)`;
      } else {
        els.gateStatus.textContent = "Locked";
      }

      // Study List
      els.studyList.innerHTML = "";
      (cfg.studyList || []).forEach((item, idx) => {
        const li = document.createElement("li");
        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = Boolean(item.done);
        cb.addEventListener("change", () => {
          cfg.studyList[idx].done = cb.checked;
          chrome.storage.local.set({ studyList: cfg.studyList });
        });

        const btn = document.createElement("button");
        btn.className = `link-btn${item.done ? " done-txt" : ""}`;
        btn.textContent = item.title;
        btn.addEventListener("click", () => {
          if (activeTabId) chrome.tabs.update(activeTabId, { url: item.url });
          else chrome.tabs.create({ url: item.url });
        });

        const del = document.createElement("button");
        del.className = "del-btn";
        del.textContent = "✕";
        del.addEventListener("click", () => {
          cfg.studyList.splice(idx, 1);
          chrome.storage.local.set({ studyList: cfg.studyList }, render);
        });

        li.append(cb, btn, del);
        els.studyList.appendChild(li);
      });

      // Notes for current video
      els.notesList.innerHTML = "";
      const vKey = videoCtx?.videoId || "general";
      const notes = (cfg.notesByVideo || {})[vKey] || [];
      notes.forEach((n, idx) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.className = "link-btn";
        btn.textContent = `${formatTimestamp(n.time)} · ${n.text}`;
        btn.addEventListener("click", () => {
          if (activeTabId && videoCtx?.videoId) {
            chrome.tabs.sendMessage(activeTabId, { type: "SEEK_TO", seconds: n.time });
          }
        });
        const del = document.createElement("button");
        del.className = "del-btn";
        del.textContent = "✕";
        del.addEventListener("click", () => {
          notes.splice(idx, 1);
          cfg.notesByVideo[vKey] = notes;
          chrome.storage.local.set({ notesByVideo: cfg.notesByVideo }, render);
        });
        li.append(btn, del);
        els.notesList.appendChild(li);
      });
    });
  }

  [
    [els.swShorts, "hideShorts"],
    [els.swRecs, "hideRecs"],
    [els.swComments, "hideComments"],
    [els.swGate, "gateEnabled"],
  ].forEach(([el, key]) => {
    el.addEventListener("change", () => {
      chrome.storage.local.set({ [key]: el.checked }, render);
    });
  });

  els.addVideoBtn.addEventListener("click", () => {
    if (!videoCtx?.videoId) return;
    chrome.storage.local.get({ studyList: [] }, (res) => {
      const list = res.studyList || [];
      if (!list.some((x) => x.videoId === videoCtx.videoId)) {
        list.unshift({ videoId: videoCtx.videoId, title: videoCtx.title, url: videoCtx.url, done: false });
        chrome.storage.local.set({ studyList: list }, render);
      }
    });
  });

  els.saveNoteBtn.addEventListener("click", () => {
    const text = els.noteInput.value.trim();
    if (!text) return;
    const vKey = videoCtx?.videoId || "general";
    const time = videoCtx?.currentTime || 0;
    chrome.storage.local.get({ notesByVideo: {} }, (res) => {
      const map = res.notesByVideo || {};
      map[vKey] = map[vKey] || [];
      map[vKey].push({ time, text });
      map[vKey].sort((a, b) => a.time - b.time);
      els.noteInput.value = "";
      chrome.storage.local.set({ notesByVideo: map }, render);
    });
  });

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (tab) {
      activeTabId = tab.id;
      if (tab.url && tab.url.includes("youtube.com")) {
        chrome.tabs.sendMessage(tab.id, { type: "GET_VIDEO_CONTEXT" }, (resp) => {
          if (chrome.runtime.lastError || !resp) return render();
          videoCtx = resp;
          els.curTsLabel.textContent = formatTimestamp(resp.currentTime);
          render();
        });
        return;
      }
    }
    render();
  });
})();
