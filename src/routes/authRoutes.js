const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

router.post("/auth/login", (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({
      message: "username e password são obrigatórios.",
    });
  }

  const expectedUser = process.env.AUTH_USER || "admin";
  const expectedPassword = process.env.AUTH_PASSWORD || "admin123";
  const jwtSecret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "1h";

  if (!jwtSecret) {
    return res.status(500).json({
      message: "Configuração de autenticação inválida (JWT_SECRET).",
    });
  }

  if (username !== expectedUser || password !== expectedPassword) {
    return res.status(401).json({
      message: "Credenciais inválidas.",
    });
  }

  const token = jwt.sign({ username }, jwtSecret, { expiresIn });

  return res.status(200).json({
    token,
    tokenType: "Bearer",
    expiresIn,
  });
});

module.exports = router;
