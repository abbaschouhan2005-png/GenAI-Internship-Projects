(() => {
  let projects = [];
  let activeSec = "ALL";

  const els = {
    grid: document.getElementById("projectsGrid"),
    search: document.getElementById("searchInput"),
    pills: document.getElementById("filterPills"),
    dbStatus: document.getElementById("dbStatusBadge"),
    dbSummary: document.getElementById("dbSummary"),
    dbBody: document.querySelector("#dbTable tbody"),
    apiBaseInp: document.getElementById("apiBaseInp"),
    saveApiBtn: document.getElementById("saveApiBtn"),
    syncDbBtn: document.getElementById("syncDbBtn"),
    exportDbBtn: document.getElementById("exportDbBtn"),
  };

  function renderProjects() {
    const q = els.search.value.trim().toLowerCase();
    const filtered = projects.filter((p) => {
      const secOk = activeSec === "ALL" || p.section === activeSec;
      const qOk = !q || p.title.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || p.sectionLabel.toLowerCase().includes(q);
      return secOk && qOk;
    });

    els.grid.innerHTML = "";
    filtered.forEach((p) => {
      const card = document.createElement("article");
      card.className = "p-card";
      const mainHref = p.launchUrl || p.downloadUrl;
      const dlAttr = p.downloadUrl ? "download" : "";

      card.innerHTML = `
        <div class="p-top">
          <span class="sec-tag">Section ${p.section} · ${p.sectionLabel}</span>
          <span>#${p.num} · ${p.difficulty}</span>
        </div>
        <h3>${p.title}</h3>
        <p class="p-desc">${p.desc}</p>
        <div class="p-actions">
          <a class="btn btn-primary" href="${mainHref}" ${dlAttr}>${p.launchLabel}</a>
          ${p.secondaryUrl ? `<a class="btn" href="${p.secondaryUrl}">${p.secondaryLabel}</a>` : ""}
        </div>
      `;
      els.grid.appendChild(card);
    });
  }

  async function refreshDb() {
    if (!window.InternshipDB) return;
    let backendOnline = false;
    const base = window.InternshipDB.getApiBase();
    if (base !== null) {
      try {
        const res = await fetch(`${base}/api/health`);
        if (res.ok) backendOnline = true;
      } catch (_) {}
    }

    const records = await window.InternshipDB.list();
    els.dbStatus.textContent = backendOnline
      ? `Unified DB: SQLite + IndexedDB Sync (${records.length} records)`
      : `Unified DB: Offline IndexedDB Mode (${records.length} records)`;

    const countsByProj = {};
    records.forEach((r) => (countsByProj[r.project] = (countsByProj[r.project] || 0) + 1));
    els.dbSummary.innerHTML = Object.keys(countsByProj).length
      ? Object.entries(countsByProj)
          .map(([k, v]) => `<div class="stat-chip"><strong>${k}</strong>: ${v} record(s)</div>`)
          .join("")
      : `<div class="stat-chip">No records saved yet — open any project above (e.g. CBT Mock Test, Bill Book, Auto Rally, /viva) and your data will appear here live!</div>`;

    els.dbBody.innerHTML = "";
    records.slice(0, 25).forEach((r) => {
      const tr = document.createElement("tr");
      const preview = JSON.stringify(r.data).slice(0, 75);
      tr.innerHTML = `
        <td><strong>${r.project}</strong></td>
        <td>${r.collection}</td>
        <td><code>${r.id}</code></td>
        <td>${preview.replace(/</g, "&lt;")}</td>
        <td>${(r.updatedAt || "").slice(0, 19).replace("T", " ")}</td>
        <td><button class="btn btn-sm">Delete</button></td>
      `;
      tr.querySelector("button").addEventListener("click", async () => {
        await window.InternshipDB.remove(r.project, r.collection, r.id);
        refreshDb();
      });
      els.dbBody.appendChild(tr);
    });
  }

  els.pills.querySelectorAll(".f-btn").forEach((b) => {
    b.addEventListener("click", () => {
      els.pills.querySelectorAll(".f-btn").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      activeSec = b.dataset.sec;
      renderProjects();
    });
  });

  els.search.addEventListener("input", renderProjects);

  els.saveApiBtn.addEventListener("click", () => {
    window.InternshipDB.setApiBase(els.apiBaseInp.value);
    refreshDb();
  });

  els.syncDbBtn.addEventListener("click", async () => {
    await window.InternshipDB.syncAllLocalToServer();
    refreshDb();
  });

  els.exportDbBtn.addEventListener("click", async () => {
    const records = await window.InternshipDB.list();
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), records }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "genai-internship-unified-db.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  if (window.InternshipDB) {
    window.InternshipDB.onUpdate(refreshDb);
  }

  fetch("projects-manifest.json")
    .then((r) => r.json())
    .then((data) => {
      projects = data;
      renderProjects();
    });

  refreshDb();
})();
