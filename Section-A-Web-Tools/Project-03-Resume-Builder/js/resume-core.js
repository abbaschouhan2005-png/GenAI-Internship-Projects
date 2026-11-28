(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ResumeCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const DEFAULT_ORDER = ["summary", "experience", "projects", "education", "skills", "achievements"];

  const SECTION_LABELS = {
    summary: "Professional Summary",
    experience: "Experience",
    projects: "Projects",
    education: "Education",
    skills: "Skills",
    achievements: "Achievements & Certifications",
  };

  function createEmptyResume() {
    return {
      version: 1,
      template: "modern",
      sectionOrder: [...DEFAULT_ORDER],
      profile: {
        fullName: "Riya Sharma",
        headline: "Computer Science Undergraduate · GenAI & Full-Stack Builder",
        email: "riya.sharma@example.com",
        phone: "+91 98765 43210",
        location: "Pune, India",
        links: "github.com/riyasharma · linkedin.com/in/riyasharma",
      },
      summary:
        "Hands-on engineering student building offline-first web tools, browser extensions, and practical AI workflows. Focused on clean architecture, accessible UI, and verifiable software.",
      skills: "JavaScript (ES6+), HTML5/CSS3, Python, Node.js, SQL, Git, Chrome Extensions (MV3), PDF/Canvas APIs",
      experience: [
        {
          title: "GenAI Engineering Intern",
          org: "Bharat Space Education Research Centre",
          period: "Nov 2026 – Present",
          bullets: [
            "Built offline-first browser tools processing documents and exam assets locally with zero server uploads.",
            "Designed structured prompt logs and automated verification suites for every deliverable.",
          ],
        },
      ],
      projects: [
        {
          title: "PDF Studio (29 Offline Tools)",
          tech: "JavaScript, pdf-lib, pdf.js",
          link: "github.com/riyasharma/pdf-studio",
          bullets: [
            "Implemented page merging, splitting, true pixel-flattened redaction, form filling, and compression reporting.",
          ],
        },
        {
          title: "Form Photo Fixer",
          tech: "HTML5 Canvas, Binary-Search JPEG",
          link: "github.com/riyasharma/form-photo-fixer",
          bullets: [
            "Built face-guide cropper and exact-KB compressor meeting official SSC, NTA, GATE, and UPSC guidelines.",
          ],
        },
      ],
      education: [
        {
          degree: "B.Tech in Computer Science & Engineering",
          school: "Institute of Technology, Pune",
          period: "2023 – 2027",
          detail: "CGPA: 8.9 / 10.0 · Relevant Coursework: OS, DBMS, Computer Networks, Machine Learning",
        },
      ],
      achievements: [
        "Winner — Smart Campus Hackathon 2026 (Offline Accessibility Track)",
        "Published 6 open-source Manifest V3 Chrome productivity extensions",
      ],
    };
  }

  function createLongSampleResume() {
    const base = createEmptyResume();
    base.experience.push(
      {
        title: "Frontend Developer Intern",
        org: "Vayu Telemetry Labs",
        period: "May 2026 – Jul 2026",
        bullets: [
          "Rebuilt live sensor charting dashboard reducing frame drops by 62% on low-power laptops.",
          "Implemented offline CSV/JSON export and keyboard-first table navigation for lab engineers.",
          "Wrote unit tests covering 94% of data normalization utilities.",
        ],
      },
      {
        title: "Open Source Contributor",
        org: "Campus Tech Collective",
        period: "Jan 2025 – Apr 2026",
        bullets: [
          "Maintained student timetable & exam-prep web utilities used by 1,200+ peers during semester finals.",
          "Authored documentation and starter templates for new contributors.",
        ],
      }
    );
    base.projects.push(
      {
        title: "CBT Mock Test Engine",
        tech: "Vanilla JS, LocalStorage",
        link: "github.com/riyasharma/cbt-engine",
        bullets: [
          "Simulated real computer-based tests with section timers, negative marking, and reload-safe state persistence.",
          "Added per-question time analytics and multi-subject accuracy breakdown.",
        ],
      },
      {
        title: "YouTube Focus Board Extension",
        tech: "Chrome MV3, MutationObserver",
        link: "github.com/riyasharma/yt-focus-board",
        bullets: [
          "Removed Shorts and distracting feeds during study sessions while keeping timestamped video notes.",
        ],
      },
      {
        title: "Scribbly Notes Renderer",
        tech: "Canvas, Custom Local Fonts",
        link: "github.com/riyasharma/scribbly-notes",
        bullets: [
          "Converted typed study notes into multi-page lined/grid notebook sheets with natural jitter and PDF export.",
        ],
      }
    );
    base.education.push({
      degree: "Senior Secondary (Class XII · CBSE)",
      school: "Kendriya Vidyalaya",
      period: "2023",
      detail: "95.4% Aggregate (Physics, Chemistry, Mathematics, Computer Science)",
    });
    base.achievements.push(
      "Finalist — National Student Software Challenge 2025",
      "Completed 17/17 Week-2 GenAI Internship builds with full offline verification",
      "Technical Lead — College Coding & Robotics Society (2025–2026)"
    );
    return base;
  }

  function serializeResume(data) {
    return JSON.stringify(data, null, 2);
  }

  function parseResumeJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== "object" || !parsed.profile) {
      throw new Error("Invalid resume JSON file: missing profile object.");
    }
    const order = Array.isArray(parsed.sectionOrder)
      ? parsed.sectionOrder.filter((k) => DEFAULT_ORDER.includes(k))
      : [...DEFAULT_ORDER];
    for (const k of DEFAULT_ORDER) {
      if (!order.includes(k)) order.push(k);
    }
    return {
      version: 1,
      template: ["classic", "modern", "minimal"].includes(parsed.template) ? parsed.template : "modern",
      sectionOrder: order,
      profile: { ...createEmptyResume().profile, ...parsed.profile },
      summary: String(parsed.summary || ""),
      skills: String(parsed.skills || ""),
      experience: Array.isArray(parsed.experience) ? parsed.experience : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      education: Array.isArray(parsed.education) ? parsed.education : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  }

  function reorderSectionList(order, fromIndex, toIndex) {
    const copy = [...order];
    if (fromIndex < 0 || fromIndex >= copy.length || toIndex < 0 || toIndex >= copy.length) {
      return copy;
    }
    const [moved] = copy.splice(fromIndex, 1);
    copy.splice(toIndex, 0, moved);
    return copy;
  }

  return {
    DEFAULT_ORDER,
    SECTION_LABELS,
    createEmptyResume,
    createLongSampleResume,
    serializeResume,
    parseResumeJson,
    reorderSectionList,
  };
});
