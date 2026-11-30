(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RallyCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  // Smooth closed circuit track waypoints in normalized [0..1000, 0..700] world space
  const TRACK_WAYPOINTS = [
    { x: 500, y: 580 }, // Start / Finish straight
    { x: 780, y: 580 },
    { x: 900, y: 470 },
    { x: 890, y: 240 },
    { x: 740, y: 120 },
    { x: 540, y: 140 },
    { x: 430, y: 250 },
    { x: 260, y: 130 },
    { x: 120, y: 220 },
    { x: 110, y: 460 },
    { x: 240, y: 580 },
  ];

  function sampleCircuitPoints(samplesPerSegment = 18) {
    const pts = [];
    const n = TRACK_WAYPOINTS.length;
    for (let i = 0; i < n; i++) {
      const p0 = TRACK_WAYPOINTS[(i - 1 + n) % n];
      const p1 = TRACK_WAYPOINTS[i];
      const p2 = TRACK_WAYPOINTS[(i + 1) % n];
      const p3 = TRACK_WAYPOINTS[(i + 2) % n];
      for (let s = 0; s < samplesPerSegment; s++) {
        const t = s / samplesPerSegment;
        const t2 = t * t;
        const t3 = t2 * t;
        const x =
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
        const y =
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
        pts.push({ x, y });
      }
    }
    return pts;
  }

  function nearestTrackIndex(x, y, trackPts) {
    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < trackPts.length; i++) {
      const dx = x - trackPts[i].x;
      const dy = y - trackPts[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    return { index: bestIdx, dist: Math.sqrt(bestD2) };
  }

  /**
   * 4-sector checkpoint lap tracker so a racer cannot double-count or skip laps.
   */
  function updateLapProgress(state, trackIndex, totalTrackPts) {
    const sector = Math.min(3, Math.floor((trackIndex / totalTrackPts) * 4));
    if (sector === state.nextSector) {
      state.sectorsCleared += 1;
      state.nextSector = (state.nextSector + 1) % 4;
      if (sector === 0 && state.sectorsCleared >= 4) {
        state.lap += 1;
        state.sectorsCleared = 0;
        return true; // Completed a lap!
      }
    }
    return false;
  }

  function formatRaceTime(ms) {
    const totalTenths = Math.floor(Math.max(0, ms) / 100);
    const tenths = totalTenths % 10;
    const totalSec = Math.floor(totalTenths / 10);
    const sec = totalSec % 60;
    const min = Math.floor(totalSec / 60);
    return `${min}:${String(sec).padStart(2, "0")}.${tenths}`;
  }

  return {
    TRACK_WAYPOINTS,
    sampleCircuitPoints,
    nearestTrackIndex,
    updateLapProgress,
    formatRaceTime,
  };
});
