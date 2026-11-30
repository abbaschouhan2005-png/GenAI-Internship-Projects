chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("job-deadline-check", { periodInMinutes: 60 });
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "job-deadline-check") checkDeadlines();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === "CHECK_DEADLINES_NOW") {
    checkDeadlines(true).then((count) => sendResponse({ notified: count }));
    return true;
  }
});

async function checkDeadlines(forceTest = false) {
  const { jobs = [] } = await chrome.storage.local.get({ jobs: [] });
  const now = Date.now();
  let count = 0;

  for (const job of jobs) {
    if (!job.deadline || job.stage === "Result") continue;
    const due = Date.parse(job.deadline);
    if (!Number.isFinite(due)) continue;
    const hoursLeft = (due - now) / 3600000;
    if (hoursLeft >= -12 && hoursLeft <= 48) {
      chrome.notifications.create(`job-${job.id}`, {
        type: "basic",
        iconUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        title: `Deadline Soon: ${job.role}`,
        message: `${job.company || "Company"} · Due ${job.deadline}`,
        priority: 2,
      });
      count++;
    }
  }

  if (forceTest && count === 0) {
    chrome.notifications.create("job-test-reminder", {
      type: "basic",
      iconUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      title: "Job Clipper Reminder Active",
      message: "You will be notified 48 hours before any Saved/Applied job deadline!",
    });
  }
  return count;
}
