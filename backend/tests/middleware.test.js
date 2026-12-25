const errorHandler = require("../src/middleware/errorHandler");
const AppError = require("../src/utils/AppError");

describe("Error Handler Middleware", () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {};

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };

    next = jest.fn();

    jest.spyOn(console, "error")
      .mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Test 1 : erreur applicative
  test("Should handle application errors", () => {
    const error = new AppError("Project not found.", 404);

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);

    expect(res.json).toHaveBeenCalledWith({
      error: "Project not found."
    });
  });

  // Test 2 : erreur avec details
  test("Should return validation error details", () => {
    const details = [
      {
        field: "email",
        message: "Invalid email"
      }
    ];

    const error = new AppError(
      "Validation failed.",
      400,
      details
    );

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      error: "Validation failed.",
      details
    });
  });

  // Test 3 : erreur interne
  test("Should hide internal server error details", () => {
    const error = new Error(
      "Sensitive internal information"
    );

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      error: "Something went wrong on our end."
    });

    expect(console.error).toHaveBeenCalledWith(error);
  });

  // Test 4 : contrainte unique
  test("Should handle unique constraint errors", () => {
    const error = {
      name: "SequelizeUniqueConstraintError",
      fields: {
        email: "test@example.com"
      }
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      error: "A record with that email already exists."
    });
  });

  // Test 5 : contrainte unique sans champ
  test("Should handle unique errors without fields", () => {
    const error = {
      name: "SequelizeUniqueConstraintError"
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      error: "A record with that value already exists."
    });
  });

  // Test 6 : validation Sequelize
  test("Should normalize Sequelize validation errors", () => {
    const error = {
      name: "SequelizeValidationError",
      errors: [
        {
          path: "email",
          message: "Invalid email"
        }
      ]
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      error: "Validation failed.",
      details: [
        {
          field: "email",
          message: "Invalid email"
        }
      ]
    });
  });

  // Test 7 : cle etrangere
  test("Should handle foreign key constraint errors", () => {
    const error = {
      name: "SequelizeForeignKeyConstraintError"
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      error: "This action refers to a record that does not exist."
    });
  });

  // Test 8 : erreur de base de donnees
  test("Should handle database errors", () => {
    const error = {
      name: "SequelizeDatabaseError",
      message: "Internal SQL error"
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      error: "The request contained an invalid value."
    });
  });

  // Test 9 : erreur Sequelize inconnue
  test("Should handle unknown Sequelize errors", () => {
    const error = {
      name: "SequelizeUnknownError",
      message: "Unknown database error"
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      error: "Something went wrong on our end."
    });
  });

  // Test 10 : erreur sans name
  test("Should handle errors without a name", () => {
    const error = {
      message: "Unexpected error"
    };

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      error: "Something went wrong on our end."
    });
  });
});