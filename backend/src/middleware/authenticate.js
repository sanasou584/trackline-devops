const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { verifyToken } = require("../utils/auth");
const { User } = require("../models");

// Reads "Authorization: Bearer <token>", verifies it, and attaches the
// authenticated user (minus the password hash) to req.user.
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new AppError("Authentication required. Include a Bearer token.", 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw new AppError("Invalid or expired token. Please log in again.", 401);
  }

  const user = await User.findByPk(payload.sub, {
    attributes: ["id", "name", "email", "createdAt"],
  });

  if (!user) {
    throw new AppError("The user for this token no longer exists.", 401);
  }

  req.user = user;
  next();
});

module.exports = authenticate;
