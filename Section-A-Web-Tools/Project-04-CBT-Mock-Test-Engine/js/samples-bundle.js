window.CBT_BUILT_IN_SAMPLES = {
  jee15: {
    title: "JEE Foundation Mock Test (15 Questions)",
    durationMinutes: 20,
    positiveMarks: 4,
    negativeMarks: 1,
    questions: [
      { id: "P1", subject: "Physics", prompt: "What is the SI unit of electric charge?", options: ["Volt", "Coulomb", "Ohm", "Tesla"], answerIndex: 1, explanation: "Electric charge is measured in Coulombs (C)." },
      { id: "P2", subject: "Physics", prompt: "Which law states that entropy of an isolated system never decreases?", options: ["Zeroth Law", "First Law", "Second Law", "Boyle's Law"], answerIndex: 2, explanation: "The Second Law of Thermodynamics defines entropy increase." },
      { id: "P3", subject: "Physics", prompt: "For a Carnot engine operating between 600 K and 300 K, what is its maximum efficiency?", options: ["25%", "50%", "66.7%", "75%"], answerIndex: 1, explanation: "eta = 1 - 300/600 = 0.5 = 50%." },
      { id: "P4", subject: "Physics", prompt: "Dimension of Planck's constant is identical to that of:", options: ["Linear momentum", "Angular momentum", "Torque", "Power"], answerIndex: 1, explanation: "Both h and angular momentum have dimensions [M L^2 T^-1]." },
      { id: "P5", subject: "Physics", prompt: "Escape velocity from Earth's surface is approximately:", options: ["7.9 km/s", "9.8 km/s", "11.2 km/s", "15.0 km/s"], answerIndex: 2, explanation: "sqrt(2gR) is ~11.2 km/s." },
      { id: "C1", subject: "Chemistry", prompt: "Which hybridisation corresponds to a tetrahedral geometry like CH4?", options: ["sp", "sp2", "sp3", "sp3d2"], answerIndex: 2, explanation: "Methane has 4 sigma bonds and sp3 hybridisation." },
      { id: "C2", subject: "Chemistry", prompt: "What is the pH of a neutral aqueous solution at 25°C?", options: ["0", "5", "7", "14"], answerIndex: 2, explanation: "[H+] = 10^-7 M gives pH = 7." },
      { id: "C3", subject: "Chemistry", prompt: "Which gas is evolved when zinc reacts with dilute H2SO4?", options: ["Oxygen", "Hydrogen", "Sulfur dioxide", "Nitrogen"], answerIndex: 1, explanation: "Zn + H2SO4 -> ZnSO4 + H2." },
      { id: "C4", subject: "Chemistry", prompt: "The most electronegative element in the periodic table is:", options: ["Oxygen", "Chlorine", "Fluorine", "Nitrogen"], answerIndex: 2, explanation: "Fluorine has Pauling electronegativity 3.98." },
      { id: "C5", subject: "Chemistry", prompt: "Ideal gas equation is given by:", options: ["PV = nRT", "P/V = nRT", "PT = nRV", "PV = RT/n"], answerIndex: 0, explanation: "PV = nRT relates pressure, volume, moles, and temperature." },
      { id: "M1", subject: "Mathematics", prompt: "What is the derivative of sin(x) with respect to x?", options: ["-cos(x)", "cos(x)", "tan(x)", "-sin(x)"], answerIndex: 1, explanation: "d/dx(sin x) = cos x." },
      { id: "M2", subject: "Mathematics", prompt: "If log10(x) = 3, what is x?", options: ["30", "100", "300", "1000"], answerIndex: 3, explanation: "10^3 = 1000." },
      { id: "M3", subject: "Mathematics", prompt: "Sum of first 10 natural numbers is:", options: ["45", "50", "55", "60"], answerIndex: 2, explanation: "10 * 11 / 2 = 55." },
      { id: "M4", subject: "Mathematics", prompt: "Determinant of the 2x2 identity matrix is:", options: ["0", "1", "2", "-1"], answerIndex: 1, explanation: "1*1 - 0*0 = 1." },
      { id: "M5", subject: "Mathematics", prompt: "Value of lim (x->0) sin(x)/x is:", options: ["0", "1", "Infinity", "Undefined"], answerIndex: 1, explanation: "Standard trigonometric limit equals 1." }
    ]
  },
  cs6: {
    title: "CS & GenAI Rapid Check (6 Questions)",
    durationMinutes: 10,
    positiveMarks: 2,
    negativeMarks: 0.5,
    questions: [
      { id: "CS1", subject: "Algorithms", prompt: "Time complexity of binary search on a sorted array of N elements is:", options: ["O(1)", "O(log N)", "O(N)", "O(N log N)"], answerIndex: 1 },
      { id: "CS2", subject: "Algorithms", prompt: "Which data structure operates in FIFO order?", options: ["Stack", "Queue", "Binary Heap", "Trie"], answerIndex: 1 },
      { id: "CS3", subject: "Systems", prompt: "Which HTTP status code indicates a resource was not found?", options: ["200", "301", "404", "500"], answerIndex: 2 },
      { id: "CS4", subject: "Systems", prompt: "Which browser API persists key-value strings across page reloads offline?", options: ["sessionStorage only", "localStorage", "fetch()", "history.pushState"], answerIndex: 1 },
      { id: "AI1", subject: "GenAI", prompt: "In attention mechanisms, Q, K, and V stand for:", options: ["Query, Key, Value", "Queue, Kernel, Vector", "Quantile, Key, Variance", "Query, Knowledge, Vertex"], answerIndex: 0 },
      { id: "AI2", subject: "GenAI", prompt: "What does RAG stand for in LLM applications?", options: ["Random Attention Graph", "Retrieval-Augmented Generation", "Recursive Activation Gate", "Ranked Agent Grounding"], answerIndex: 1 }
    ]
  }
};
