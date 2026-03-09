function normalizeOrderId(value) {
  // Normaliza "v10089015vdb-01" para "v10089015vdb".
  return String(value).split("-")[0];
}

function mapOrder(input) {
  // Faz o mapping do payload de entrada para o modelo persistido no banco.
  return {
    orderId: normalizeOrderId(input.numeroPedido),
    value: Number(input.valorTotal),
    creationDate: new Date(input.dataCriacao).toISOString(),
    items: (input.items || []).map((item) => ({
      productId: Number(item.idItem),
      quantity: Number(item.quantidadeItem),
      price: Number(item.valorItem),
    })),
  };
}

module.exports = {
  normalizeOrderId,
  mapOrder,
};
