/**
 * Unified Database Client SDK shared across all 17 Internship Projects.
 * - Offline-first: persists every record in a single IndexedDB (`GenAI_Internship_Unified_DB`)
 * - Online/Local Server Sync: automatically syncs with `server.mjs` (`/api/db/...`) or user-configured API URL
 * - Live cross-tab sync via BroadcastChannel
 */
(function (root) {
  const DB_NAME = "GenAI_Internship_Unified_DB";
  const STORE = "records";
  const API_URL_KEY = "genai_internship_api_base";
  const CHANNEL = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("genai-internship-db") : null;

  function openIdb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: "pk" });
          store.createIndex("project", "project", { unique: false });
          store.createIndex("proj_col", ["project", "collection"], { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function getApiBase() {
    try {
      const custom = localStorage.getItem(API_URL_KEY);
      if (custom) return custom.replace(/\/+$/, "");
      if (location.protocol === "http:" || location.protocol === "https:") {
        return ""; // same-origin `/api/db` when hosted on Node server
      }
    } catch (_) {}
    return null;
  }

  function setApiBase(url) {
    try {
      if (!url) localStorage.removeItem(API_URL_KEY);
      else localStorage.setItem(API_URL_KEY, url.trim().replace(/\/+$/, ""));
    } catch (_) {}
  }

  async function save(project, collection, id, data) {
    const recId = String(id || `rec-${Date.now()}`);
    const record = {
      pk: `${project}::${collection}::${recId}`,
      id: recId,
      project,
      collection,
      data,
      updatedAt: new Date().toISOString(),
    };

    try {
      const db = await openIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(record);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}

    const base = getApiBase();
    if (base !== null) {
      try {
        await fetch(`${base}/api/db/${encodeURIComponent(project)}/${encodeURIComponent(collection)}/${encodeURIComponent(recId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data }),
        });
      } catch (_) {}
    }

    if (CHANNEL) CHANNEL.postMessage({ type: "DB_UPDATE", project, collection, id: recId });
    return record;
  }

  async function list(project = null, collection = null) {
    let localRows = [];
    try {
      const db = await openIdb();
      localRows = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readonly");
        const os = tx.objectStore(STORE);
        const req =
          project && collection
            ? os.index("proj_col").getAll([project, collection])
            : project
            ? os.index("project").getAll(project)
            : os.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {}

    const base = getApiBase();
    if (base !== null) {
      try {
        const path = project
          ? collection
            ? `/api/db/${encodeURIComponent(project)}/${encodeURIComponent(collection)}`
            : `/api/db/${encodeURIComponent(project)}`
          : "/api/db";
        const resp = await fetch(`${base}${path}`);
        if (resp.ok) {
          const json = await resp.json();
          if (Array.isArray(json.records)) {
            // Merge remote SQLite records into IndexedDB cache
            const merged = new Map();
            localRows.forEach((r) => merged.set(`${r.project}::${r.collection}::${r.id}`, r));
            json.records.forEach((r) =>
              merged.set(`${r.project}::${r.collection}::${r.id}`, {
                pk: `${r.project}::${r.collection}::${r.id}`,
                ...r,
              })
            );
            return Array.from(merged.values()).sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
          }
        }
      } catch (_) {}
    }

    return localRows.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  }

  async function remove(project, collection, id) {
    try {
      const db = await openIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(`${project}::${collection}::${id}`);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}

    const base = getApiBase();
    if (base !== null) {
      try {
        await fetch(`${base}/api/db/${encodeURIComponent(project)}/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      } catch (_) {}
    }
    if (CHANNEL) CHANNEL.postMessage({ type: "DB_UPDATE", project, collection, id });
  }

  async function syncAllLocalToServer() {
    const base = getApiBase();
    if (base === null) return 0;
    const all = await list();
    let synced = 0;
    for (const r of all) {
      try {
        const res = await fetch(`${base}/api/db/${encodeURIComponent(r.project)}/${encodeURIComponent(r.collection)}/${encodeURIComponent(r.id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: r.data }),
        });
        if (res.ok) synced++;
      } catch (_) {}
    }
    return synced;
  }

  function onUpdate(cb) {
    if (!CHANNEL) return;
    CHANNEL.addEventListener("message", (e) => cb(e.data));
  }

  root.InternshipDB = {
    save,
    list,
    remove,
    getApiBase,
    setApiBase,
    syncAllLocalToServer,
    onUpdate,
  };
})(typeof window !== "undefined" ? window : globalThis);
