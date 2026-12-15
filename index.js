const path = require("path");
const express = require("express");
const crypto = require("crypto");
const { zeus } = require("./config");
const store = require("./sessionStore");
const pair = require("./pair");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const tokens = new Set();

function readCookie(req, name) {
  const raw = req.headers.cookie || "";
  const hit = raw.split(";").map((p) => p.trim()).find((p) => p.startsWith(name + "="));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : "";
}

function requireAdmin(req, res, next) {
  if (tokens.has(readCookie(req, "zeus"))) return next();
  res.status(401).json({ error: "LOGIN" });
}

pair.mount(app);

app.post("/admin/login", (req, res) => {
  const { username, password } = req.body || {};
  if (username !== zeus.adminUser || password !== zeus.adminPass) {
    return res.status(401).json({ error: "BAD_LOGIN" });
  }
  const token = crypto.randomBytes(24).toString("hex");
  tokens.add(token);
  res.setHeader("Set-Cookie", `zeus=${token}; HttpOnly; Path=/; SameSite=Lax`);
  res.json({ ok: true, name: zeus.name });
});

app.post("/admin/logout", (req, res) => {
  tokens.delete(readCookie(req, "zeus"));
  res.setHeader("Set-Cookie", "zeus=; HttpOnly; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/admin/api/summary", requireAdmin, async (_req, res) => {
  const counts = await store.countMap();
  res.json({
    name: zeus.name,
    db: zeus.dbName,
    maxPerApp: zeus.maxPerApp,
    image: Boolean(zeus.imageUrl),
    counts,
  });
});

app.get("/admin/api/sessions", requireAdmin, async (req, res) => {
  const rows = await store.listSessions({
    appId: req.query.appId ? String(req.query.appId) : "all",
    country: req.query.country ? String(req.query.country) : "all",
    q: req.query.q ? String(req.query.q) : "",
  });
  res.json({ rows });
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, name: zeus.name, db: zeus.dbName });
});

store.connect().then(() => {
  app.listen(zeus.port, "0.0.0.0", () => {
    console.log(`${zeus.name} pair site on :${zeus.port}`);
  });
}).catch((err) => {
  console.error(err);
  process.exit(1);
});
