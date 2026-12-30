const express = require("express");
const request = require("supertest");

const {
  authLimiter,
  generalLimiter
} = require("../src/middleware/rateLimiter");

describe("Rate Limiting Security", () => {

  test("Should block requests after 10 failures", async () => {
    const app = express();

    app.post("/test-limit", authLimiter, (req, res) => {
      res.status(401).json({
        message: "Simulated failure"
      });
    });

    for (let i = 0; i < 10; i++) {
      const response = await request(app)
        .post("/test-limit");

      expect(response.status).toBe(401);
    }

    const blockedResponse = await request(app)
      .post("/test-limit");

    expect(blockedResponse.status).toBe(429);
  });

  test("Should enforce general limit and exclude health", async () => {
    const app = express();

    app.use(generalLimiter);

    app.get("/test-api", (req, res) => {
      res.status(200).json({ success: true });
    });

    app.get("/health", (req, res) => {
      res.status(200).json({ status: "ok" });
    });

    for (let i = 0; i < 100; i++) {
      const response = await request(app)
        .get("/test-api");

      expect(response.status).toBe(200);
    }

    const blockedResponse = await request(app)
      .get("/test-api");

    expect(blockedResponse.status).toBe(429);

    const healthResponse = await request(app)
      .get("/health");

    expect(healthResponse.status).toBe(200);
  });

});