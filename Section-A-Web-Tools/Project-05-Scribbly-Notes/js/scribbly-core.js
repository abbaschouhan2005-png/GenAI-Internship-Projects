(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ScribblyCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function seededNoise(seed) {
    let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  /**
   * Word-wraps text into lines using a caller-supplied measureWidth(str) function,
   * then slices lines cleanly into pages with `linesPerPage` lines each so no line is
   * ever split across pages.
   */
  function paginateText(text, maxLineWidth, measureWidth, linesPerPage = 24) {
    const paragraphs = String(text || "").replace(/\r\n/g, "\n").split("\n");
    const allLines = [];

    for (const para of paragraphs) {
      if (para.trim() === "") {
        allLines.push("");
        continue;
      }
      const words = para.split(/\s+/);
      let current = "";
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (measureWidth(candidate) <= maxLineWidth) {
          current = candidate;
        } else {
          if (current) allLines.push(current);
          // Handle overly long single words gracefully
          if (measureWidth(word) > maxLineWidth) {
            let chunk = "";
            for (const ch of word) {
              if (measureWidth(chunk + ch) <= maxLineWidth) chunk += ch;
              else {
                if (chunk) allLines.push(chunk);
                chunk = ch;
              }
            }
            current = chunk;
          } else {
            current = word;
          }
        }
      }
      if (current) allLines.push(current);
    }

    if (allLines.length === 0) allLines.push("");

    const pages = [];
    for (let i = 0; i < allLines.length; i += linesPerPage) {
      pages.push(allLines.slice(i, i + linesPerPage));
    }
    return pages;
  }

  function wordJitter(pageIdx, lineIdx, wordIdx, intensity = 1.0) {
    const base = pageIdx * 997 + lineIdx * 53 + wordIdx * 17 + 1;
    const dy = (seededNoise(base) - 0.5) * 2.8 * intensity;
    const rotRad = ((seededNoise(base + 3) - 0.5) * 2.2 * intensity * Math.PI) / 180;
    const sizeDelta = (seededNoise(base + 7) - 0.5) * 1.4 * intensity;
    const gapDelta = (seededNoise(base + 11) - 0.5) * 2.5 * intensity;
    return { dy, rotRad, sizeDelta, gapDelta };
  }

  const SAMPLE_3PAGE_NOTES = `Thermodynamics & Fluid Mechanics — Revision Notes

1. Zeroth Law of Thermodynamics
If body A is in thermal equilibrium with body B, and body B is in thermal equilibrium with body C, then body A and body C are also in thermal equilibrium with each other. This law gives us the foundation for temperature measurement.

2. First Law of Thermodynamics
Energy can neither be created nor destroyed; it only transforms from one form to another.
Equation: dQ = dU + dW
For an ideal gas undergoing an isothermal process, dU = 0, therefore all heat supplied equals work done by the gas.

3. Carnot Cycle & Efficiency
A reversible Carnot engine operates between a hot reservoir at Th and a cold sink at Tc.
Maximum efficiency: eta = 1 - (Tc / Th)
Notice that no real engine can beat Carnot efficiency because real processes always involve friction, heat loss, and irreversibilities.

4. Entropy & Second Law
Entropy S is a measure of disorder or unavailable energy in a thermodynamic system.
For any spontaneous process in an isolated system: dS >= 0.
Equality holds only for an ideal reversible process.

5. Bernoulli's Principle in Fluid Flow
Along a streamline for steady, incompressible, inviscid flow:
P + 0.5 * rho * v^2 + rho * g * h = constant.
Applications include Venturi meters, pitot tubes, and aircraft wing lift estimation.

6. Heat Conduction (Fourier's Law)
Rate of heat transfer through a slab is proportional to area A and temperature gradient dT/dx:
Q_dot = -k * A * (dT / dx)
Here k is thermal conductivity in W/(m·K). Metals have high k due to free electrons.

7. Quick Formula Sheet for Exams
- Ideal Gas Law: P * V = n * R * T
- Mayer's Relation: Cp - Cv = R
- Adiabatic Process: P * V^gamma = constant
- Reynolds Number: Re = (rho * v * D) / mu (Laminar if Re < 2000)
- Stefan-Boltzmann Law: E = sigma * T^4

8. Study Reminder
Review worked examples on Rankine cycle, nozzle velocity calculations, and thermal boundary layers before Friday's mock test. Keep diagrams neat, label all units clearly, and double-check Kelvin conversions (+273.15) on every problem!`;

  return {
    paginateText,
    wordJitter,
    SAMPLE_3PAGE_NOTES,
  };
});
