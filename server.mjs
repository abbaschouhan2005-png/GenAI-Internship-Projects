import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);
const DB_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DB_DIR, "internship.db");

export function createDatabase(dbFilePath = DB_PATH) {
  if (dbFilePath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  }
  const db = new DatabaseSync(dbFilePath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS records (
      id TEXT NOT NULL,
      project TEXT NOT NULL,
      collection TEXT NOT NULL,
      payload TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (project, collection, id)
    );
    CREATE INDEX IF NOT EXISTS idx_records_project ON records(project, updated_at DESC);
  `);

  const upsertStmt = db.prepare(`
    INSERT INTO records (id, project, collection, payload, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(project, collection, id) DO UPDATE SET
      payload = excluded.payload,
      updated_at = excluded.updated_at
  `);

  const listAllStmt = db.prepare(`SELECT id, project, collection, payload, updated_at FROM records ORDER BY updated_at DESC`);
  const listProjStmt = db.prepare(`SELECT id, project, collection, payload, updated_at FROM records WHERE project = ? ORDER BY updated_at DESC`);
  const listColStmt = db.prepare(`SELECT id, project, collection, payload, updated_at FROM records WHERE project = ? AND collection = ? ORDER BY updated_at DESC`);
  const delStmt = db.prepare(`DELETE FROM records WHERE project = ? AND collection = ? AND id = ?`);
  const statsStmt = db.prepare(`SELECT project, collection, COUNT(*) as count, MAX(updated_at) as last_updated FROM records GROUP BY project, collection`);

  const parseRows = (rows) =>
    rows.map((r) => ({
      id: r.id,
      project: r.project,
      collection: r.collection,
      data: JSON.parse(r.payload),
      updatedAt: r.updated_at,
    }));

  return {
    upsert(project, collection, id, data) {
      const now = new Date().toISOString();
      const recId = String(id || `rec-${Date.now()}`);
      upsertStmt.run(recId, String(project), String(collection), JSON.stringify(data ?? {}), now);
      return { id: recId, project, collection, data, updatedAt: now };
    },
    list(project = null, collection = null) {
      if (project && collection) return parseRows(listColStmt.all(project, collection));
      if (project) return parseRows(listProjStmt.all(project));
      return parseRows(listAllStmt.all());
    },
    remove(project, collection, id) {
      const info = delStmt.run(project, collection, id);
      return info.changes > 0;
    },
    stats() {
      return statsStmt.all();
    },
    close() {
      db.close();
    },
  };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
  ".md": "text/markdown; charset=utf-8",
  ".pdf": "application/pdf",
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

export function createAppServer(db) {
  return http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    const parsedUrl = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    // Unified Database REST API
    if (pathname === "/api/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ ok: true, engine: "node:sqlite", records: db.list().length }));
    }

    if (pathname === "/api/stats") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ stats: db.stats() }));
    }

    if (pathname.startsWith("/api/db")) {
      const parts = pathname.replace(/^\/api\/db\/?/, "").split("/").filter(Boolean);
      const [project, collection, id] = parts;

      try {
        if (req.method === "GET") {
          const rows = db.list(project || null, collection || null);
          res.writeHead(200, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ records: rows }));
        }
        if (req.method === "POST" || req.method === "PUT") {
          const body = await readJsonBody(req);
          const p = project || body.project;
          const c = collection || body.collection || "default";
          const recId = id || body.id || `rec-${Date.now()}`;
          if (!p) {
            res.writeHead(400, { "Content-Type": "application/json" });
            return res.end(JSON.stringify({ error: "project is required" }));
          }
          const saved = db.upsert(p, c, recId, body.data ?? body);
          res.writeHead(200, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ record: saved }));
        }
        if (req.method === "DELETE" && project && collection && id) {
          const deleted = db.remove(project, collection, id);
          res.writeHead(200, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ deleted }));
        }
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: err.message }));
      }
    }

    // Static hosting for root Portal + all 17 projects
    let relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
    let filePath = path.normalize(path.join(__dirname, relPath));
    if (!filePath.startsWith(__dirname)) {
      res.writeHead(403);
      return res.end("Forbidden");
    }

    fs.stat(filePath, (statErr, stat) => {
      if (!statErr && stat.isDirectory()) {
        filePath = path.join(filePath, "index.html");
      }
      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
          return res.end("Not found");
        }
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        res.end(data);
      });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const db = createDatabase();
  const server = createAppServer(db);
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`GenAI Internship Unified Hub + SQLite DB running at http://127.0.0.1:${PORT}`);
  });
}
