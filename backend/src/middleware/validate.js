// Validates req.body against a zod schema. On success, req.body is replaced
// with the parsed (and coerced/defaulted) value. On failure, it responds
// with 400 and a readable list of field errors.
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join(".") || "(body)",
      message: issue.message,
    }));
    return res.status(400).json({ error: "Validation failed", details });
  }

  req.body = result.data;
  next();
};

module.exports = validate;
