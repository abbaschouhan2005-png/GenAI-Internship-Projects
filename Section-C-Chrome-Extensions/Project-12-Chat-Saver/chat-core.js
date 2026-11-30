(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.ChatSaverCore = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function sanitizeFilename(title) {
    return (
      String(title || "ai-chat")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 64) || "ai-chat"
    );
  }

  function formatChatAsMarkdown(title, messages) {
    const lines = [`# ${title || "AI Conversation"}`, ""];
    messages.forEach((m) => {
      const roleLabel = m.role === "user" ? "🧑 User" : "🤖 Assistant";
      lines.push(`## ${roleLabel}`, "", m.markdown.trim(), "");
    });
    return lines.join("\n").trim() + "\n";
  }

  function formatChatAsPrintableHtml(title, messages) {
    const esc = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const body = messages
      .map(
        (m) => `<section class="turn ${m.role}">
          <div class="role">${m.role === "user" ? "User" : "Assistant"}</div>
          <div class="content">${m.html || `<pre>${esc(m.markdown)}</pre>`}</div>
        </section>`
      )
      .join("\n");
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>
        body{font-family:system-ui,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#111827;line-height:1.55;}
        h1{border-bottom:2px solid #e5e7eb;padding-bottom:8px;}
        .turn{margin:16px 0;padding:12px 16px;border-radius:10px;border:1px solid #e5e7eb;break-inside:avoid;}
        .turn.user{background:#f8fafc;}
        .role{font-weight:700;font-size:12px;text-transform:uppercase;color:#4f46e5;margin-bottom:6px;}
        pre{background:#0f172a;color:#f8fafc;padding:12px;border-radius:8px;overflow-x:auto;font-size:12.5px;}
        code{font-family:ui-monospace,Consolas,monospace;}
        table{border-collapse:collapse;width:100%;margin:10px 0;}
        th,td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left;}
        th{background:#f1f5f9;}
      </style></head><body>
      <h1>${esc(title)}</h1>${body}
      <script>window.onload=()=>setTimeout(()=>window.print(),250);</script>
      </body></html>`;
  }

  return { sanitizeFilename, formatChatAsMarkdown, formatChatAsPrintableHtml };
});
