const { rateLimit } = require("express-rate-limit");

// Limitation générale des requêtes
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,

  skip: (req) => req.path === "/health",

  message: {
    message: "Too many requests. Please try again later."
  }
});

// Limitation des tentatives d'authentification
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    message: "Too many failed attempts. Please try again in 15 minutes."
  }
});

module.exports = {
  generalLimiter,
  authLimiter
};