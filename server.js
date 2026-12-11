import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, "dist");
const PORT = process.env.PORT || 3001;

const JSONBIN_ID = process.env.JSONBIN_ID || "6b1b344b9ae09061bba666f2";
const JSONBIN_KEY = process.env.JSONBIN_KEY || "$2a$10$V7/9pRLeZjnsfFdEFB0GQu5g.t4xETA.0o8IkLOSRcTxwCvBqL9e2";
const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${JSONBIN_ID}`;

const SEED = [
  { id: "u1", name: "Administrateur", role: "Admin", user: "admin", pass: "admin123", status: "Actif" }
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

async function readDB() {
  try {
    const res = await fetch(`${JSONBIN_URL}/latest`, {
      headers: { "X-Master-Key": JSONBIN_KEY }
    });
    if (res.ok) {
      const json = await res.json();
      return json.record;
    }
  } catch (e) {
    console.error("Erreur lecture JSONBin:", e);
  }
  return { users: SEED, sessions: [], rec: {}, justifs: [], buys: [], updatedAt: Date.now() };
}

async function writeDB(data) {
  const cleanJustifs = (data.justifs || [])
    .filter(j => JSON.stringify(j).length < 45000)
    .map((j, idx, arr) => idx < arr.length - 3 ? { ...j, url: "" } : j);
  const payload = { ...data, justifs: cleanJustifs, updatedAt: Date.now() };
  try {
    const r = await fetch(JSONBIN_URL, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Master-Key": JSONBIN_KEY
      },
      body: JSON.stringify(payload)
    });
    if (!r.ok) {
      const errTxt = await r.text();
      console.error("❌ JSONBin رفض الحفظ:", r.status, errTxt);
    } else {
      console.log("✅ JSONBin تم الحفظ بنجاح، الحجم:", JSON.stringify(payload).length, "octets");
    }
  } catch (e) {
    console.error("Erreur écriture JSONBin:", e);
  }
  return payload;
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/api/state" && req.method === "GET") {
    const db = await readDB();
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify(db));
  }

  if (req.url === "/api/state" && req.method === "POST") {
    let body = "";
    req.on("data", chunk => { body += chunk; });
    req.on("end", async () => {
      try {
        const incoming = JSON.parse(body);
        const current = await readDB();
        const merged = await writeDB({
          users: incoming.users ?? current.users,
          sessions: incoming.sessions ?? current.sessions,
          rec: incoming.rec ?? current.rec,
          justifs: incoming.justifs ?? current.justifs,
          buys: incoming.buys ?? current.buys
        });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(merged));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid JSON" }));
      }
    });
    return;
  }

  // تقديم ملفات الواجهة الأمامية (React/Vite) من مجلد dist
  const cleanUrl = req.url.split("?")[0];
  let filePath = path.join(DIST_DIR, cleanUrl === "/" ? "index.html" : cleanUrl);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, "index.html");
  }

  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    return fs.createReadStream(filePath).pipe(res);
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Serveur OnTime actif sur http://0.0.0.0:${PORT}`);
});
