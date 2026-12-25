const request = require("supertest");
const app = require("../src/app");
const { sequelize, User } = require("../src/models");

const testUser = {
  name: "Test User",
  email: "auth-test@example.com",
  password: "TestPassword123!"
};

describe("Authentication API", () => {

  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    await sequelize.sync();
  });

  beforeEach(async () => {
    await User.destroy({
      where: { email: testUser.email }
    });
  });

  // Test 1 : inscription valide
  test("Should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    expect(response.statusCode).toBe(201);
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.token).toBeDefined();
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  // Test 2 : email existant
  test("Should reject duplicate email", async () => {
    await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    expect(response.statusCode).toBe(409);
  });

  // Test 3 : connexion valide
  test("Should login successfully", async () => {
    await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: testUser.password
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.token).toBeDefined();
  });

  // Test 4 : mot de passe incorrect
  test("Should reject incorrect password", async () => {
    await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword123"
      });

    expect(response.statusCode).toBe(401);
  });

  // Test 5 : token valide
  test("Should return authenticated user", async () => {
    const signup = await request(app)
      .post("/api/auth/signup")
      .send(testUser);

    const token = signup.body.token;

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.user.email).toBe(testUser.email);
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  // Test 6 : absence de token
  test("Should reject request without token", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.statusCode).toBe(401);
  });

  // Test 7 : token invalide
  test("Should reject invalid token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.statusCode).toBe(401);
  });

  afterAll(async () => {
    await sequelize.close();
  });

});