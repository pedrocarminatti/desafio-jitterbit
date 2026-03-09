require("dotenv").config();
const sql = require("mssql");

const server = process.env.MSSQL_SERVER || "localhost";
const port = Number(process.env.MSSQL_PORT || 1433);
const instanceName = process.env.MSSQL_INSTANCE || "";
const user = process.env.MSSQL_USER || "sa";
const password = process.env.MSSQL_PASSWORD || "YourStrong!Passw0rd";
const database = process.env.MSSQL_DATABASE || "OrderDB";
const encrypt = (process.env.MSSQL_ENCRYPT || "false") === "true";
const trustServerCertificate =
  (process.env.MSSQL_TRUST_SERVER_CERTIFICATE || "true") === "true";

function buildConfig(databaseName) {
  const cfg = {
    user,
    password,
    server,
    database: databaseName,
    options: {
      encrypt,
      trustServerCertificate,
    },
  };

  if (instanceName) {
    cfg.options.instanceName = instanceName;
  } else {
    cfg.port = port;
  }

  return cfg;
}

async function ensureDatabase() {
  const masterPool = await sql.connect(buildConfig("master"));

  await masterPool.request().query(`
    IF DB_ID('${database}') IS NULL
    BEGIN
      CREATE DATABASE [${database}];
    END;
  `);

  await masterPool.close();
}

async function ensureTables() {
  const dbPool = await sql.connect(buildConfig(database));

  await dbPool.request().query(`
    IF OBJECT_ID('dbo.[Order]', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.[Order] (
        orderId NVARCHAR(120) PRIMARY KEY,
        value DECIMAL(18,2) NOT NULL,
        creationDate DATETIME2 NOT NULL
      );
    END;

    IF OBJECT_ID('dbo.Items', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.Items (
        id INT IDENTITY(1,1) PRIMARY KEY,
        orderId NVARCHAR(120) NOT NULL,
        productId INT NOT NULL,
        quantity INT NOT NULL,
        price DECIMAL(18,2) NOT NULL,
        CONSTRAINT FK_Items_Order FOREIGN KEY (orderId)
          REFERENCES dbo.[Order](orderId)
      );
    END;
  `);

  await dbPool.close();
}

async function run() {
  try {
    await ensureDatabase();
    await ensureTables();
    console.log("Banco e tabelas verificados com sucesso.");
  } catch (error) {
    console.error("Falha ao inicializar banco:", error.message);
    process.exit(1);
  }
}

run();

