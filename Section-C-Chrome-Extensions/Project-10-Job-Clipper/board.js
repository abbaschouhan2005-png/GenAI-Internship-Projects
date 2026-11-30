(() => {
  const { STAGES, exportJobsCsv, filterJobs, isDeadlineWithinHours } = window.ClipperCore;
  const boardGrid = document.getElementById("boardGrid");
  const searchInput = document.getElementById("searchInput");

  let jobs = [];

  function loadAndRender() {
    chrome.storage.local.get({ jobs: [] }, (res) => {
      jobs = res.jobs || [];
      render();
    });
  }

  function persist() {
    chrome.storage.local.set({ jobs });
  }

  function render() {
    const visible = filterJobs(jobs, searchInput.value);
    boardGrid.innerHTML = "";

    STAGES.forEach((stage) => {
      const col = document.createElement("section");
      col.className = "column";
      const stageJobs = visible.filter((j) => (j.stage || "Saved") === stage);
      col.innerHTML = `<div class="col-head"><span>${stage}</span><span class="count-pill">${stageJobs.length}</span></div>`;

      col.addEventListener("dragover", (e) => { e.preventDefault(); col.classList.add("drag-over"); });
      col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("drag-over");
        const id = e.dataTransfer.getData("text/plain");
        const found = jobs.find((j) => j.id === id);
        if (found) {
          found.stage = stage;
          persist();
          render();
        }
      });

      stageJobs.forEach((job) => {
        const card = document.createElement("article");
        card.className = "card";
        card.draggable = true;
        card.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", job.id));

        const dueSoon = job.stage !== "Result" && isDeadlineWithinHours(job.deadline, 48);

        card.innerHTML = `
          <input class="card-title" type="text" value="${(job.role || "").replace(/"/g, "&quot;")}" data-k="role" />
          <input type="text" placeholder="Company" value="${(job.company || "").replace(/"/g, "&quot;")}" data-k="company" />
          <input type="date" value="${job.deadline || ""}" data-k="deadline" />
          <input type="text" placeholder="Link URL" value="${(job.link || "").replace(/"/g, "&quot;")}" data-k="link" />
          <input type="text" placeholder="Notes / result..." value="${(job.notes || "").replace(/"/g, "&quot;")}" data-k="notes" />
          ${dueSoon ? `<div class="due-soon">⏰ Deadline within 48h!</div>` : ""}
          <div class="card-foot">
            <a href="${job.link || "#"}" target="_blank" rel="noopener">Open Link ↗</a>
            <button class="btn btn-sm" data-del="1">Delete</button>
          </div>
        `;

        card.querySelectorAll("[data-k]").forEach((inp) => {
          inp.addEventListener("change", () => {
            job[inp.dataset.k] = inp.value;
            persist();
            render();
          });
        });
        card.querySelector("[data-del]").addEventListener("click", () => {
          jobs = jobs.filter((x) => x.id !== job.id);
          persist();
          render();
        });

        col.appendChild(card);
      });

      boardGrid.appendChild(col);
    });
  }

  searchInput.addEventListener("input", render);

  document.getElementById("addManualBtn").addEventListener("click", () => {
    jobs.unshift({
      id: `job-${Date.now()}`,
      role: "New Internship",
      company: "Company Name",
      link: "https://",
      deadline: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      stage: "Saved",
      notes: "",
      savedAt: new Date().toISOString().slice(0, 10),
    });
    persist();
    render();
  });

  document.getElementById("testAlarmBtn").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "CHECK_DEADLINES_NOW" });
  });

  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    const csv = exportJobsCsv(jobs);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "job-applications.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  loadAndRender();
})();
