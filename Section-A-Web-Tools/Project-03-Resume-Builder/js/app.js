(() => {
  const STORAGE_KEY = "resume-builder-state-v1";
  const {
    SECTION_LABELS,
    createEmptyResume,
    createLongSampleResume,
    serializeResume,
    parseResumeJson,
    reorderSectionList,
  } = window.ResumeCore;

  function loadInitial() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return parseResumeJson(saved);
    } catch (_) {}
    return createEmptyResume();
  }

  let resume = loadInitial();

  const els = {
    templateSelect: document.getElementById("templateSelect"),
    loadLongSampleBtn: document.getElementById("loadLongSampleBtn"),
    saveJsonBtn: document.getElementById("saveJsonBtn"),
    loadJsonInput: document.getElementById("loadJsonInput"),
    exportPdfBtn: document.getElementById("exportPdfBtn"),
    sectionOrderList: document.getElementById("sectionOrderList"),
    pName: document.getElementById("pName"),
    pHeadline: document.getElementById("pHeadline"),
    pEmail: document.getElementById("pEmail"),
    pPhone: document.getElementById("pPhone"),
    pLocation: document.getElementById("pLocation"),
    pLinks: document.getElementById("pLinks"),
    pSummary: document.getElementById("pSummary"),
    pSkills: document.getElementById("pSkills"),
    pAchievements: document.getElementById("pAchievements"),
    expEditor: document.getElementById("expEditor"),
    projEditor: document.getElementById("projEditor"),
    eduEditor: document.getElementById("eduEditor"),
    addExpBtn: document.getElementById("addExpBtn"),
    addProjBtn: document.getElementById("addProjBtn"),
    addEduBtn: document.getElementById("addEduBtn"),
    resumeSheet: document.getElementById("resumeSheet"),
  };

  function persist() {
    localStorage.setItem(STORAGE_KEY, serializeResume(resume));
    if (window.InternshipDB) {
      clearTimeout(persist._t);
      persist._t = setTimeout(() => {
        window.InternshipDB.save("project-03", "resumes", "active-resume", {
          fullName: resume.profile.fullName,
          template: resume.template,
          resume,
        });
      }, 600);
    }
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function renderOrderList() {
    els.sectionOrderList.innerHTML = "";
    resume.sectionOrder.forEach((key, idx) => {
      const li = document.createElement("li");
      li.className = "order-item";
      li.draggable = true;
      li.innerHTML = `<span>☰ ${SECTION_LABELS[key]}</span>`;

      const actions = document.createElement("div");
      actions.className = "order-actions";
      const up = document.createElement("button");
      up.className = "btn btn-sm";
      up.textContent = "↑";
      up.disabled = idx === 0;
      up.addEventListener("click", () => {
        resume.sectionOrder = reorderSectionList(resume.sectionOrder, idx, idx - 1);
        syncAndRender();
      });

      const down = document.createElement("button");
      down.className = "btn btn-sm";
      down.textContent = "↓";
      down.disabled = idx === resume.sectionOrder.length - 1;
      down.addEventListener("click", () => {
        resume.sectionOrder = reorderSectionList(resume.sectionOrder, idx, idx + 1);
        syncAndRender();
      });
      actions.append(up, down);
      li.appendChild(actions);

      li.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", String(idx)));
      li.addEventListener("dragover", (e) => {
        e.preventDefault();
        li.classList.add("drag-over");
      });
      li.addEventListener("dragleave", () => li.classList.remove("drag-over"));
      li.addEventListener("drop", (e) => {
        e.preventDefault();
        li.classList.remove("drag-over");
        const from = parseInt(e.dataTransfer.getData("text/plain"), 10);
        if (Number.isFinite(from) && from !== idx) {
          resume.sectionOrder = reorderSectionList(resume.sectionOrder, from, idx);
          syncAndRender();
        }
      });

      els.sectionOrderList.appendChild(li);
    });
  }

  function renderRepeatEditors() {
    // Experience
    els.expEditor.innerHTML = "";
    resume.experience.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "repeat-item";
      box.innerHTML = `
        <input type="text" placeholder="Role title" value="${esc(item.title)}" data-k="title" />
        <input type="text" placeholder="Company / Organization" value="${esc(item.org)}" data-k="org" />
        <input type="text" placeholder="Dates (e.g. May 2026 - Jul 2026)" value="${esc(item.period)}" data-k="period" />
        <textarea rows="2" placeholder="Bullets (one per line)" data-k="bullets">${esc((item.bullets || []).join("\n"))}</textarea>
        <button class="btn btn-sm btn-danger" type="button">Remove</button>
      `;
      box.querySelectorAll("[data-k]").forEach((inp) => {
        inp.addEventListener("input", () => {
          const k = inp.dataset.k;
          item[k] = k === "bullets" ? inp.value.split("\n").filter(Boolean) : inp.value;
          persist();
          renderPreview();
        });
      });
      box.querySelector("button").addEventListener("click", () => {
        resume.experience.splice(idx, 1);
        syncAndRender();
      });
      els.expEditor.appendChild(box);
    });

    // Projects
    els.projEditor.innerHTML = "";
    resume.projects.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "repeat-item";
      box.innerHTML = `
        <input type="text" placeholder="Project Title" value="${esc(item.title)}" data-k="title" />
        <input type="text" placeholder="Tech Stack" value="${esc(item.tech)}" data-k="tech" />
        <input type="text" placeholder="Link" value="${esc(item.link)}" data-k="link" />
        <textarea rows="2" placeholder="Bullets (one per line)" data-k="bullets">${esc((item.bullets || []).join("\n"))}</textarea>
        <button class="btn btn-sm btn-danger" type="button">Remove</button>
      `;
      box.querySelectorAll("[data-k]").forEach((inp) => {
        inp.addEventListener("input", () => {
          const k = inp.dataset.k;
          item[k] = k === "bullets" ? inp.value.split("\n").filter(Boolean) : inp.value;
          persist();
          renderPreview();
        });
      });
      box.querySelector("button").addEventListener("click", () => {
        resume.projects.splice(idx, 1);
        syncAndRender();
      });
      els.projEditor.appendChild(box);
    });

    // Education
    els.eduEditor.innerHTML = "";
    resume.education.forEach((item, idx) => {
      const box = document.createElement("div");
      box.className = "repeat-item";
      box.innerHTML = `
        <input type="text" placeholder="Degree" value="${esc(item.degree)}" data-k="degree" />
        <input type="text" placeholder="School / University" value="${esc(item.school)}" data-k="school" />
        <input type="text" placeholder="Period" value="${esc(item.period)}" data-k="period" />
        <input type="text" placeholder="GPA / Coursework" value="${esc(item.detail)}" data-k="detail" />
        <button class="btn btn-sm btn-danger" type="button">Remove</button>
      `;
      box.querySelectorAll("[data-k]").forEach((inp) => {
        inp.addEventListener("input", () => {
          item[inp.dataset.k] = inp.value;
          persist();
          renderPreview();
        });
      });
      box.querySelector("button").addEventListener("click", () => {
        resume.education.splice(idx, 1);
        syncAndRender();
      });
      els.eduEditor.appendChild(box);
    });
  }

  function renderSectionHtml(key) {
    if (key === "summary" && resume.summary.trim()) {
      return `<div class="r-section-block"><h2 class="r-sec-title">Summary</h2><p class="r-para">${esc(resume.summary)}</p></div>`;
    }
    if (key === "skills" && resume.skills.trim()) {
      const pills = resume.skills.split(",").map((s) => s.trim()).filter(Boolean);
      return `<div class="r-section-block"><h2 class="r-sec-title">Skills</h2><div class="skill-pills">${pills
        .map((s) => `<span class="skill-pill">${esc(s)}</span>`)
        .join("")}</div></div>`;
    }
    if (key === "experience" && resume.experience.length) {
      return `<div class="r-section-block"><h2 class="r-sec-title">Experience</h2>${resume.experience
        .map(
          (e) => `<div class="r-entry">
            <div class="r-entry-head"><span>${esc(e.title)}</span><span>${esc(e.period)}</span></div>
            <div class="r-entry-sub">${esc(e.org)}</div>
            <ul class="r-bullets">${(e.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
          </div>`
        )
        .join("")}</div>`;
    }
    if (key === "projects" && resume.projects.length) {
      return `<div class="r-section-block"><h2 class="r-sec-title">Projects</h2>${resume.projects
        .map(
          (p) => `<div class="r-entry">
            <div class="r-entry-head"><span>${esc(p.title)}</span><span>${esc(p.tech)}</span></div>
            ${p.link ? `<div class="r-entry-sub">${esc(p.link)}</div>` : ""}
            <ul class="r-bullets">${(p.bullets || []).map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
          </div>`
        )
        .join("")}</div>`;
    }
    if (key === "education" && resume.education.length) {
      return `<div class="r-section-block"><h2 class="r-sec-title">Education</h2>${resume.education
        .map(
          (ed) => `<div class="r-entry">
            <div class="r-entry-head"><span>${esc(ed.degree)}</span><span>${esc(ed.period)}</span></div>
            <div class="r-entry-sub">${esc(ed.school)}</div>
            ${ed.detail ? `<p class="r-para">${esc(ed.detail)}</p>` : ""}
          </div>`
        )
        .join("")}</div>`;
    }
    if (key === "achievements" && resume.achievements.length) {
      return `<div class="r-section-block"><h2 class="r-sec-title">Achievements & Certifications</h2><ul class="r-bullets">${resume.achievements
        .map((a) => `<li>${esc(a)}</li>`)
        .join("")}</ul></div>`;
    }
    return "";
  }

  function renderPreview() {
    const p = resume.profile;
    const sheet = els.resumeSheet;
    sheet.className = `a4-sheet tpl-${resume.template}`;

    if (resume.template === "modern") {
      const sideKeys = new Set(["skills", "education"]);
      const sideHtml = resume.sectionOrder.filter((k) => sideKeys.has(k)).map(renderSectionHtml).join("");
      const mainHtml = resume.sectionOrder.filter((k) => !sideKeys.has(k)).map(renderSectionHtml).join("");
      sheet.innerHTML = `
        <aside class="m-sidebar">
          <div>
            <h1 class="r-name">${esc(p.fullName)}</h1>
            <p class="r-headline">${esc(p.headline)}</p>
            <div class="m-contact">
              <div>${esc(p.email)}</div>
              <div>${esc(p.phone)}</div>
              <div>${esc(p.location)}</div>
              <div>${esc(p.links)}</div>
            </div>
          </div>
          ${sideHtml}
        </aside>
        <div class="m-main">${mainHtml}</div>
      `;
    } else if (resume.template === "classic") {
      const bodyHtml = resume.sectionOrder.map(renderSectionHtml).join("");
      sheet.innerHTML = `
        <header class="c-header">
          <h1 class="r-name">${esc(p.fullName)}</h1>
          <div class="r-headline">${esc(p.headline)}</div>
          <div class="c-contact">${esc(p.email)} · ${esc(p.phone)} · ${esc(p.location)} · ${esc(p.links)}</div>
        </header>
        ${bodyHtml}
      `;
    } else {
      const bodyHtml = resume.sectionOrder.map(renderSectionHtml).join("");
      sheet.innerHTML = `
        <header class="min-header">
          <div>
            <h1 class="r-name">${esc(p.fullName)}</h1>
            <p class="r-headline">${esc(p.headline)}</p>
          </div>
          <div class="min-contact">
            <div>${esc(p.email)} · ${esc(p.phone)}</div>
            <div>${esc(p.location)}</div>
            <div>${esc(p.links)}</div>
          </div>
        </header>
        ${bodyHtml}
      `;
    }
  }

  function populateForm() {
    els.templateSelect.value = resume.template;
    els.pName.value = resume.profile.fullName;
    els.pHeadline.value = resume.profile.headline;
    els.pEmail.value = resume.profile.email;
    els.pPhone.value = resume.profile.phone;
    els.pLocation.value = resume.profile.location;
    els.pLinks.value = resume.profile.links;
    els.pSummary.value = resume.summary;
    els.pSkills.value = resume.skills;
    els.pAchievements.value = (resume.achievements || []).join("\n");
  }

  function syncAndRender() {
    persist();
    populateForm();
    renderOrderList();
    renderRepeatEditors();
    renderPreview();
  }

  // Bind scalar fields
  [
    ["pName", "fullName"],
    ["pHeadline", "headline"],
    ["pEmail", "email"],
    ["pPhone", "phone"],
    ["pLocation", "location"],
    ["pLinks", "links"],
  ].forEach(([elId, key]) => {
    els[elId].addEventListener("input", () => {
      resume.profile[key] = els[elId].value;
      persist();
      renderPreview();
    });
  });

  els.pSummary.addEventListener("input", () => {
    resume.summary = els.pSummary.value;
    persist();
    renderPreview();
  });

  els.pSkills.addEventListener("input", () => {
    resume.skills = els.pSkills.value;
    persist();
    renderPreview();
  });

  els.pAchievements.addEventListener("input", () => {
    resume.achievements = els.pAchievements.value.split("\n").map((s) => s.trim()).filter(Boolean);
    persist();
    renderPreview();
  });

  els.templateSelect.addEventListener("change", () => {
    resume.template = els.templateSelect.value;
    persist();
    renderPreview();
  });

  els.addExpBtn.addEventListener("click", () => {
    resume.experience.push({ title: "New Role", org: "Organization", period: "2026", bullets: ["Impact bullet"] });
    syncAndRender();
  });

  els.addProjBtn.addEventListener("click", () => {
    resume.projects.push({ title: "New Project", tech: "JavaScript", link: "", bullets: ["Key outcome"] });
    syncAndRender();
  });

  els.addEduBtn.addEventListener("click", () => {
    resume.education.push({ degree: "Degree", school: "Institution", period: "2023–2027", detail: "" });
    syncAndRender();
  });

  els.loadLongSampleBtn.addEventListener("click", () => {
    resume = createLongSampleResume();
    syncAndRender();
  });

  els.saveJsonBtn.addEventListener("click", () => {
    const blob = new Blob([serializeResume(resume)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(resume.profile.fullName || "resume").toLowerCase().replace(/\s+/g, "-")}.resume.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  els.loadJsonInput.addEventListener("change", async () => {
    const f = els.loadJsonInput.files?.[0];
    if (!f) return;
    try {
      resume = parseResumeJson(await f.text());
      syncAndRender();
    } catch (err) {
      alert(err.message);
    }
  });

  els.exportPdfBtn.addEventListener("click", () => {
    window.print();
  });

  syncAndRender();
})();
