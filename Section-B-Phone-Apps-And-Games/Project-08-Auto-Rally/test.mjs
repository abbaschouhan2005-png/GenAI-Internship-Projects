import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const RallyCore = require("./js/rally-core.js");

const pts = RallyCore.sampleCircuitPoints(18);
assert.equal(pts.length, RallyCore.TRACK_WAYPOINTS.length * 18);

// Verify closed loop distance from last point to first point is smooth
const first = pts[0];
const last = pts[pts.length - 1];
assert.ok(Math.hypot(first.x - last.x, first.y - last.y) < 30, "Track spline should close smoothly");

// Verify checkpoint lap tracker advances 1 -> 2 -> 3 -> finished (4) over 3 full laps
const lapState = { lap: 1, nextSector: 1, sectorsCleared: 1 };
for (let lap = 1; lap <= 3; lap++) {
  for (let i = 0; i < pts.length; i++) {
    RallyCore.updateLapProgress(lapState, i, pts.length);
  }
}
// Cross the start/finish line at the end of Lap 3
RallyCore.updateLapProgress(lapState, 0, pts.length);
assert.equal(lapState.lap, 4, "After 3 full circuit traversals, lap counter should reach 4 (race finished)");
assert.equal(RallyCore.formatRaceTime(65320), "1:05.3");

console.log("ALL PROJECT 08 AUTO RALLY TESTS PASSED!");
