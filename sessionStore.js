const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { zeus } = require("./config");

const FILE = path.join(__dirname, "data", "sessions.json");
const COUNTRIES = [
  ["880", "Bangladesh"], ["971", "UAE"], ["966", "Saudi Arabia"], ["977", "Nepal"],
  ["234", "Nigeria"], ["254", "Kenya"], ["94", "Sri Lanka"], ["91", "India"],
  ["92", "Pakistan"], ["62", "Indonesia"], ["60", "Malaysia"], ["65", "Singapore"],
  ["63", "Philippines"], ["81", "Japan"], ["82", "South Korea"], ["86", "China"],
  ["49", "Germany"], ["33", "France"], ["44", "United Kingdom"], ["61", "Australia"],
  ["55", "Brazil"], ["7", "Russia"], ["1", "USA / Canada"],
];

function countryOf(number) {
  const n = String(number).replace(/\D/g, "");
  const hit = COUNTRIES.find(([code]) => n.startsWith(code));
  return { country: hit ? hit[1] : "Other", dial: hit ? hit[0] : "" };
}

const schema = new mongoose.Schema({
  number: { type: String, required: true, unique: true },
  creds: { type: Object, required: true },
  APP_ID: { type: String, required: true, index: true },
  country: { type: String, default: "Other", index: true },
  dial: { type: String, default: "" },
  added_at: { type: Date, default: Date.now },
});

let Model = null;
let memory = [];

function readFile() {
  try {
    memory = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    memory = [];
  }
}

function writeFile() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(memory));
}

async function connect() {
  if (!zeus.mongoUri) {
    readFile();
    console.log("ZEUS MINI V2 file store (set ZEUS_MONGO_URI for MongoDB zeusminiv2)");
    return;
  }
  const conn = await mongoose.createConnection(zeus.mongoUri, {
    dbName: zeus.dbName,
    serverSelectionTimeoutMS: 8000,
  }).asPromise();
  Model = conn.model("Session", schema);
  console.log(`ZEUS MINI V2 Mongo connected · db ${zeus.dbName}`);
}

async function countMap() {
  const map = {};
  for (let i = 1; i <= zeus.totalAppIds; i++) map[String(i)] = 0;
  if (!Model) {
    for (const row of memory) map[row.APP_ID] = (map[row.APP_ID] || 0) + 1;
    return map;
  }
  const rows = await Model.aggregate([{ $group: { _id: "$APP_ID", count: { $sum: 1 } } }]);
  for (const row of rows) map[String(row._id)] = row.count;
  return map;
}

async function pickApp(requested) {
  const map = await countMap();
  if (requested) {
    const id = String(requested);
    if (!map[id] && !(Number(id) >= 1 && Number(id) <= zeus.totalAppIds)) {
      throw new Error("INVALID_SERVER");
    }
    if ((map[id] || 0) >= zeus.maxPerApp) throw new Error("SERVER_FULL");
    return id;
  }
  for (let i = 1; i <= zeus.totalAppIds; i++) {
    const id = String(i);
    if ((map[id] || 0) < zeus.maxPerApp) return id;
  }
  throw new Error("ALL_SERVERS_FULL");
}

async function saveSession(number, creds, appId) {
  const place = countryOf(number);
  const doc = {
    number,
    creds,
    APP_ID: String(appId),
    country: place.country,
    dial: place.dial,
    added_at: new Date(),
  };
  if (!Model) {
    memory = memory.filter((row) => row.number !== number);
    memory.unshift(doc);
    writeFile();
    return doc;
  }
  return Model.findOneAndUpdate({ number }, doc, { upsert: true, new: true });
}

async function listSessions({ appId, country, q, limit = 80 }) {
  if (!Model) {
    return memory
      .filter((row) => (appId && appId !== "all" ? row.APP_ID === appId : true))
      .filter((row) => (country && country !== "all" ? row.country === country : true))
      .filter((row) => (q ? String(row.number).includes(q) : true))
      .slice(0, limit)
      .map(publicRow);
  }
  const filter = {};
  if (appId && appId !== "all") filter.APP_ID = appId;
  if (country && country !== "all") filter.country = country;
  if (q) filter.number = new RegExp(q.replace(/[^\d]/g, ""));
  const rows = await Model.find(filter).sort({ added_at: -1 }).limit(limit).lean();
  return rows.map(publicRow);
}

function publicRow(row) {
  return {
    number: String(row.number).split("@")[0],
    appId: row.APP_ID,
    country: row.country || countryOf(row.number).country,
    dial: row.dial || countryOf(row.number).dial,
    addedAt: row.added_at,
  };
}

module.exports = { connect, countMap, pickApp, saveSession, listSessions, countryOf };
