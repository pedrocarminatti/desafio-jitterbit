const express = require("express");
const swaggerUi = require("swagger-ui-express");
const openApiSpec = require("./docs/openapi");
const authRoutes = require("./routes/authRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

app.use(express.json());
app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.get("/docs.json", (_req, res) => res.json(openApiSpec));
app.use(authRoutes);
app.use(orderRoutes);

app.use((_req, res) => {
  return res.status(404).json({
    message: "Rota não encontrada.",
  });
});

app.use((error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(error);
  }

  const response = {
    message: isServerError
      ? "Erro interno do servidor."
      : error.message || "Erro na requisição.",
  };

  if (process.env.NODE_ENV !== "production" && isServerError) {
    response.error = error.message;
  }

  return res.status(statusCode).json(response);
});

module.exports = app;
