const request = require("supertest");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");

const app = require("../src/app");
const { sequelize, User } = require("../src/models");

describe("Advanced Security API", () => {
  let databaseVerified = false;

  const userIds = [];

  const password = "TestPassword123!";

  // Generer des donnees fictives
  function generateUser() {
    return {
      name: "Security Test User",
      email: `${randomUUID()}@example.com`,
      password
    };
  }

  // Inscrire un utilisateur
  async function createUser() {
    const data = generateUser();

    const response = await request(app)
      .post("/api/auth/signup")
      .send(data);

    expect(response.statusCode).toBe(201);

    userIds.push(response.body.user.id);

    return {
      id: response.body.user.id,
      email: data.email,
      password: data.password,
      token: response.body.token,
      response
    };
  }

  // Verifier la base de test
  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    databaseVerified = true;

    await sequelize.sync();
  });

  // Test 1 : JWT expire
  test("Should reject expired JWT", async () => {
    const user = await createUser();

    const expiredToken = jwt.sign(
      { sub: user.id },
      process.env.JWT_SECRET,
      { expiresIn: -60 }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.statusCode).toBe(401);
  });

  // Test 2 : JWT falsifie
  test("Should reject JWT signed with wrong secret", async () => {
    const user = await createUser();

    const fakeToken = jwt.sign(
      { sub: user.id },
      "invalid-test-secret",
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${fakeToken}`);

    expect(response.statusCode).toBe(401);
  });

  // Test 3 : utilisateur supprime
  test("Should reject token of deleted user", async () => {
    const user = await createUser();

    await User.destroy({
      where: { id: user.id }
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.statusCode).toBe(401);
  });

  // Test 4 : hachage bcrypt
  test("Should store password as bcrypt hash", async () => {
    const user = await createUser();

    const storedUser = await User.findByPk(user.id);

    expect(storedUser.passwordHash).not.toBe(password);

    expect(
      await bcrypt.compare(password, storedUser.passwordHash)
    ).toBe(true);

    expect(
      bcrypt.getRounds(storedUser.passwordHash)
    ).toBeGreaterThanOrEqual(10);
  });

  // Test 5 : protection des donnees a l'inscription
  test("Should not expose password during signup", async () => {
    const user = await createUser();

    expect(user.response.body.user.password)
      .toBeUndefined();

    expect(user.response.body.user.passwordHash)
      .toBeUndefined();

    expect(JSON.stringify(user.response.body))
      .not.toContain(password);
  });

  // Test 6 : protection des donnees a la connexion
  test("Should not expose password during login", async () => {
    const user = await createUser();

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: user.password
      });

    expect(response.statusCode).toBe(200);

    expect(response.body.user.password)
      .toBeUndefined();

    expect(response.body.user.passwordHash)
      .toBeUndefined();

    expect(JSON.stringify(response.body))
      .not.toContain(password);
  });

  // Test 7 : protection des donnees du profil
  test("Should not expose password in user profile", async () => {
    const user = await createUser();

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${user.token}`);

    expect(response.statusCode).toBe(200);

    expect(response.body.user.password)
      .toBeUndefined();

    expect(response.body.user.passwordHash)
      .toBeUndefined();

    expect(JSON.stringify(response.body))
      .not.toContain(password);
  });

  // Test 8 : entree SQL malveillante
  test("Should reject SQL injection login attempt", async () => {
    const user = await createUser();

    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: user.email,
        password: "' OR '1'='1"
      });

    expect(response.statusCode).toBe(401);

    expect(response.body.token).toBeUndefined();
  });

  // Test 9 : email invalide
  test("Should reject invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        name: "Invalid User",
        email: "invalid-email",
        password
      });

    expect(response.statusCode).toBe(400);
  });

  // Test 10 : mot de passe trop court
  test("Should reject short password", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        ...generateUser(),
        password: "123"
      });

    expect(response.statusCode).toBe(400);
  });

  // Test 11 : champs obligatoires manquants
  test("Should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({});

    expect(response.statusCode).toBe(400);
  });

  // Test 12 : Mass Assignment
  test("Should prevent sensitive field injection", async () => {
    const data = generateUser();

    const injectedId = randomUUID();

    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        ...data,
        id: injectedId,
        role: "ADMIN",
        passwordHash: "fake-password-hash"
      });

    expect([201, 400]).toContain(response.statusCode);

    if (response.statusCode === 201) {
      userIds.push(response.body.user.id);

      const storedUser = await User.findByPk(
        response.body.user.id
      );

      expect(storedUser.id).not.toBe(injectedId);

      expect(response.body.user.role).toBeUndefined();

      expect(storedUser.passwordHash)
        .not.toBe("fake-password-hash");

      expect(
        await bcrypt.compare(
          data.password,
          storedUser.passwordHash
        )
      ).toBe(true);
    } else {
      const storedUser = await User.findOne({
        where: { email: data.email }
      });

      expect(storedUser).toBeNull();
    }
  });

  // Nettoyage final
  afterAll(async () => {
    try {
      if (databaseVerified && userIds.length > 0) {
        await User.destroy({
          where: { id: userIds }
        });
      }
    } finally {
      await sequelize.close();
    }
  });
});