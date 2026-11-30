(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.GoblinCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function getGoblinMood(openCount, asleepCount) {
    const awake = Math.max(0, openCount - asleepCount);
    if (asleepCount >= 20) return { state: "stuffed", label: "goblin is full", color: "#15803d", eyes: "wide" };
    if (awake >= 20) return { state: "hungry", label: "goblin is hungry!", color: "#ea580c", eyes: "eager" };
    if (asleepCount > 0) return { state: "happy", label: "goblin is content", color: "#0f766e", eyes: "chill" };
    return { state: "nap", label: "goblin is napping", color: "#475569", eyes: "sleepy" };
  }

  function formatIdleAge(lastAccessedMs, nowMs = Date.now()) {
    if (!lastAccessedMs) return "just now";
    const diffSec = Math.max(0, Math.floor((nowMs - lastAccessedMs) / 1000));
    if (diffSec < 60) return "just now";
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m old`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h old`;
    const days = Math.floor(hrs / 24);
    return `${days} day${days === 1 ? "" : "s"} old`;
  }

  function isProtectedTab(tab, keepUrls = []) {
    if (!tab || tab.active || tab.pinned || tab.audible || tab.discarded) return true;
    const url = String(tab.url || "");
    if (!url.startsWith("http://") && !url.startsWith("https://")) return true;
    return keepUrls.some((k) => url === k || (k.startsWith("host:") && url.includes(k.slice(5))));
  }

  function sortTabsOldestFirst(tabs) {
    return [...tabs].sort((a, b) => (a.lastAccessed || 0) - (b.lastAccessed || 0));
  }

  return { getGoblinMood, formatIdleAge, isProtectedTab, sortTabsOldestFirst };
});
