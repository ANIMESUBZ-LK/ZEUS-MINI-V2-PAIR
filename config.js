const zeus = {
  name: "ZEUS MINI V2",
  dbName: "zeusminiv2",
  adminUser: process.env.ZEUS_ADMIN_USER || "zeus",
  adminPass: process.env.ZEUS_ADMIN_PASS || "zeusminiv2",
  maxPerApp: parseInt(process.env.MAX_BOTS_PER_APP || "100", 10),
  totalAppIds: parseInt(process.env.TOTAL_APP_IDS || "10", 10),
  mongoUri: process.env.ZEUS_MONGO_URI || "mongodb+srv://ranux:531531@cluster0.elnaxev.mongodb.net/?retryWrites=true&w=majority",
  imageUrl: process.env.ZEUS_PAIR_IMAGE_URL || "",
  prefix: process.env.ZEUS_PREFIX || ".",
  port: parseInt(process.env.PORT || "3000", 10),
};

module.exports = { zeus };
