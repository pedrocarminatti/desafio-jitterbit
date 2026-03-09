# Order API (Node.js + SQL Server)

API REST para gerenciamento de pedidos com:

- CRUD completo de pedidos
- Persistência em SQL Server (MSSQL)
- Autenticação JWT
- Documentação Swagger

## Requisitos

- Node.js 18+ (recomendado: 20+)
- npm
- Docker Desktop (recomendado) **ou** SQL Server local

## Endpoints

- `POST /auth/login`
- `POST /order`
- `GET /order/:orderId`
- `GET /order/list`
- `PUT /order/:orderId`
- `DELETE /order/:orderId`
- `GET /docs` (Swagger UI)
- `GET /docs.json` (OpenAPI)

## Arquitetura

```text
src/
  app.js
  server.js
  db/
    connection.js
    schema.js
  middlewares/
    authMiddleware.js
  routes/
    authRoutes.js
    orderRoutes.js
  services/
    orderService.js
  utils/
    orderMapper.js
  docs/
    openapi.js
scripts/
  init-db.js
```

## Configuração (.env)

Crie um arquivo `.env` na raiz com base no `.env.example`.

Exemplo:

```env
NODE_ENV=development
PORT=3000

MSSQL_USER=sa
MSSQL_PASSWORD=password
MSSQL_SERVER=localhost
MSSQL_INSTANCE=
MSSQL_PORT=1433
MSSQL_DATABASE=OrderDB
MSSQL_ENCRYPT=false
MSSQL_TRUST_SERVER_CERTIFICATE=true

AUTH_USER=admin
AUTH_PASSWORD=admin123
JWT_SECRET=secret
JWT_EXPIRES_IN=1h
```

## Execução recomendada (com Docker)

1. Suba o SQL Server:

```bash
docker compose up -d
```

2. Instale dependências:

```bash
npm install
```

3. Inicialize banco e tabelas (idempotente):

```bash
npm run db:init
```

4. Inicie a API:

```bash
npm start
```

API disponível em: `http://localhost:3000`

## Execução sem Docker (SQL Server local)

1. Garanta que o SQL Server esteja em execução.
2. Ajuste `.env` para sua instância:

- instância nomeada: preencher `MSSQL_INSTANCE` (ex.: `SQLEXPRESS`)
- instância por porta: deixar `MSSQL_INSTANCE=` e ajustar `MSSQL_PORT`

3. Rode:

```bash
npm install
npm run db:init
npm start
```

## Swagger

Com a API rodando:

- UI: `http://localhost:3000/docs`
- JSON: `http://localhost:3000/docs.json`

## Autenticação JWT

### 1) Login para obter token

```bash
curl --location 'http://localhost:3000/auth/login' \
--header 'Content-Type: application/json' \
--data '{
  "username": "admin",
  "password": "admin123"
}'
```

Resposta esperada:

```json
{
  "token": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": "1h"
}
```

### 2) Usar token nos endpoints de pedido

Header obrigatório:

```text
Authorization: Bearer <jwt>
```

## Exemplo de fluxo completo (cURL)

### Criar pedido

```bash
curl --location 'http://localhost:3000/order' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer <token>' \
--data '{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 10000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
  "items": [
    {
      "idItem": "2434",
      "quantidadeItem": 1,
      "valorItem": 1000
    }
  ]
}'
```

### Buscar por ID

```bash
curl --location 'http://localhost:3000/order/v10089015vdb' \
--header 'Authorization: Bearer <token>'
```

### Listar todos

```bash
curl --location 'http://localhost:3000/order/list' \
--header 'Authorization: Bearer <token>'
```

### Atualizar pedido

```bash
curl --location --request PUT 'http://localhost:3000/order/v10089015vdb' \
--header 'Content-Type: application/json' \
--header 'Authorization: Bearer <token>' \
--data '{
  "numeroPedido": "v10089015vdb-01",
  "valorTotal": 15000,
  "dataCriacao": "2023-07-19T12:24:11.5299601+00:00",
  "items": [
    {
      "idItem": "2434",
      "quantidadeItem": 2,
      "valorItem": 1500
    }
  ]
}'
```

### Deletar pedido

```bash
curl --location --request DELETE 'http://localhost:3000/order/v10089015vdb' \
--header 'Authorization: Bearer <token>'
```

## Scripts

- `npm start`: inicia a API
- `npm run dev`: inicia com nodemon
- `npm run db:init`: cria banco/tabelas se não existirem
