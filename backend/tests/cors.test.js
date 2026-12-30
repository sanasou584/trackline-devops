process.env.NODE_ENV = "test";

process.env.CORS_ORIGIN =
  "http://localhost:5173,http://localhost:8081";

process.env.DATABASE_URL =
  "postgres://test_user:test_password@127.0.0.1:5434/trackline_test";

const request = require("supertest");
const app = require("../src/app");

describe("CORS Security", () => {

  test("Should allow development frontend", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", "http://localhost:5173");

    expect(response.status).toBe(200);

    expect(
      response.headers["access-control-allow-origin"]
    ).toBe("http://localhost:5173");
  });

  test("Should allow Docker frontend", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", "http://localhost:8081");

    expect(response.status).toBe(200);

    expect(
      response.headers["access-control-allow-origin"]
    ).toBe("http://localhost:8081");
  });

  test("Should reject unauthorized origin", async () => {
    const response = await request(app)
      .get("/health")
      .set("Origin", "https://example.com");

    expect(response.status).toBe(200);

    expect(
      response.headers["access-control-allow-origin"]
    ).toBeUndefined();
  });

});