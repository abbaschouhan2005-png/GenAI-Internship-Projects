(() => {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  const BEST_TIME_KEY = "auto-rally-best-ms-v1";
  const { sampleCircuitPoints, nearestTrackIndex, updateLapProgress, formatRaceTime } = window.RallyCore;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const track = sampleCircuitPoints(18);
  const ROAD_HALF_WIDTH = 44;

  const els = {
    coinsHud: document.getElementById("coinsHud"),
    lapHud: document.getElementById("lapHud"),
    timerHud: document.getElementById("timerHud"),
    bestHud: document.getElementById("bestHud"),
    muteBtn: document.getElementById("muteBtn"),
    restartBtn: document.getElementById("restartBtn"),
    overlayCard: document.getElementById("overlayCard"),
    overlayTitle: document.getElementById("overlayTitle"),
    overlayDesc: document.getElementById("overlayDesc"),
    startRaceBtn: document.getElementById("startRaceBtn"),
  };

  // Web Audio API synthesizer (100% offline, zero external mp3s)
  const Sound = (() => {
    let audioCtx = null;
    let muted = false;
    function ensure() {
      if (muted) return null;
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) audioCtx = new AC();
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    }
    function tone(freq, dur, type = "sine", vol = 0.09) {
      const ac = ensure();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    }
    return {
      isMuted: () => muted,
      toggleMute: () => { muted = !muted; return muted; },
      coin: () => { tone(880, 0.08, "triangle", 0.11); setTimeout(() => tone(1320, 0.12, "triangle", 0.1), 50); },
      boost: () => { tone(320, 0.18, "sawtooth", 0.08); setTimeout(() => tone(640, 0.25, "sawtooth", 0.08), 80); },
      crash: () => tone(110, 0.22, "square", 0.12),
      lap: () => { tone(523, 0.12); setTimeout(() => tone(659, 0.12), 110); setTimeout(() => tone(784, 0.2), 220); },
      win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.12), i * 110)),
    };
  })();

  const input = { left: false, right: false, up: false, down: false };
  let bestMs = Number(localStorage.getItem(BEST_TIME_KEY) || "0") || null;

  let race = null;

  function buildTrackEntities() {
    const coins = [];
    const obstacles = [];
    const powerups = [];

    for (let i = 10; i < track.length - 8; i += 14) {
      const p = track[i];
      const next = track[(i + 1) % track.length];
      const ang = Math.atan2(next.y - p.y, next.x - p.x) + Math.PI / 2;
      const offset = ((i % 28 === 10) ? 1 : -1) * 16;
      coins.push({ x: p.x + Math.cos(ang) * offset, y: p.y + Math.sin(ang) * offset, cooldown: 0 });
    }

    [26, 62, 102, 144, 174].forEach((idx, k) => {
      const p = track[idx % track.length];
      const next = track[(idx + 1) % track.length];
      const ang = Math.atan2(next.y - p.y, next.x - p.x) + Math.PI / 2;
      const side = (k % 2 === 0 ? 1 : -1) * 18;
      obstacles.push({ x: p.x + Math.cos(ang) * side, y: p.y + Math.sin(ang) * side, r: 12 });
    });

    [46, 128].forEach((idx) => {
      const p = track[idx % track.length];
      powerups.push({ x: p.x, y: p.y, cooldown: 0 });
    });

    return { coins, obstacles, powerups };
  }

  function resetRace(autoStart = false) {
    const ents = buildTrackEntities();
    const startPt = track[0];
    const nextPt = track[1];
    race = {
      running: autoStart,
      finished: false,
      elapsedMs: 0,
      coins: 0,
      lapState: { lap: 1, nextSector: 1, sectorsCleared: 1 },
      car: {
        x: startPt.x,
        y: startPt.y,
        angle: Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x),
        speed: 0,
        boostTimer: 0,
        invulnTimer: 0,
      },
      ...ents,
    };
    updateHud();
    if (!autoStart) els.overlayCard.hidden = false;
  }

  function updateHud() {
    els.coinsHud.textContent = String(race.coins);
    els.lapHud.textContent = `Lap ${Math.min(3, race.lapState.lap)} / 3`;
    els.timerHud.textContent = formatRaceTime(race.elapsedMs);
    els.bestHud.textContent = bestMs ? formatRaceTime(bestMs) : "—";
  }

  function step(dt) {
    if (!race || !race.running || race.finished) return;
    race.elapsedMs += dt * 1000;

    const c = race.car;
    if (c.boostTimer > 0) c.boostTimer = Math.max(0, c.boostTimer - dt);
    if (c.invulnTimer > 0) c.invulnTimer = Math.max(0, c.invulnTimer - dt);

    const { index, dist } = nearestTrackIndex(c.x, c.y, track);
    const onRoad = dist <= ROAD_HALF_WIDTH + 6;

    const maxSpeed = (c.boostTimer > 0 ? 350 : 235) * (onRoad ? 1 : 0.62);
    const accel = c.boostTimer > 0 ? 440 : 270;

    if (input.up) c.speed = Math.min(maxSpeed, c.speed + accel * dt);
    else if (input.down) c.speed = Math.max(-90, c.speed - 340 * dt);
    else c.speed *= Math.pow(0.18, dt);

    if (Math.abs(c.speed) > 8) {
      const steerFactor = (c.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(c.speed) / 90);
      const turnRate = 3.1;
      if (input.left) c.angle -= turnRate * steerFactor * dt;
      if (input.right) c.angle += turnRate * steerFactor * dt;
    }

    c.x = Math.max(24, Math.min(976, c.x + Math.cos(c.angle) * c.speed * dt));
    c.y = Math.max(24, Math.min(676, c.y + Math.sin(c.angle) * c.speed * dt));

    // Coins
    for (const coin of race.coins) {
      if (coin.cooldown > 0) { coin.cooldown -= dt; continue; }
      if (Math.hypot(c.x - coin.x, c.y - coin.y) < 24) {
        coin.cooldown = 8;
        race.coins += 1;
        Sound.coin();
      }
    }

    // Power-ups (Nitro Chai)
    for (const pw of race.powerups) {
      if (pw.cooldown > 0) { pw.cooldown -= dt; continue; }
      if (Math.hypot(c.x - pw.x, c.y - pw.y) < 26) {
        pw.cooldown = 10;
        c.boostTimer = 3.0;
        Sound.boost();
      }
    }

    // Fair obstacles with brief invulnerability blink
    if (c.invulnTimer <= 0) {
      for (const ob of race.obstacles) {
        if (Math.hypot(c.x - ob.x, c.y - ob.y) < ob.r + 13) {
          c.speed = -70;
          c.invulnTimer = 1.1;
          Sound.crash();
          break;
        }
      }
    }

    // Lap progress check
    const finishedLap = updateLapProgress(race.lapState, index, track.length);
    if (finishedLap) {
      if (race.lapState.lap > 3) {
        race.finished = true;
        race.running = false;
        Sound.win();
        const isNewBest = !bestMs || race.elapsedMs < bestMs;
        if (isNewBest) {
          bestMs = Math.round(race.elapsedMs);
          localStorage.setItem(BEST_TIME_KEY, String(bestMs));
        }
        if (window.InternshipDB) {
          window.InternshipDB.save("project-08", "rally_scores", `race-${Date.now()}`, {
            timeMs: Math.round(race.elapsedMs),
            formatted: formatRaceTime(race.elapsedMs),
            coins: race.coins,
            isNewBest,
          });
        }
        els.overlayTitle.textContent = "🏁 Checkered Flag!";
        els.overlayDesc.textContent = `Finished 3 laps in ${formatRaceTime(race.elapsedMs)} with ${race.coins} coins! ${
          isNewBest ? "🎉 NEW BEST TIME!" : `Best time: ${formatRaceTime(bestMs)}`
        }`;
        els.startRaceBtn.textContent = "Race Again";
        els.overlayCard.hidden = false;
      } else {
        Sound.lap();
      }
    }
    updateHud();
  }

  function draw() {
    // Grass
    ctx.fillStyle = "#166534";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Decorative track trees
    ctx.fillStyle = "#14532d";
    [[70, 80], [930, 80], [640, 360], [340, 410], [920, 620], [80, 630]].forEach(([tx, ty]) => {
      ctx.beginPath();
      ctx.arc(tx, ty, 28, 0, Math.PI * 2);
      ctx.fill();
    });

    // Outer white/red curb
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    track.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = "#ea580c";
    ctx.lineWidth = ROAD_HALF_WIDTH * 2 + 12;
    ctx.stroke();

    // Asphalt road
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = ROAD_HALF_WIDTH * 2;
    ctx.stroke();

    // Dashed centerline
    ctx.save();
    ctx.setLineDash([18, 18]);
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Start / Finish checkered line
    const s0 = track[0];
    const s1 = track[1];
    const sAng = Math.atan2(s1.y - s0.y, s1.x - s0.x);
    ctx.save();
    ctx.translate(s0.x, s0.y);
    ctx.rotate(sAng);
    for (let r = -ROAD_HALF_WIDTH; r < ROAD_HALF_WIDTH; r += 11) {
      ctx.fillStyle = Math.floor(r / 11) % 2 === 0 ? "#ffffff" : "#111827";
      ctx.fillRect(-5, r, 10, 11);
    }
    ctx.restore();

    // Coins
    for (const coin of race.coins) {
      if (coin.cooldown > 0) continue;
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(coin.x, coin.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ca8a04";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Powerups (Nitro Chai)
    for (const pw of race.powerups) {
      if (pw.cooldown > 0) continue;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(pw.x, pw.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚡", pw.x, pw.y + 1);
    }

    // Obstacles (Traffic Cones)
    for (const ob of race.obstacles) {
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Auto-rickshaw sprite
    const c = race.car;
    if (c.invulnTimer <= 0 || Math.floor(c.invulnTimer * 12) % 2 === 0) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);

      if (c.boostTimer > 0) {
        ctx.fillStyle = "#f97316";
        ctx.beginPath();
        ctx.moveTo(-18, -6);
        ctx.lineTo(-34 - Math.random() * 8, 0);
        ctx.lineTo(-18, 6);
        ctx.fill();
      }

      // Green body + yellow roof hood
      ctx.fillStyle = "#15803d";
      ctx.fillRect(-18, -11, 34, 22);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-15, -9, 24, 18);
      // Windshield
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(6, -7, 7, 14);
      // Front wheel nose
      ctx.fillStyle = "#111827";
      ctx.fillRect(15, -4, 6, 8);
      ctx.restore();
    }
  }

  // Input listeners (Keyboard + Multi-touch buttons)
  const keyMap = {
    ArrowLeft: "left", a: "left", A: "left",
    ArrowRight: "right", d: "right", D: "right",
    ArrowUp: "up", w: "up", W: "up",
    ArrowDown: "down", s: "down", S: "down",
  };
  window.addEventListener("keydown", (e) => {
    if (keyMap[e.key]) { input[keyMap[e.key]] = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", (e) => {
    if (keyMap[e.key]) input[keyMap[e.key]] = false;
  });

  document.querySelectorAll(".t-btn").forEach((btn) => {
    const k = btn.dataset.key;
    const setDown = (v) => { input[k] = v; btn.classList.toggle("active", v); };
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); setDown(true); });
    btn.addEventListener("pointerup", () => setDown(false));
    btn.addEventListener("pointercancel", () => setDown(false));
    btn.addEventListener("pointerleave", () => setDown(false));
  });

  els.muteBtn.addEventListener("click", () => {
    const m = Sound.toggleMute();
    els.muteBtn.textContent = m ? "🔇" : "🔊";
  });

  els.restartBtn.addEventListener("click", () => {
    els.overlayCard.hidden = true;
    resetRace(true);
  });

  els.startRaceBtn.addEventListener("click", () => {
    els.overlayCard.hidden = true;
    resetRace(true);
  });

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    step(dt);
    draw();
    requestAnimationFrame(loop);
  }

  resetRace(false);
  requestAnimationFrame(loop);
})();
