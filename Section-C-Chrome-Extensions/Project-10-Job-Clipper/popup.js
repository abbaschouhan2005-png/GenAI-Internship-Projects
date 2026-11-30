function extractJobDetailsFromPage() {
  let role = "";
  let company = "";
  let deadline = "";

  // 1. Check JSON-LD JobPosting schema (supported by LinkedIn, Greenhouse, Lever, Indeed, etc.)
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const data = JSON.parse(s.textContent);
      const list = Array.isArray(data) ? data : [data];
      const jp = list.find((d) => d && (d["@type"] === "JobPosting" || (Array.isArray(d["@type"]) && d["@type"].includes("JobPosting"))));
      if (jp) {
        role = jp.title || role;
        company = jp.hiringOrganization?.name || company;
        if (jp.validThrough) deadline = String(jp.validThrough).slice(0, 10);
      }
    } catch (_) {}
  }

  // 2. Site-specific DOM fallbacks (Internshala, LinkedIn, Greenhouse, Lever, generic h1)
  if (!role) {
    const rEl = document.querySelector(
      ".profile_on_detail_page, .job-details-jobs-unified-top-card__job-title, h1.app-title, .posting-headline h2, h1"
    );
    if (rEl) role = rEl.textContent.trim().replace(/\s+/g, " ");
  }
  if (!company) {
    const cEl = document.querySelector(
      ".company_name, .job-details-jobs-unified-top-card__company-name, .company-name, [data-company-name], meta[property='og:site_name']"
    );
    if (cEl) company = (cEl.content || cEl.textContent || "").trim().replace(/\s+/g, " ");
  }
  if (!role && document.title) role = document.title.split("|")[0].split("-")[0].trim();

  return { role: role.slice(0, 120), company: company.slice(0, 90), link: window.location.href, deadline };
}

(() => {
  const roleInp = document.getElementById("roleInp");
  const companyInp = document.getElementById("companyInp");
  const linkInp = document.getElementById("linkInp");
  const deadlineInp = document.getElementById("deadlineInp");
  const stageInp = document.getElementById("stageInp");

  const openBoard = () => chrome.tabs.create({ url: chrome.runtime.getURL("board.html") });
  document.getElementById("openBoardBtn").addEventListener("click", openBoard);
  document.getElementById("boardBtn").addEventListener("click", openBoard);

  chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
    const tab = tabs[0];
    if (!tab) return;
    linkInp.value = tab.url || "";
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractJobDetailsFromPage,
      });
      if (result) {
        roleInp.value = result.role || "";
        companyInp.value = result.company || "";
        linkInp.value = result.link || tab.url || "";
        if (result.deadline) deadlineInp.value = result.deadline;
      }
    } catch (_) {
      roleInp.value = tab.title || "";
    }
  });

  document.getElementById("saveBtn").addEventListener("click", () => {
    const job = {
      id: `job-${Date.now()}`,
      role: roleInp.value.trim() || "Untitled Role",
      company: companyInp.value.trim() || "Unknown Company",
      link: linkInp.value.trim(),
      deadline: deadlineInp.value,
      stage: stageInp.value,
      notes: "",
      savedAt: new Date().toISOString().slice(0, 10),
    };
    chrome.storage.local.get({ jobs: [] }, (res) => {
      const jobs = res.jobs || [];
      jobs.unshift(job);
      chrome.storage.local.set({ jobs }, () => {
        chrome.runtime.sendMessage({ type: "CHECK_DEADLINES_NOW" });
        openBoard();
      });
    });
  });
})();
