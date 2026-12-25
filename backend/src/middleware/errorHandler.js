const AppError = require("../utils/AppError");

// Translates common Sequelize error types into friendly AppErrors.
function normalizeSequelizeError(err) {
  if (err.name === "SequelizeUniqueConstraintError") {
    const fields = Object.keys(err.fields || {});
    return new AppError(`A record with that ${fields.join(", ") || "value"} already exists.`, 409);
  }
  if (err.name === "SequelizeValidationError") {
    const details = err.errors.map((e) => ({ field: e.path, message: e.message }));
    return new AppError("Validation failed.", 400, details);
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return new AppError("This action refers to a record that does not exist.", 400);
  }
  if (err.name === "SequelizeDatabaseError") {
    // Usually an invalid UUID or enum value reaching the DB layer.
    return new AppError("The request contained an invalid value.", 400);
  }
  return null;
}

// Express error handling middleware - must have 4 arguments to be recognized
// as such by Express.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err.name && err.name.startsWith("Sequelize")) {
    error = normalizeSequelizeError(err) || error;
  }

  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? "Something went wrong on our end." : error.message;

  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({
    error: message,
    ...(error.details ? { details: error.details } : {}),
  });
};

module.exports = errorHandler;
