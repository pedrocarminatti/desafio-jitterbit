const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Order API",
    version: "1.0.0",
    description: "API para gerenciamento de pedidos com autenticação JWT.",
  },
  servers: [{ url: "http://localhost:3000" }],
  tags: [
    { name: "Auth", description: "Autenticação" },
    { name: "Orders", description: "Pedidos" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      LoginRequest: {
        type: "object",
        required: ["username", "password"],
        properties: {
          username: { type: "string", example: "admin" },
          password: { type: "string", example: "admin123" },
        },
      },
      LoginResponse: {
        type: "object",
        properties: {
          token: { type: "string" },
          tokenType: { type: "string", example: "Bearer" },
          expiresIn: { type: "string", example: "1h" },
        },
      },
      OrderRequest: {
        type: "object",
        required: ["numeroPedido", "valorTotal", "dataCriacao", "items"],
        properties: {
          numeroPedido: { type: "string", example: "v10089015vdb-01" },
          valorTotal: { type: "number", example: 10000 },
          dataCriacao: {
            type: "string",
            format: "date-time",
            example: "2023-07-19T12:24:11.5299601+00:00",
          },
          items: {
            type: "array",
            items: {
              type: "object",
              required: ["idItem", "quantidadeItem", "valorItem"],
              properties: {
                idItem: { type: "string", example: "2434" },
                quantidadeItem: { type: "integer", example: 1 },
                valorItem: { type: "number", example: 1000 },
              },
            },
          },
        },
      },
      OrderData: {
        type: "object",
        properties: {
          orderId: { type: "string", example: "v10089015vdb" },
          value: { type: "number", example: 10000 },
          creationDate: {
            type: "string",
            format: "date-time",
            example: "2023-07-19T12:24:11.529Z",
          },
          items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                productId: { type: "integer", example: 2434 },
                quantity: { type: "integer", example: 1 },
                price: { type: "number", example: 1000 },
              },
            },
          },
        },
      },
      MessageResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
        },
      },
      ErrorResponse: {
        type: "object",
        properties: {
          message: { type: "string" },
          error: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Realiza login e gera token JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginRequest" },
            },
          },
        },
        responses: {
          200: {
            description: "Login com sucesso",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginResponse" },
              },
            },
          },
          400: {
            description: "Dados obrigatórios ausentes",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
          401: {
            description: "Credenciais inválidas",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorResponse" },
              },
            },
          },
        },
      },
    },
    "/order": {
      post: {
        tags: ["Orders"],
        summary: "Cria um novo pedido",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/OrderRequest" },
            },
          },
        },
        responses: {
          201: {
            description: "Pedido criado com sucesso",
          },
          400: { description: "Payload inválido" },
          401: { description: "Token ausente/inválido" },
          409: { description: "Pedido já existe" },
        },
      },
    },
    "/order/list": {
      get: {
        tags: ["Orders"],
        summary: "Lista todos os pedidos",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Lista de pedidos",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/OrderData" },
                },
              },
            },
          },
          401: { description: "Token ausente/inválido" },
        },
      },
    },
    "/order/{orderId}": {
      get: {
        tags: ["Orders"],
        summary: "Busca pedido por número",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
            example: "v10089016vdb",
          },
        ],
        responses: {
          200: {
            description: "Pedido encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/OrderData" },
              },
            },
          },
          401: { description: "Token ausente/inválido" },
          404: { description: "Pedido não encontrado" },
        },
      },
      put: {
        tags: ["Orders"],
        summary: "Atualiza pedido por número",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
            example: "v10089016vdb",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/OrderRequest" },
            },
          },
        },
        responses: {
          200: { description: "Pedido atualizado com sucesso" },
          400: { description: "Payload inválido" },
          401: { description: "Token ausente/inválido" },
          404: { description: "Pedido não encontrado" },
          409: { description: "Conflito de número do pedido" },
        },
      },
      delete: {
        tags: ["Orders"],
        summary: "Remove pedido por número",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: "path",
            name: "orderId",
            required: true,
            schema: { type: "string" },
            example: "v10089016vdb",
          },
        ],
        responses: {
          200: {
            description: "Pedido deletado com sucesso",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/MessageResponse" },
              },
            },
          },
          401: { description: "Token ausente/inválido" },
          404: { description: "Pedido não encontrado" },
        },
      },
    },
  },
};

module.exports = openApiSpec;
