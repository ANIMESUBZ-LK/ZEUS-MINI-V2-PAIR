const fs = require("fs");
const os = require("os");
const path = require("path");
const axios = require("axios");
const pino = require("pino");
const { zeus } = require("./config");
const { pickApp, saveSession } = require("./sessionStore");

const {
  default: makeWASocket,
  useMultiFileAuthState,
  delay,
  makeCacheableSignalKeyStore,
  jidNormalizedUser,
} = require("@whiskeysockets/baileys");

const log = pino({ level: "silent" });

function removeDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

async function sendWelcome(sock, jid, caption) {
  if (zeus.imageUrl) {
    try {
      const res = await axios.get(zeus.imageUrl, { responseType: "arraybuffer", timeout: 20000 });
      await sock.sendMessage(jid, { image: Buffer.from(res.data), caption });
      return "image";
    } catch (err) {
      console.error("ZEUS MINI V2 image failed, sending text:", err.message);
    }
  }
  await sock.sendMessage(jid, { text: caption });
  return "text";
}

function mount(app) {
  app.get("/code", async (req, res) => {
    let num = String(req.query.number || "").replace(/\D/g, "");
    if (num.length < 10) {
      return res.status(400).json({ error: "INVALID_NUMBER", message: "Enter a valid number with country code." });
    }
    let appId;
    try {
      appId = await pickApp(req.query.server || null);
    } catch (err) {
      const map = {
        ALL_SERVERS_FULL: [503, "Every APP ID is at 100000 sessions."],
        SERVER_FULL: [503, "That APP ID is full."],
        INVALID_SERVER: [400, "Unknown APP ID."],
      };
      const [status, message] = map[err.message] || [500, "Could not assign an APP ID."];
      return res.status(status).json({ error: err.message, message });
    }

    const sessionPath = path.join(os.tmpdir(), `zeus_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    let finished = false;
    let sock = null;
    const timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      try { sock && sock.end(undefined); } catch (_) {}
      removeDir(sessionPath);
    }, 5 * 60 * 1000);
    timer.unref();

    try {
      const { state, saveCreds } = await useMultiFileAuthState(sessionPath);
      sock = makeWASocket({
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, log) },
        printQRInTerminal: false,
        logger: log,
        browser: ["ZEUS MINI V2", "Chrome", "2.0.0"],
      });
      sock.ev.on("creds.update", saveCreds);
      if (!sock.authState.creds.registered) {
        await delay(1500);
        const code = await sock.requestPairingCode(num);
        if (!res.headersSent) res.json({ code, app_id: appId, name: zeus.name });
      }
      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === "open") {
          try {
            await delay(4000);
            const creds = JSON.parse(fs.readFileSync(path.join(sessionPath, "creds.json"), "utf8"));
            const jid = jidNormalizedUser(sock.user.id);
            await saveSession(jid, creds, appId);
            const caption = [
              `ZEUS MINI V2`,
              `Online`,
              `Prefix ${zeus.prefix}`,
              `APP ID ${appId}`,
              `User ${jid.split("@")[0]}`,
              `Database ${zeus.dbName}`,
              `The bot starts after the worker picks up this session.`,
            ].join("\n");
            const sent = await sendWelcome(sock, jid, caption);
            console.log(`ZEUS MINI V2 saved ${jid} on APP_ID ${appId} · welcome ${sent}`);
          } catch (err) {
            console.error("ZEUS MINI V2 save failed:", err.message);
          } finally {
            finished = true;
            clearTimeout(timer);
            await delay(1500);
            removeDir(sessionPath);
            try { sock.end(undefined); } catch (_) {}
          }
        } else if (connection === "close" && !finished && lastDisconnect?.error?.output?.statusCode !== 401) {
          console.log("ZEUS MINI V2 pair socket closed before link");
        }
      });
    } catch (err) {
      finished = true;
      clearTimeout(timer);
      removeDir(sessionPath);
      if (!res.headersSent) res.status(500).json({ error: "PAIR_FAILED", message: err.message });
    }
  });
}

module.exports = { mount };
