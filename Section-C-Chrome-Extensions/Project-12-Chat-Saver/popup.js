function extractConversationInPage() {
  function nodeToMarkdown(node) {
    if (!node) return "";
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return "";

    const tag = node.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "button") return "";

    if (tag === "pre") {
      const codeEl = node.querySelector("code");
      const cls = codeEl?.className || "";
      const m = cls.match(/language-([a-z0-9_+-]+)/i);
      const lang = m ? m[1] : "";
      const code = (codeEl ? codeEl.textContent : node.textContent).replace(/\n+$/, "");
      return `\n\`\`\`${lang}\n${code}\n\`\`\`\n\n`;
    }
    if (tag === "code" && node.parentElement?.tagName.toLowerCase() !== "pre") {
      return `\`${node.textContent}\``;
    }
    if (/^h[1-6]$/.test(tag)) {
      const lvl = "#".repeat(Number(tag[1]));
      return `\n${lvl} ${childrenMd(node).trim()}\n\n`;
    }
    if (tag === "table") {
      const rows = Array.from(node.querySelectorAll("tr")).map((tr) =>
        Array.from(tr.querySelectorAll("th,td")).map((c) => c.textContent.replace(/\s+/g, " ").trim().replace(/\|/g, "\\|"))
      );
      if (!rows.length) return "";
      const cols = Math.max(...rows.map((r) => r.length));
      const pad = (r) => [...r, ...Array(Math.max(0, cols - r.length)).fill("")];
      const head = `| ${pad(rows[0]).join(" | ")} |`;
      const sep = `| ${Array(cols).fill("---").join(" | ")} |`;
      const body = rows.slice(1).map((r) => `| ${pad(r).join(" | ")} |`).join("\n");
      return `\n${head}\n${sep}\n${body}\n\n`;
    }
    if (tag === "ul" || tag === "ol") {
      const items = Array.from(node.children)
        .filter((c) => c.tagName.toLowerCase() === "li")
        .map((li, i) => `${tag === "ol" ? `${i + 1}.` : "-"} ${childrenMd(li).trim()}`);
      return `\n${items.join("\n")}\n\n`;
    }
    if (tag === "p") return `${childrenMd(node).trim()}\n\n`;
    if (tag === "br") return "\n";
    if (tag === "strong" || tag === "b") return `**${childrenMd(node)}**`;
    if (tag === "em" || tag === "i") return `*${childrenMd(node)}*`;
    if (tag === "a") return `[${childrenMd(node)}](${node.getAttribute("href") || ""})`;
    if (tag === "blockquote") return `\n> ${childrenMd(node).trim().replace(/\n/g, "\n> ")}\n\n`;

    return childrenMd(node);
  }

  function childrenMd(el) {
    return Array.from(el.childNodes).map(nodeToMarkdown).join("");
  }

  const host = location.hostname;
  const messages = [];

  // 1. ChatGPT (chatgpt.com / chat.openai.com)
  const gptTurns = document.querySelectorAll("[data-message-author-role]");
  if (gptTurns.length) {
    gptTurns.forEach((el) => {
      const role = el.getAttribute("data-message-author-role") === "user" ? "user" : "assistant";
      messages.push({ role, markdown: nodeToMarkdown(el).trim(), html: el.innerHTML });
    });
  }

  // 2. Claude (claude.ai)
  if (!messages.length && host.includes("claude.ai")) {
    const turns = document.querySelectorAll("[data-testid='user-message'], .font-claude-message");
    turns.forEach((el) => {
      const role = el.getAttribute("data-testid") === "user-message" ? "user" : "assistant";
      messages.push({ role, markdown: nodeToMarkdown(el).trim(), html: el.innerHTML });
    });
  }

  // 3. Gemini (gemini.google.com)
  if (!messages.length && host.includes("gemini.google.com")) {
    const turns = document.querySelectorAll("user-query, model-response");
    turns.forEach((el) => {
      const role = el.tagName.toLowerCase() === "user-query" ? "user" : "assistant";
      messages.push({ role, markdown: nodeToMarkdown(el).trim(), html: el.innerHTML });
    });
  }

  // 4. Generic fallback for any other AI chat / page
  if (!messages.length) {
    const generic = document.querySelectorAll("[data-role], .message, article");
    generic.forEach((el, idx) => {
      const role = el.dataset.role === "user" || idx % 2 === 0 ? "user" : "assistant";
      const md = nodeToMarkdown(el).trim();
      if (md) messages.push({ role, markdown: md, html: el.innerHTML });
    });
  }

  const title = (document.title || "AI Chat").replace(/\s*[-|]\s*(ChatGPT|Claude|Gemini).*$/i, "").trim() || "AI Chat";
  return { title, messages };
}

(() => {
  const { sanitizeFilename, formatChatAsMarkdown, formatChatAsPrintableHtml } = window.ChatSaverCore;
  const statsEl = document.getElementById("stats");
  const msgListEl = document.getElementById("msgList");
  const titleInp = document.getElementById("titleInp");

  let extracted = { title: "AI Chat", messages: [] };

  function getSelectedMessages() {
    const checks = Array.from(msgListEl.querySelectorAll("input[type='checkbox']"));
    if (!checks.length) return extracted.messages;
    return extracted.messages.filter((_, i) => checks[i]?.checked);
  }

  function renderMessages() {
    const codeCount = extracted.messages.reduce((n, m) => n + (m.markdown.match(/```/g)?.length || 0) / 2, 0);
    statsEl.textContent = `Messages: ${extracted.messages.length} · Code blocks: ${Math.floor(codeCount)}`;
    titleInp.value = extracted.title;
    msgListEl.innerHTML = "";
    extracted.messages.forEach((m, i) => {
      const row = document.createElement("label");
      row.className = "msg-item";
      const preview = m.markdown.replace(/\s+/g, " ").slice(0, 56);
      row.innerHTML = `<input type="checkbox" checked /> <strong>${m.role === "user" ? "You" : "AI"} #${i + 1}:</strong> ${preview}`;
      msgListEl.appendChild(row);
    });
  }

  chrome.tabs.query({ active: true, currentWindow: true }, async ([tab]) => {
    if (!tab?.id) return;
    try {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: extractConversationInPage,
      });
      if (result) extracted = result;
    } catch (_) {}
    renderMessages();
  });

  document.getElementById("saveMdBtn").addEventListener("click", () => {
    const chosen = getSelectedMessages();
    if (!chosen.length) return;
    const title = titleInp.value.trim() || extracted.title;
    const md = formatChatAsMarkdown(title, chosen);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${sanitizeFilename(title)}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  document.getElementById("savePdfBtn").addEventListener("click", () => {
    const chosen = getSelectedMessages();
    if (!chosen.length) return;
    const title = titleInp.value.trim() || extracted.title;
    const html = formatChatAsPrintableHtml(title, chosen);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    chrome.tabs.create({ url });
  });
})();
