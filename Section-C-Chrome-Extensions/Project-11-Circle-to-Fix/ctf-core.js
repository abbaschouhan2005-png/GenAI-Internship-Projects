(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CtfCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function buildCssSelector(elInfo) {
    if (!elInfo) return "body";
    if (elInfo.id) return `#${elInfo.id}`;
    const tag = (elInfo.tagName || "div").toLowerCase();
    const classes = (elInfo.classes || []).slice(0, 3).map((c) => `.${c}`).join("");
    return `${tag}${classes}`;
  }

  function formatCodingAgentPrompt({ url, viewport, selector, outerHtml, styles, note }) {
    const cleanHtml = String(outerHtml || "").replace(/\s+/g, " ").trim().slice(0, 360);
    return [
      `Fix UI issue in \`${selector}\`: ${note || "Visual layout/styling bug"}`,
      ``,
      `Page: ${url} (${viewport.width}×${viewport.height})`,
      `Element selector: \`${selector}\``,
      styles ? `Computed styles: display=${styles.display}, fontSize=${styles.fontSize}, color=${styles.color}, bg=${styles.backgroundColor}, box=${styles.width}×${styles.height}` : "",
      `HTML snippet:`,
      "```html",
      cleanHtml,
      "```",
      `Annotated screenshot attached/downloaded.`,
    ]
      .filter(Boolean)
      .join("\n");
  }

  return { buildCssSelector, formatCodingAgentPrompt };
});
