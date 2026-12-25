const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../src/app");
const { sequelize, User, Project } = require("../src/models");

describe("Projects API", () => {
  let admin;
  let member;
  let outsider;
  let projectId;
  let databaseVerified = false;

  const userIds = [];

  // Creer un utilisateur fictif
  async function createUser(name) {
    const response = await request(app)
      .post("/api/auth/signup")
      .send({
        name,
        email: `${randomUUID()}@example.com`,
        password: "TestPassword123!"
      });

    expect(response.statusCode).toBe(201);

    userIds.push(response.body.user.id);

    return {
      id: response.body.user.id,
      email: response.body.user.email,
      token: response.body.token
    };
  }

  // Initialiser la base et les utilisateurs
  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    databaseVerified = true;

    await sequelize.sync();

    admin = await createUser("Project Admin");
    member = await createUser("Project Member");
    outsider = await createUser("External User");
  });

  // Creer un projet avant chaque test
  beforeEach(async () => {
    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Test Project",
        description: "Project for automated tests"
      });

    expect(response.statusCode).toBe(201);

    projectId = response.body.project.id;
  });

  // Supprimer le projet apres chaque test
  afterEach(async () => {
    if (databaseVerified && projectId) {
      await Project.destroy({
        where: { id: projectId }
      });

      projectId = undefined;
    }
  });

  // Test 1 : creation
  test("Should create a project", async () => {
    const project = await Project.findByPk(projectId);

    expect(project).not.toBeNull();
    expect(project.name).toBe("Test Project");
    expect(project.ownerId).toBe(admin.id);
  });

  // Test 2 : liste des projets
  test("Should list user projects", async () => {
    const response = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.statusCode).toBe(200);

    expect(response.body.projects).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: projectId,
          myRole: "ADMIN"
        })
      ])
    );
  });

  // Test 3 : consultation
  test("Should return project details", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.project.id).toBe(projectId);
  });

  // Test 4 : modification
  test("Should update a project", async () => {
    const response = await request(app)
      .put(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Updated Project"
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.project.name).toBe("Updated Project");
  });

  // Test 5 : suppression
  test("Should delete a project", async () => {
    const response = await request(app)
      .delete(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.statusCode).toBe(204);

    const project = await Project.findByPk(projectId);

    expect(project).toBeNull();
  });

  // Test 6 : donnees invalides
  test("Should reject invalid project data", async () => {
    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: ""
      });

    expect(response.statusCode).toBe(400);
  });

  // Test 7 : utilisateur externe
  test("Should reject access from non-member", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${outsider.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 8 : ajout d'un membre
  test("Should add a project member", async () => {
    const response = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: member.email,
        role: "MEMBER"
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.member.role).toBe("MEMBER");
  });

  // Test 9 : modification interdite au membre
  test("Should prevent member from updating project", async () => {
    const addition = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: member.email,
        role: "MEMBER"
      });

    expect(addition.statusCode).toBe(201);

    const response = await request(app)
      .put(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        name: "Unauthorized Update"
      });

    expect(response.statusCode).toBe(403);
  });

  // Test 10 : absence de token
  test("Should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/projects");

    expect(response.statusCode).toBe(401);
  });

  // Nettoyer les utilisateurs et fermer la connexion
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