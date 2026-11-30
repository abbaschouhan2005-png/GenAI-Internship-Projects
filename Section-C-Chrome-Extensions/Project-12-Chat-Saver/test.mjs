import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ChatSaverCore = require("./chat-core.js");

const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.equal(manifest.manifest_version, 3);

assert.equal(ChatSaverCore.sanitizeFilename("Explain RAG Simply! (2026)"), "explain-rag-simply-2026");

const messages = Array.from({ length: 50 }, (_, i) => ({
  role: i % 2 === 0 ? "user" : "assistant",
  markdown: i % 2 === 0 ? `Question ${i}` : "```python\ndef retrieve(query):\n    return query\n```\n\n| A | B |\n| --- | --- |\n| 1 | 2 |",
}));
const md = ChatSaverCore.formatChatAsMarkdown("Explain RAG Simply", messages);
assert.ok(md.includes("```python\ndef retrieve(query):"));
assert.ok(md.includes("| A | B |"));
assert.equal((md.match(/## /g) || []).length, 50, "All 50 messages must be preserved");

console.log("ALL PROJECT 12 CHAT SAVER TESTS PASSED!");
