const { sql, getPool } = require("../db/connection");
const { mapOrder, normalizeOrderId } = require("../utils/orderMapper");

function validateOrder(input) {
  if (!input || typeof input !== "object") return "Body inválido.";
  if (!input.numeroPedido) return "numeroPedido é obrigatório.";
  if (input.valorTotal === undefined || input.valorTotal === null) {
    return "valorTotal é obrigatório.";
  }
  if (Number.isNaN(Number(input.valorTotal))) {
    return "valorTotal deve ser numérico.";
  }
  if (!input.dataCriacao) return "dataCriacao é obrigatório.";
  if (Number.isNaN(new Date(input.dataCriacao).getTime())) {
    return "dataCriacao inválida.";
  }
  if (!Array.isArray(input.items)) return "items deve ser um array.";

  for (const item of input.items) {
    if (!item.idItem) return "Cada item deve ter idItem.";
    if (item.quantidadeItem === undefined || item.quantidadeItem === null) {
      return "Cada item deve ter quantidadeItem.";
    }
    if (Number.isNaN(Number(item.quantidadeItem))) {
      return "quantidadeItem deve ser numérico.";
    }
    if (item.valorItem === undefined || item.valorItem === null) {
      return "Cada item deve ter valorItem.";
    }
    if (Number.isNaN(Number(item.valorItem))) {
      return "valorItem deve ser numérico.";
    }
  }

  return null;
}

async function findOrderById(orderId) {
  const activePool = await getPool();

  const orderResult = await activePool
    .request()
    .input("orderId", sql.NVarChar(120), orderId)
    .query(
      "SELECT orderId, value, creationDate FROM dbo.[Order] WHERE orderId = @orderId",
    );

  if (orderResult.recordset.length === 0) return null;

  const itemsResult = await activePool
    .request()
    .input("orderId", sql.NVarChar(120), orderId)
    .query(
      "SELECT productId, quantity, price FROM dbo.Items WHERE orderId = @orderId ORDER BY id",
    );

  const order = orderResult.recordset[0];

  return {
    orderId: order.orderId,
    value: Number(order.value),
    creationDate: new Date(order.creationDate).toISOString(),
    items: itemsResult.recordset.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      price: Number(i.price),
    })),
  };
}

async function createOrder(payload) {
  const error = validateOrder(payload);
  if (error) return { status: 400, body: { message: error } };

  const order = mapOrder(payload);
  const activePool = await getPool();
  // Transacao garante consistencia entre pedido e itens.
  const tx = new sql.Transaction(activePool);

  await tx.begin();
  try {
    const exists = await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), order.orderId)
      .query("SELECT orderId FROM dbo.[Order] WHERE orderId = @orderId");

    if (exists.recordset.length > 0) {
      await tx.rollback();
      return { status: 409, body: { message: "Pedido já existe." } };
    }

    await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), order.orderId)
      .input("value", sql.Decimal(18, 2), order.value)
      .input("creationDate", sql.DateTime2, order.creationDate)
      .query(
        "INSERT INTO dbo.[Order] (orderId, value, creationDate) VALUES (@orderId, @value, @creationDate)",
      );

    for (const item of order.items) {
      await new sql.Request(tx)
        .input("orderId", sql.NVarChar(120), order.orderId)
        .input("productId", sql.Int, item.productId)
        .input("quantity", sql.Int, item.quantity)
        .input("price", sql.Decimal(18, 2), item.price)
        .query(
          "INSERT INTO dbo.Items (orderId, productId, quantity, price) VALUES (@orderId, @productId, @quantity, @price)",
        );
    }

    await tx.commit();
    return {
      status: 201,
      body: { message: "Pedido criado com sucesso.", data: order },
    };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

async function listOrders() {
  const activePool = await getPool();
  const ids = await activePool
    .request()
    .query("SELECT orderId FROM dbo.[Order] ORDER BY creationDate DESC");

  const orders = await Promise.all(
    ids.recordset.map((row) => findOrderById(row.orderId)),
  );
  return { status: 200, body: orders.filter(Boolean) };
}

async function getOrder(orderIdParam) {
  const orderId = normalizeOrderId(orderIdParam);
  const order = await findOrderById(orderId);

  if (!order)
    return { status: 404, body: { message: "Pedido não encontrado." } };
  return { status: 200, body: order };
}

async function updateOrder(orderIdParam, payload) {
  const error = validateOrder(payload);
  if (error) return { status: 400, body: { message: error } };

  const pathOrderId = normalizeOrderId(orderIdParam);
  const order = mapOrder(payload);
  const activePool = await getPool();
  const tx = new sql.Transaction(activePool);

  await tx.begin();
  try {
    const exists = await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), pathOrderId)
      .query("SELECT orderId FROM dbo.[Order] WHERE orderId = @orderId");

    if (exists.recordset.length === 0) {
      await tx.rollback();
      return { status: 404, body: { message: "Pedido não encontrado." } };
    }

    if (order.orderId !== pathOrderId) {
      const conflict = await new sql.Request(tx)
        .input("newOrderId", sql.NVarChar(120), order.orderId)
        .query("SELECT orderId FROM dbo.[Order] WHERE orderId = @newOrderId");

      if (conflict.recordset.length > 0) {
        await tx.rollback();
        return {
          status: 409,
          body: { message: "Já existe pedido com esse número." },
        };
      }
    }

    await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), pathOrderId)
      .query("DELETE FROM dbo.Items WHERE orderId = @orderId");

    await new sql.Request(tx)
      .input("oldOrderId", sql.NVarChar(120), pathOrderId)
      .input("newOrderId", sql.NVarChar(120), order.orderId)
      .input("value", sql.Decimal(18, 2), order.value)
      .input("creationDate", sql.DateTime2, order.creationDate).query(`
        UPDATE dbo.[Order]
        SET orderId = @newOrderId, value = @value, creationDate = @creationDate
        WHERE orderId = @oldOrderId
      `);

    for (const item of order.items) {
      await new sql.Request(tx)
        .input("orderId", sql.NVarChar(120), order.orderId)
        .input("productId", sql.Int, item.productId)
        .input("quantity", sql.Int, item.quantity)
        .input("price", sql.Decimal(18, 2), item.price)
        .query(
          "INSERT INTO dbo.Items (orderId, productId, quantity, price) VALUES (@orderId, @productId, @quantity, @price)",
        );
    }

    await tx.commit();
    return {
      status: 200,
      body: { message: "Pedido atualizado com sucesso.", data: order },
    };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

async function deleteOrder(orderIdParam) {
  const orderId = normalizeOrderId(orderIdParam);
  const activePool = await getPool();
  // Delete em cascata controlado pela aplicacao (items -> order).
  const tx = new sql.Transaction(activePool);

  await tx.begin();
  try {
    const exists = await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), orderId)
      .query("SELECT orderId FROM dbo.[Order] WHERE orderId = @orderId");

    if (exists.recordset.length === 0) {
      await tx.rollback();
      return { status: 404, body: { message: "Pedido não encontrado." } };
    }

    await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), orderId)
      .query("DELETE FROM dbo.Items WHERE orderId = @orderId");

    await new sql.Request(tx)
      .input("orderId", sql.NVarChar(120), orderId)
      .query("DELETE FROM dbo.[Order] WHERE orderId = @orderId");

    await tx.commit();
    return { status: 200, body: { message: "Pedido deletado com sucesso." } };
  } catch (err) {
    await tx.rollback();
    throw err;
  }
}

module.exports = {
  createOrder,
  getOrder,
  listOrders,
  updateOrder,
  deleteOrder,
};
