const sql = require("mssql");

const mssqlEnv = {
  user: process.env.MSSQL_USER || "sa",
  password: process.env.MSSQL_PASSWORD || "YourStrong!Passw0rd",
  server: process.env.MSSQL_SERVER || "localhost",
  port: Number(process.env.MSSQL_PORT || 1433),
  instanceName: process.env.MSSQL_INSTANCE || "",
  database: process.env.MSSQL_DATABASE || "OrderDB",
  encrypt: (process.env.MSSQL_ENCRYPT || "false") === "true",
  trustServerCertificate:
    (process.env.MSSQL_TRUST_SERVER_CERTIFICATE || "true") === "true",
};

function buildDbConfig(databaseName) {
  const cfg = {
    user: mssqlEnv.user,
    password: mssqlEnv.password,
    server: mssqlEnv.server,
    database: databaseName,
    options: {
      encrypt: mssqlEnv.encrypt,
      trustServerCertificate: mssqlEnv.trustServerCertificate,
    },
  };

  if (mssqlEnv.instanceName) {
    cfg.options.instanceName = mssqlEnv.instanceName;
  } else {
    cfg.port = mssqlEnv.port;
  }

  return cfg;
}

let pool;

async function getPool() {
  if (!pool) {
    pool = await sql.connect(buildDbConfig(mssqlEnv.database));
  }

  return pool;
}

module.exports = {
  sql,
  mssqlEnv,
  buildDbConfig,
  getPool,
};
