import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, "dist");
const PORT = process.env.PORT || 3001;

/* ───────── Base de données JSONBin (état de l'app : utilisateurs, séances, etc.) ───────── */
const JSONBIN_ID = process.env.JSONBIN_ID || "6b1b344b9ae09061bba666f2";
const JSONBIN_KEY = process.env.JSONBIN_KEY || "$2a$10$V7/9pRLeZjnsfFdEFB0GQu5g.t4xETA.0o8IkLOSRcTxwCvBqL9e2";
const JSONBIN_URL = `https://api.jsonbin.io/v3/b/${JSONBIN_ID}`;

/* ───────── Stockage des justificatifs (fichiers originaux, 5 Mo max) ─────────
   - Si SUPABASE_URL + SUPABASE_SERVICE_KEY sont définies : Supabase Storage (bucket privé).
   - Sinon : dossier UPLOAD_DIR. Sur Render, il doit être sur un Persistent Disk
     (ex. disque monté sur /var/data), sinon les fichiers sont effacés à chaque redémarrage. */
const MAX_FILE = 5 * 1024 * 1024; // 5 Mo
const MAX_JSON = 4 * 1024 * 1024;
const UPLOAD_DIR = process.env.UPLOAD_DIR || (fs.existsSync("/var/data") ? "/var/data/uploads" : path.join(__dirname, "uploads"));
const SB_URL = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const SB_KEY = process.env.SUPABASE_SERVICE_KEY || "";
const SB_BUCKET = process.env.SUPABASE_BUCKET || "justificatifs";
const USE_SB = !!(SB_URL && SB_KEY);

const FILE_MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };
const FID_RE = /^[a-f0-9]{32}\.(?:jpg|png|webp|pdf)$/;

const store = {
  async put(fid, buf, mime) {
    if (USE_SB) {
      const r = await fetch(`${SB_URL}/storage/v1/object/${SB_BUCKET}/${fid}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${SB_KEY}`, apikey: SB_KEY, "Content-Type": mime, "x-upsert": "true" },
        body: buf
      });
      if (!r.ok) throw new Error("Supabase: " + r.status + " " + (await r.text()));
      return;
    }
    await fs.promises.writeFile(path.join(UPLOAD_DIR, fid), buf);
  },
  async get(fid) {
    if (USE_SB) {
      const r = await fetch(`${SB_URL}/storage/v1/object/${SB_BUCKET}/${fid}`, {
        headers: { Authorization: `Bearer ${SB_KEY}`, apikey: SB_KEY }
      });
      if (!r.ok) return null;
      return Buffer.from(await r.arrayBuffer());
    }
    try { return await fs.promises.readFile(path.join(UPLOAD_DIR, fid)); } catch { return null; }
  }
};

if (!USE_SB) {
  try { fs.mkdirSync(UPLOAD_DIR, { recursive: true }); } catch (e) { console.error("Impossible de créer UPLOAD_DIR:", e); }
}

/* Détecte le vrai type du fichier via ses premiers octets (on ne fait pas confiance au Content-Type) */
function sniff(b) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (b.toString("latin1", 0, 1024).includes("%PDF-")) return "pdf";
  return null;
}

function tooBig() {
  const e = new Error("Fichier trop volumineux (5 Mo maximum).");
  e.code = "TOO_BIG";
  return e;
}

function readBody(req, max) {
  return new Promise((resolve, reject) => {
    if (Number(req.headers["content-length"] || 0) > max) return reject(tooBig());
    const chunks = [];
    let n = 0, done = false;
    req.on("data", c => {
      if (done) return;
      n += c.length;
      if (n > max) { done = true; chunks.length = 0; return reject(tooBig()); }
      chunks.push(c);
    });
    req.on("end", () => { if (!done) { done = true; resolve(Buffer.concat(chunks)); } });
    req.on("error", e => { if (!done) { done = true; reject(e); } });
  });
}

function sendJSON(res, code, obj, extra = {}) {
  res.writeHead(code, { "Content-Type": "application/json", ...extra });
  res.end(JSON.stringify(obj));
}

function sendTooBig(req, res) {
  res.writeHead(413, { "Content-Type": "application/json", Connection: "close" });
  res.end(JSON.stringify({ error: "Fichier trop volumineux (5 Mo maximum)." }), () => req.destroy());
}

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

/* Les anciens justificatifs qui contiennent encore le fichier en DataURL (champ "url") sont
   migrés vers le stockage de fichiers : JSONBin ne garde plus que l'identifiant (fid).
   L'identifiant migré dépend du contenu : la migration est idempotente (pas de doublons). */
async function normalizeJustifs(list) {
  const out = [];
  for (const j of list || []) {
    if (!j || typeof j !== "object") continue;
    if (j.url && !j.fid) {
      const { url, ...rest } = j;
      try {
        const i = url.indexOf(",");
        const buf = url.startsWith("data:") && i > 0 ? Buffer.from(url.slice(i + 1), "base64") : null;
        const ext = buf && buf.length <= MAX_FILE ? sniff(buf) : null;
        if (ext) {
          const fid = crypto.createHash("sha256").update(buf).digest("hex").slice(0, 32) + "." + ext;
          await store.put(fid, buf, FILE_MIME[ext]);
          out.push({ ...rest, fid, mime: FILE_MIME[ext], size: buf.length });
          continue;
        }
      } catch (e) {
        console.error("Migration d'un justificatif impossible:", e);
        if (url.length < 45000) { out.push(j); continue; }
      }
      out.push(rest);
    } else {
      out.push(j);
    }
  }
  return out;
}

async function writeDB(data) {
  const payload = { ...data, justifs: await normalizeJustifs(data.justifs), updatedAt: Date.now() };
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

async function handle(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  const pathname = req.url.split("?")[0];

  /* ── État de l'application ── */
  if (pathname === "/api/state" && req.method === "GET") {
    const db = await readDB();
    return sendJSON(res, 200, db);
  }

  if (pathname === "/api/state" && req.method === "POST") {
    let body;
    try { body = await readBody(req, MAX_JSON); } catch (e) {
      return e.code === "TOO_BIG" ? sendTooBig(req, res) : sendJSON(res, 400, { error: "Requête invalide" });
    }
    try {
      const incoming = JSON.parse(body.toString("utf8"));
      const current = await readDB();
      const merged = await writeDB({
        users: incoming.users ?? current.users,
        sessions: incoming.sessions ?? current.sessions,
        rec: incoming.rec ?? current.rec,
        justifs: incoming.justifs ?? current.justifs,
        buys: incoming.buys ?? current.buys
      });
      return sendJSON(res, 200, merged);
    } catch (e) {
      return sendJSON(res, 400, { error: "Invalid JSON" });
    }
  }

  /* ── Dépôt d'un justificatif : corps binaire brut, fichier original sans aucune compression ── */
  if (pathname === "/api/upload" && req.method === "POST") {
    let buf;
    try { buf = await readBody(req, MAX_FILE); } catch (e) {
      return e.code === "TOO_BIG" ? sendTooBig(req, res) : sendJSON(res, 400, { error: "Envoi interrompu." });
    }
    if (buf.length === 0) return sendJSON(res, 400, { error: "Fichier vide." });
    const ext = sniff(buf);
    if (!ext) return sendJSON(res, 415, { error: "Format non accepté : JPG, PNG, WEBP ou PDF uniquement." });
    const fid = crypto.randomBytes(16).toString("hex") + "." + ext;
    try {
      await store.put(fid, buf, FILE_MIME[ext]);
    } catch (e) {
      console.error("Erreur d'enregistrement du fichier:", e);
      return sendJSON(res, 500, { error: "Le serveur n’a pas pu enregistrer le fichier." });
    }
    return sendJSON(res, 200, { fid, mime: FILE_MIME[ext], size: buf.length });
  }

  /* ── Lecture d'un justificatif ── */
  const fm = /^\/api\/file\/([^/]+)$/.exec(pathname);
  if (fm && req.method === "GET") {
    if (!FID_RE.test(fm[1])) return sendJSON(res, 404, { error: "Introuvable" });
    const buf = await store.get(fm[1]);
    if (!buf) return sendJSON(res, 404, { error: "Fichier introuvable" });
    res.writeHead(200, {
      "Content-Type": FILE_MIME[fm[1].split(".").pop()],
      "Content-Length": buf.length,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600"
    });
    return res.end(buf);
  }

  /* ── Fichiers de l'interface (React/Vite) depuis dist ── */
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { rel = "/"; }
  let filePath = path.normalize(path.join(DIST_DIR, rel === "/" ? "index.html" : rel));
  if (!filePath.startsWith(DIST_DIR + path.sep)) filePath = path.join(DIST_DIR, "index.html");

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
}

const server = http.createServer(async (req, res) => {
  try {
    await handle(req, res);
  } catch (e) {
    console.error("Erreur serveur:", e);
    if (!res.headersSent) res.writeHead(500, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Erreur serveur" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Serveur OnTime actif sur http://0.0.0.0:${PORT}`);
  console.log(USE_SB
    ? `📎 Justificatifs : Supabase Storage (bucket "${SB_BUCKET}")`
    : `📎 Justificatifs : disque ${UPLOAD_DIR} (doit être un Persistent Disk sur Render)`);
});
