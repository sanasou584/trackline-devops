const sequelize = require("../src/config/db");

describe("Database connection", () => {

  test("Should connect to PostgreSQL", async () => {
    await expect(sequelize.authenticate())
      .resolves.not.toThrow();
  });

  test("Should use the test database", async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    expect(results[0].name).toBe("trackline_test");
  });

  afterAll(async () => {
    await sequelize.close();
  });

});