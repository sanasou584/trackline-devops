const express = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { signupSchema, loginSchema } = require("../validators/authValidators");
const { signup, login, me } = require("../controllers/authController");

const router = express.Router();

router.post("/signup", validate(signupSchema), signup);
router.post("/login", validate(loginSchema), login);
router.get("/me", authenticate, me);

module.exports = router;
