const zeus = {
  name: "ZEUS MINI V2",
  dbName: "zeusminiv2",
  adminUser: process.env.ZEUS_ADMIN_USER || "zeus",
  adminPass: process.env.ZEUS_ADMIN_PASS || "zeusminiv2",
  maxPerApp: parseInt(process.env.MAX_BOTS_PER_APP || "100", 10),
  totalAppIds: parseInt(process.env.TOTAL_APP_IDS || "10", 10),
  mongoUri: process.env.ZEUS_MONGO_URI? process.env.SESSION_MONGO_URIS.split(",").map((x) => x.trim()).filter(Boolean)
  : [
      "mongodb+srv://ranux:531531@cluster0.elnaxev.mongodb.net/?retryWrites=true&w=majority",
      "mongodb+srv://ranux-session-db-2:devnath201011@session.xszlbbm.mongodb.net/?appName=session",
      "mongodb+srv://Ransaramax:devnath667@session-db-3.d1gq1ty.mongodb.net/?appName=Session-db-3",
      "mongodb+srv://Admin-king-ranux:ranuxsettings@ranuxbotsettings.ii5ztmd.mongodb.net/?retryWrites=true&w=majority",
      "mongodb+srv://king-ranux-setting-db-2:Ransara531531@cluster0.bjie78z.mongodb.net/?retryWrites=true&w=majority",
      "mongodb+srv://king-ranux-setting-db-3:senumd@cluster0.51f2i6w.mongodb.net/?appName=Cluster0",
      "mongodb+srv://shanukasenu_db_user:Ransara531531@api-database-ranux-pro.nqvd3lj.mongodb.net/?appName=API-database-ranux-pro",
    ];
  imageUrl: process.env.ZEUS_PAIR_IMAGE_URL || "",
  prefix: process.env.ZEUS_PREFIX || ".",
  port: parseInt(process.env.PORT || "3000", 10),
};

module.exports = { zeus };
