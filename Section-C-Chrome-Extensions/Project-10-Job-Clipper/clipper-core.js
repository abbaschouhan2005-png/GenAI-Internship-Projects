(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ClipperCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const STAGES = ["Saved", "Applied", "Interview", "Result"];

  function csvCell(val) {
    const s = String(val ?? "");
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function exportJobsCsv(jobs) {
    const header = ["Role", "Company", "Stage", "Deadline", "Link", "Notes", "Saved At"];
    const rows = jobs.map((j) =>
      [j.role, j.company, j.stage, j.deadline, j.link, j.notes || "", j.savedAt || ""].map(csvCell).join(",")
    );
    return [header.join(","), ...rows].join("\r\n");
  }

  function filterJobs(jobs, query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        (j.role || "").toLowerCase().includes(q) ||
        (j.company || "").toLowerCase().includes(q) ||
        (j.stage || "").toLowerCase().includes(q) ||
        (j.notes || "").toLowerCase().includes(q)
    );
  }

  function isDeadlineWithinHours(deadlineStr, hours = 48, nowMs = Date.now()) {
    if (!deadlineStr) return false;
    const ts = Date.parse(deadlineStr);
    if (!Number.isFinite(ts)) return false;
    const diff = ts - nowMs;
    return diff >= -86400000 && diff <= hours * 3600 * 1000;
  }

  return { STAGES, exportJobsCsv, filterJobs, isDeadlineWithinHours };
});
