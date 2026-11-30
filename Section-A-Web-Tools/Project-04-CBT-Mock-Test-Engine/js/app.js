(() => {
  const STORAGE_KEY = "cbt-mock-test-active-session-v1";
  const { normalizeExam, parseCsvQuestions, evaluateExam, getPaletteStatus, formatClock } = window.CbtCore;

  let state = null; // { exam, session }
  let tickHandle = null;

  const els = {
    examTitle: document.getElementById("examTitle"),
    timerPill: document.getElementById("timerPill"),
    timerText: document.getElementById("timerText"),
    submitExamBtn: document.getElementById("submitExamBtn"),
    newExamBtn: document.getElementById("newExamBtn"),
    launcherView: document.getElementById("launcherView"),
    examView: document.getElementById("examView"),
    resultView: document.getElementById("resultView"),
    questionFileInput: document.getElementById("questionFileInput"),
    startSample1Btn: document.getElementById("startSample1Btn"),
    startSample2Btn: document.getElementById("startSample2Btn"),
    subjectTabs: document.getElementById("subjectTabs"),
    qMeta: document.getElementById("qMeta"),
    qMarking: document.getElementById("qMarking"),
    qPrompt: document.getElementById("qPrompt"),
    optionsList: document.getElementById("optionsList"),
    markReviewBtn: document.getElementById("markReviewBtn"),
    clearResponseBtn: document.getElementById("clearResponseBtn"),
    prevQBtn: document.getElementById("prevQBtn"),
    saveNextBtn: document.getElementById("saveNextBtn"),
    paletteGrid: document.getElementById("paletteGrid"),
    paletteCounts: document.getElementById("paletteCounts"),
    resultSubtitle: document.getElementById("resultSubtitle"),
    kpiGrid: document.getElementById("kpiGrid"),
    subjectTable: document.getElementById("subjectTable"),
    questionReviewTable: document.getElementById("questionReviewTable"),
  };

  function saveState() {
    if (!state) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function startNewExam(rawExam) {
    const exam = normalizeExam(rawExam);
    state = {
      exam,
      session: {
        currentIndex: 0,
        remainingSec: exam.durationMinutes * 60,
        answers: {},
        marked: {},
        visited: { 0: true },
        timeSpentSec: {},
        submitted: false,
      },
    };
    saveState();
    enterExamView();
  }

  function enterExamView() {
    els.launcherView.hidden = true;
    els.resultView.hidden = true;
    els.examView.hidden = false;
    els.timerPill.hidden = false;
    els.submitExamBtn.hidden = false;
    els.newExamBtn.hidden = false;
    els.examTitle.textContent = state.exam.title;

    renderExamScreen();
    startTimer();
  }

  function startTimer() {
    clearInterval(tickHandle);
    updateTimerDisplay();
    tickHandle = setInterval(() => {
      if (!state || state.session.submitted) {
        clearInterval(tickHandle);
        return;
      }
      state.session.remainingSec = Math.max(0, state.session.remainingSec - 1);
      const idx = state.session.currentIndex;
      state.session.timeSpentSec[idx] = (state.session.timeSpentSec[idx] || 0) + 1;
      saveState();
      updateTimerDisplay();
      if (state.session.remainingSec <= 0) {
        submitExam(true);
      }
    }, 1000);
  }

  function updateTimerDisplay() {
    const rem = state.session.remainingSec;
    els.timerText.textContent = formatClock(rem);
    els.timerPill.classList.toggle("urgent", rem <= 60);
  }

  function goToQuestion(idx) {
    if (idx < 0 || idx >= state.exam.questions.length) return;
    state.session.currentIndex = idx;
    state.session.visited[idx] = true;
    saveState();
    renderExamScreen();
  }

  function renderExamScreen() {
    const { exam, session } = state;
    const idx = session.currentIndex;
    const q = exam.questions[idx];
    session.visited[idx] = true;

    // Subject tabs
    els.subjectTabs.innerHTML = "";
    exam.subjects.forEach((sub) => {
      const btn = document.createElement("button");
      btn.className = `sub-tab${q.subject === sub ? " active" : ""}`;
      btn.textContent = sub;
      btn.addEventListener("click", () => {
        const firstIdx = exam.questions.findIndex((item) => item.subject === sub);
        if (firstIdx >= 0) goToQuestion(firstIdx);
      });
      els.subjectTabs.appendChild(btn);
    });

    els.qMeta.textContent = `${q.subject} · Q${idx + 1} of ${exam.questions.length}`;
    els.qMarking.textContent = `+${q.positiveMarks} right, −${q.negativeMarks} wrong`;
    els.qPrompt.textContent = q.prompt;

    const letters = ["A", "B", "C", "D", "E", "F"];
    els.optionsList.innerHTML = "";
    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.className = `option-btn${session.answers[idx] === optIdx ? " selected" : ""}`;
      btn.innerHTML = `<strong>${letters[optIdx] || optIdx + 1}.</strong> <span>${optText.replace(/</g, "&lt;")}</span>`;
      btn.addEventListener("click", () => {
        session.answers[idx] = optIdx;
        saveState();
        renderExamScreen();
      });
      els.optionsList.appendChild(btn);
    });

    els.prevQBtn.disabled = idx === 0;
    els.saveNextBtn.textContent = idx === exam.questions.length - 1 ? "Save (Last Q)" : "Save & Next ▶";

    // Question palette
    els.paletteGrid.innerHTML = "";
    let ansCount = 0;
    let markCount = 0;
    exam.questions.forEach((_, i) => {
      const st = getPaletteStatus(session, i);
      if (st === "answered" || st === "answered-marked") ansCount++;
      if (st === "marked" || st === "answered-marked") markCount++;

      const b = document.createElement("button");
      b.className = `p-btn st-${st}${i === idx ? " current" : ""}`;
      b.textContent = String(i + 1);
      b.addEventListener("click", () => goToQuestion(i));
      els.paletteGrid.appendChild(b);
    });
    els.paletteCounts.textContent = `Answered: ${ansCount} / ${exam.questions.length} · Marked: ${markCount}`;
  }

  function submitExam(auto = false) {
    clearInterval(tickHandle);
    state.session.submitted = true;
    saveState();

    const report = evaluateExam(state.exam, state.session);
    if (window.InternshipDB) {
      window.InternshipDB.save("project-04", "exam_results", `exam-${Date.now()}`, {
        title: state.exam.title,
        totalScore: report.totalScore,
        maxScore: report.maxScore,
        accuracyPct: report.accuracyPct,
        correct: report.correct,
        wrong: report.wrong,
        unattempted: report.unattempted,
      });
    }
    els.examView.hidden = true;
    els.timerPill.hidden = true;
    els.submitExamBtn.hidden = true;
    els.resultView.hidden = false;
    els.newExamBtn.hidden = false;

    els.resultSubtitle.textContent = `${state.exam.title} · ${auto ? "Auto-submitted on timer expiry" : "Submitted by candidate"}`;

    els.kpiGrid.innerHTML = `
      <div class="kpi"><div class="val">${report.totalScore} / ${report.maxScore}</div><div class="lbl">Total Score</div></div>
      <div class="kpi"><div class="val">${report.accuracyPct}%</div><div class="lbl">Accuracy</div></div>
      <div class="kpi"><div class="val">${report.correct} / ${report.wrong} / ${report.unattempted}</div><div class="lbl">Right / Wrong / Skipped</div></div>
      <div class="kpi"><div class="val">${report.avgTimePerQ}s</div><div class="lbl">Avg Time / Question</div></div>
    `;

    els.subjectTable.innerHTML = `
      <thead><tr><th>Subject</th><th>Questions</th><th>Correct</th><th>Wrong</th><th>Skipped</th><th>Score</th><th>Time</th></tr></thead>
      <tbody>
        ${Object.entries(report.bySubject)
          .map(
            ([sub, s]) => `<tr>
              <td><strong>${sub}</strong></td>
              <td>${s.total}</td>
              <td>${s.correct}</td>
              <td>${s.wrong}</td>
              <td>${s.unattempted}</td>
              <td>${s.score} / ${s.maxScore}</td>
              <td>${s.timeSec}s</td>
            </tr>`
          )
          .join("")}
      </tbody>
    `;

    const letters = ["A", "B", "C", "D", "E"];
    els.questionReviewTable.innerHTML = `
      <thead><tr><th>#</th><th>Subject</th><th>Question</th><th>Your Answer</th><th>Correct</th><th>Marks</th><th>Time</th></tr></thead>
      <tbody>
        ${report.perQuestion
          .map((r) => {
            const yours = r.chosen !== null && r.chosen !== undefined ? letters[r.chosen] : "—";
            const corr = letters[r.answerIndex] ?? r.answerIndex;
            const cls = r.status === "correct" ? "tag-correct" : r.status === "wrong" ? "tag-wrong" : "tag-skip";
            return `<tr>
              <td>${r.index + 1}</td>
              <td>${r.subject}</td>
              <td>${r.prompt.replace(/</g, "&lt;")}${r.explanation ? `<br><small class="muted">${r.explanation}</small>` : ""}</td>
              <td class="${cls}">${yours}</td>
              <td><strong>${corr}</strong></td>
              <td class="${cls}">${r.delta > 0 ? `+${r.delta}` : r.delta}</td>
              <td>${r.timeSec}s</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    `;
  }

  // Event wiring
  els.markReviewBtn.addEventListener("click", () => {
    const idx = state.session.currentIndex;
    state.session.marked[idx] = !state.session.marked[idx];
    saveState();
    if (idx < state.exam.questions.length - 1) goToQuestion(idx + 1);
    else renderExamScreen();
  });

  els.clearResponseBtn.addEventListener("click", () => {
    delete state.session.answers[state.session.currentIndex];
    saveState();
    renderExamScreen();
  });

  els.prevQBtn.addEventListener("click", () => goToQuestion(state.session.currentIndex - 1));
  els.saveNextBtn.addEventListener("click", () => {
    const idx = state.session.currentIndex;
    if (idx < state.exam.questions.length - 1) goToQuestion(idx + 1);
    else renderExamScreen();
  });

  els.submitExamBtn.addEventListener("click", () => {
    if (window.confirm("Submit test now and view your scorecard?")) submitExam(false);
  });

  els.newExamBtn.addEventListener("click", () => {
    clearInterval(tickHandle);
    localStorage.removeItem(STORAGE_KEY);
    state = null;
    els.examView.hidden = true;
    els.resultView.hidden = true;
    els.timerPill.hidden = true;
    els.submitExamBtn.hidden = true;
    els.newExamBtn.hidden = true;
    els.launcherView.hidden = false;
    els.examTitle.textContent = "Select or Load a Question File";
  });

  els.startSample1Btn.addEventListener("click", () => startNewExam(window.CBT_BUILT_IN_SAMPLES.jee15));
  els.startSample2Btn.addEventListener("click", () => startNewExam(window.CBT_BUILT_IN_SAMPLES.cs6));

  els.questionFileInput.addEventListener("change", async () => {
    const f = els.questionFileInput.files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const raw = f.name.toLowerCase().endsWith(".csv")
        ? parseCsvQuestions(text, f.name.replace(/\.csv$/i, ""))
        : JSON.parse(text);
      startNewExam(raw);
    } catch (err) {
      alert(`Could not load question file: ${err.message}`);
    }
  });

  // Restore mid-test session on page refresh!
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      state = JSON.parse(saved);
      if (state?.exam && state?.session) {
        if (state.session.submitted) submitExam(false);
        else enterExamView();
      }
    }
  } catch (_) {}
})();
