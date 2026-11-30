(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.YfbUtils = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function formatTimestamp(seconds) {
    const s = Math.max(0, Math.floor(Number(seconds) || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function extractVideoId(urlStr) {
    try {
      const u = new URL(urlStr);
      if (u.pathname === "/watch") return u.searchParams.get("v");
      if (u.pathname.startsWith("/shorts/")) return u.pathname.split("/")[2] || null;
      return null;
    } catch (_) {
      return null;
    }
  }

  function isGateUnlocked(gateUntilMs, nowMs = Date.now()) {
    return Number(gateUntilMs || 0) > nowMs;
  }

  return { formatTimestamp, extractVideoId, isGateUnlocked };
});
