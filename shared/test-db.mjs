import assert from "node:assert/strict";
import { createDatabase, createAppServer } from "../server.mjs";

const db = createDatabase(":memory:");
const server = createAppServer(db);

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

try {
  // 1. Health endpoint
  const h = await (await fetch(`${base}/api/health`)).json();
  assert.equal(h.ok, true);
  assert.equal(h.engine, "node:sqlite");

  // 2. Write records from multiple projects into unified DB
  const put1 = await fetch(`${base}/api/db/project-04/exam_results/res-1`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { title: "JEE 15Q", score: 37, maxScore: 60 } }),
  });
  assert.equal(put1.status, 200);

  const put2 = await fetch(`${base}/api/db/project-07/bills/bill-101`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { billNumber: 101, total: 285 } }),
  });
  assert.equal(put2.status, 200);

  // 3. Query unified DB
  const all = await (await fetch(`${base}/api/db`)).json();
  assert.equal(all.records.length, 2);

  const stats = await (await fetch(`${base}/api/stats`)).json();
  assert.equal(stats.stats.length, 2);

  // 4. Delete record
  const del = await (await fetch(`${base}/api/db/project-07/bills/bill-101`, { method: "DELETE" })).json();
  assert.equal(del.deleted, true);

  console.log("ALL UNIFIED SQLITE DATABASE TESTS PASSED!");
} finally {
  server.close();
  db.close();
}
