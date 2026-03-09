const { getPool } = require("./connection");

async function initDatabase() {
  const activePool = await getPool();

  await activePool.request().query(`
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
      -- Items fica separado para suportar relacionamento 1:N por pedido.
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
}

module.exports = {
  initDatabase,
};
