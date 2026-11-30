(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CbtCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function normalizeExam(raw) {
    if (!raw || !Array.isArray(raw.questions) || raw.questions.length === 0) {
      throw new Error("Question file must contain a non-empty 'questions' array.");
    }
    const defaultPos = Number(raw.positiveMarks ?? 4);
    const defaultNeg = Number(raw.negativeMarks ?? 1);
    const questions = raw.questions.map((q, idx) => {
      if (!q.prompt || !Array.isArray(q.options) || q.options.length < 2) {
        throw new Error(`Question ${idx + 1} is missing 'prompt' or 'options'.`);
      }
      return {
        id: q.id ?? `Q${idx + 1}`,
        subject: String(q.subject || "General"),
        prompt: String(q.prompt),
        options: q.options.map(String),
        answerIndex: Number(q.answerIndex),
        positiveMarks: Number(q.positiveMarks ?? defaultPos),
        negativeMarks: Number(q.negativeMarks ?? defaultNeg),
        explanation: q.explanation ? String(q.explanation) : "",
      };
    });

    const subjects = [];
    for (const q of questions) {
      if (!subjects.includes(q.subject)) subjects.push(q.subject);
    }

    return {
      title: String(raw.title || "Mock Test"),
      durationMinutes: Math.max(1, Number(raw.durationMinutes || 30)),
      positiveMarks: defaultPos,
      negativeMarks: defaultNeg,
      subjects,
      questions,
    };
  }

  function parseCsvQuestions(csvText, title = "Imported CSV Test") {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error("CSV needs a header row and at least one question row.");
    const parseRow = (line) => {
      const cells = [];
      let cur = "";
      let inQ = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = !inQ;
        else if (ch === "," && !inQ) { cells.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      cells.push(cur.trim());
      return cells;
    };

    const headers = parseRow(lines[0]).map((h) => h.toLowerCase());
    const idxOf = (name) => headers.indexOf(name);
    const questions = lines.slice(1).map((line, i) => {
      const c = parseRow(line);
      const get = (k, fallback = "") => (idxOf(k) >= 0 ? c[idxOf(k)] ?? fallback : fallback);
      const options = [get("optiona"), get("optionb"), get("optionc"), get("optiond")].filter(Boolean);
      const ansRaw = get("answer", "0").toUpperCase();
      const letterMap = { A: 0, B: 1, C: 2, D: 3 };
      const answerIndex = ansRaw in letterMap ? letterMap[ansRaw] : Number(ansRaw);
      return {
        id: get("id", `Q${i + 1}`),
        subject: get("subject", "General"),
        prompt: get("prompt"),
        options,
        answerIndex,
        positiveMarks: Number(get("positive", "4") || 4),
        negativeMarks: Number(get("negative", "1") || 1),
        explanation: get("explanation", ""),
      };
    });

    return normalizeExam({ title, durationMinutes: Math.max(10, questions.length * 2), questions });
  }

  function evaluateExam(exam, session) {
    let totalScore = 0;
    let maxScore = 0;
    let correct = 0;
    let wrong = 0;
    let unattempted = 0;
    const bySubject = {};

    for (const sub of exam.subjects) {
      bySubject[sub] = { total: 0, correct: 0, wrong: 0, unattempted: 0, score: 0, maxScore: 0, timeSec: 0 };
    }

    const perQuestion = exam.questions.map((q, idx) => {
      const chosen = session.answers[idx];
      const timeSec = Math.round(session.timeSpentSec[idx] || 0);
      const subStat = bySubject[q.subject];
      subStat.total += 1;
      subStat.maxScore += q.positiveMarks;
      subStat.timeSec += timeSec;
      maxScore += q.positiveMarks;

      let status = "unattempted";
      let delta = 0;
      if (chosen === null || chosen === undefined) {
        unattempted += 1;
        subStat.unattempted += 1;
      } else if (chosen === q.answerIndex) {
        status = "correct";
        delta = q.positiveMarks;
        correct += 1;
        subStat.correct += 1;
      } else {
        status = "wrong";
        delta = -q.negativeMarks;
        wrong += 1;
        subStat.wrong += 1;
      }

      totalScore += delta;
      subStat.score += delta;

      return {
        index: idx,
        id: q.id,
        subject: q.subject,
        prompt: q.prompt,
        chosen,
        answerIndex: q.answerIndex,
        status,
        delta,
        timeSec,
        explanation: q.explanation,
      };
    });

    const attempted = correct + wrong;
    const accuracyPct = attempted > 0 ? +((correct / attempted) * 100).toFixed(1) : 0;
    const totalTimeSec = Object.values(session.timeSpentSec || {}).reduce((a, b) => a + b, 0);
    const avgTimePerQ = exam.questions.length ? +(totalTimeSec / exam.questions.length).toFixed(1) : 0;

    return {
      totalScore,
      maxScore,
      correct,
      wrong,
      unattempted,
      attempted,
      accuracyPct,
      totalTimeSec: Math.round(totalTimeSec),
      avgTimePerQ,
      bySubject,
      perQuestion,
    };
  }

  function getPaletteStatus(session, idx) {
    const visited = Boolean(session.visited[idx]);
    const answered = session.answers[idx] !== null && session.answers[idx] !== undefined;
    const marked = Boolean(session.marked[idx]);
    if (answered && marked) return "answered-marked";
    if (marked) return "marked";
    if (answered) return "answered";
    if (visited) return "not-answered";
    return "not-visited";
  }

  function formatClock(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  return {
    normalizeExam,
    parseCsvQuestions,
    evaluateExam,
    getPaletteStatus,
    formatClock,
  };
});
