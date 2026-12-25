const { User } = require("../models");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { hashPassword, comparePassword, signToken } = require("../utils/auth");

const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ where: { email } });
  if (existing) {
    throw new AppError("An account with that email already exists.", 409);
  }

  const passwordHash = await hashPassword(password);
  const user = await User.create({ name, email, passwordHash });

  const token = signToken({ sub: user.id });
  res.status(201).json({ user: user.toPublicJSON(), token });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new AppError("Incorrect email or password.", 401);
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError("Incorrect email or password.", 401);
  }

  const token = signToken({ sub: user.id });
  res.json({ user: user.toPublicJSON(), token });
});

const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

module.exports = { signup, login, me };
