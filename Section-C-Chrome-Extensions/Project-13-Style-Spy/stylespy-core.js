(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.StyleSpyCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function rgbToHex(rgbStr) {
    const m = String(rgbStr || "").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i);
    if (!m) return null;
    if (m[4] !== undefined && Number(m[4]) === 0) return null; // skip fully transparent
    const toHex = (n) => Number(n).toString(16).padStart(2, "0");
    return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`.toLowerCase();
  }

  function rankEntries(scoreMap, limit = 8) {
    return Object.entries(scoreMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([key, score]) => ({ key, score: Math.round(score) }));
  }

  function exportKitAsCss(kit) {
    const colors = kit.colors || [];
    const fonts = kit.fonts || [];
    const headingFont = fonts[0]?.family || "system-ui, sans-serif";
    const bodyFont = fonts[1]?.family || headingFont;

    const lines = [
      `/* Style Spy Kit: ${kit.name || "Untitled"} */`,
      `:root {`,
      ...colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`),
      `  --font-heading: ${headingFont};`,
      `  --font-body: ${bodyFont};`,
      `}`,
      ``,
      `body {`,
      `  font-family: var(--font-body);`,
      colors[0] ? `  background-color: var(--color-1);` : "",
      colors[1] ? `  color: var(--color-2);` : "",
      `}`,
      `h1, h2, h3 {`,
      `  font-family: var(--font-heading);`,
      `}`,
    ].filter(Boolean);
    return lines.join("\n");
  }

  return { rgbToHex, rankEntries, exportKitAsCss };
});
