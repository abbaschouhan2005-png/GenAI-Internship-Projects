import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createDatabase, createAppServer } from "./server.mjs";

const db = createDatabase(":memory:");
const server = createAppServer(db);

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

try {
  // 1. Verify root portal & manifest
  const rootRes = await fetch(`${base}/`);
  assert.equal(rootRes.status, 200);
  const manifest = await (await fetch(`${base}/projects-manifest.json`)).json();
  assert.equal(manifest.length, 20, "Manifest must contain all 20 projects (3 Week 1 + 17 Week 2)");

  // 2. Verify every launchUrl, secondaryUrl, and downloadUrl returns HTTP 200 and exists on disk
  for (const proj of manifest) {
    const urls = [proj.launchUrl, proj.downloadUrl, proj.secondaryUrl].filter(Boolean);
    for (const rel of urls) {
      assert.ok(fs.existsSync(path.join(process.cwd(), rel)), `Missing file on disk: ${rel}`);
      const r = await fetch(`${base}/${rel}`);
      assert.equal(r.status, 200, `Expected HTTP 200 for /${rel}, got ${r.status}`);
    }
  }

  // 3. Verify shared DB client & SQLite API
  const dbClientRes = await fetch(`${base}/shared/internship-db.js`);
  assert.equal(dbClientRes.status, 200);

  const putRes = await fetch(`${base}/api/db/project-08/rally_scores/race-verify`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: { formatted: "0:42.1", coins: 18 } }),
  });
  assert.equal(putRes.status, 200);
  const getRes = await (await fetch(`${base}/api/db/project-08`)).json();
  assert.equal(getRes.records.length, 1);

  console.log("ALL 20 PROJECT ROUTES, EXTENSION ZIPS, AND UNIFIED DB ROUTES RETURNED HTTP 200!");
} finally {
  server.close();
  db.close();
}
