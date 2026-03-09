require("dotenv").config();
const app = require("./app");
const { initDatabase } = require("./db/schema");

const PORT = Number(process.env.PORT || 3000);

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Falha ao iniciar aplicação:", err.message);
    process.exit(1);
  });
