process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  "postgres://test:test@localhost:5432/trackline_test";

const request = require("supertest");
const app = require("../src/app");

describe("Health API", () => {
  test("GET /health should return status 200", async () => {
    const response = await request(app).get("/health");

    expect(response.statusCode).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.time).toBeDefined();
  });
});