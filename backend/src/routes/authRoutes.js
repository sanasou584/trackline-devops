const express = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");

const { authLimiter } = require("../middleware/rateLimiter");

const {
  signupSchema,
  loginSchema
} = require("../validators/authValidators");

const {
  signup,
  login,
  me
} = require("../controllers/authController");

const router = express.Router();

// Inscription protégée
router.post(
  "/signup",
  authLimiter,
  validate(signupSchema),
  signup
);

// Connexion protégée
router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

// Utilisateur connecté
router.get("/me", authenticate, me);

module.exports = router;