const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../src/app");

const {
  sequelize,
  User,
  Project,
  ProjectMember,
  Task
} = require("../src/models");

describe("Advanced Authorization API", () => {

  let adminA;
  let adminB;
  let memberA;

  let projectA;
  let projectB;
  let taskB;

  let databaseVerified = false;

  const userIds = [];
  const projectIds = [];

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

  // Creer un projet
  async function createProject(user, name) {
    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${user.token}`)
      .send({ name });

    expect(response.statusCode).toBe(201);

    projectIds.push(response.body.project.id);

    return response.body.project.id;
  }

  // Initialiser les donnees
  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    databaseVerified = true;

    await sequelize.sync();

    adminA = await createUser("Admin A");
    adminB = await createUser("Admin B");
    memberA = await createUser("Member A");

    projectA = await createProject(adminA, "Project A");
    projectB = await createProject(adminB, "Project B");

    // Ajouter Member A au projet A
    const membership = await request(app)
      .post(`/api/projects/${projectA}/members`)
      .set("Authorization", `Bearer ${adminA.token}`)
      .send({
        email: memberA.email,
        role: "MEMBER"
      });

    expect(membership.statusCode).toBe(201);

    // Creer une tache dans le projet B
    const taskResponse = await request(app)
      .post(`/api/projects/${projectB}/tasks`)
      .set("Authorization", `Bearer ${adminB.token}`)
      .send({
        title: "Private Task B",
        priority: "HIGH"
      });

    expect(taskResponse.statusCode).toBe(201);

    taskB = taskResponse.body.task.id;
  });

  // Test 1 : isolation de la liste des projets
  test("Should isolate user projects", async () => {
    const response = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(200);

    const ids = response.body.projects.map(
      project => project.id
    );

    expect(ids).toContain(projectA);
    expect(ids).not.toContain(projectB);
  });

  // Test 2 : consultation externe
  test("Should reject access to another project", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectB}`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 3 : modification externe
  test("Should reject external project update", async () => {
    const response = await request(app)
      .put(`/api/projects/${projectB}`)
      .set("Authorization", `Bearer ${adminA.token}`)
      .send({
        name: "Unauthorized Update"
      });

    expect(response.statusCode).toBe(403);

    const project = await Project.findByPk(projectB);

    expect(project.name).toBe("Project B");
  });

  // Test 4 : suppression externe
  test("Should reject external project deletion", async () => {
    const response = await request(app)
      .delete(`/api/projects/${projectB}`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);

    const project = await Project.findByPk(projectB);

    expect(project).not.toBeNull();
  });

  // Test 5 : liste des membres externe
  test("Should protect external project members", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectB}/members`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 6 : dashboard externe
  test("Should protect external project dashboard", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectB}/dashboard`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 7 : consultation d'une tache externe
  test("Should reject access to external task", async () => {
    const response = await request(app)
      .get(`/api/tasks/${taskB}`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 8 : modification d'une tache externe
  test("Should reject external task update", async () => {
    const response = await request(app)
      .put(`/api/tasks/${taskB}`)
      .set("Authorization", `Bearer ${adminA.token}`)
      .send({
        title: "Unauthorized Task Update"
      });

    expect(response.statusCode).toBe(403);

    const task = await Task.findByPk(taskB);

    expect(task.title).toBe("Private Task B");
  });

  // Test 9 : suppression d'une tache externe
  test("Should reject external task deletion", async () => {
    const response = await request(app)
      .delete(`/api/tasks/${taskB}`)
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(403);

    const task = await Task.findByPk(taskB);

    expect(task).not.toBeNull();
  });

  // Test 10 : elevation de privileges
  test("Should prevent member privilege escalation", async () => {
    const response = await request(app)
      .patch(
        `/api/projects/${projectA}/members/${memberA.id}`
      )
      .set("Authorization", `Bearer ${memberA.token}`)
      .send({
        role: "ADMIN"
      });

    expect(response.statusCode).toBe(403);

    const membership = await ProjectMember.findOne({
      where: {
        projectId: projectA,
        userId: memberA.id
      }
    });

    expect(membership.role).toBe("MEMBER");
  });

  // Test 11 : ajout non autorise d'un administrateur
  test("Should prevent member from adding admins", async () => {
    const response = await request(app)
      .post(`/api/projects/${projectA}/members`)
      .set("Authorization", `Bearer ${memberA.token}`)
      .send({
        email: adminB.email,
        role: "ADMIN"
      });

    expect(response.statusCode).toBe(403);

    const membership = await ProjectMember.findOne({
      where: {
        projectId: projectA,
        userId: adminB.id
      }
    });

    expect(membership).toBeNull();
  });

  // Test 12 : protection du proprietaire
  test("Should prevent project owner removal", async () => {
    const response = await request(app)
      .delete(
        `/api/projects/${projectA}/members/${adminA.id}`
      )
      .set("Authorization", `Bearer ${adminA.token}`);

    expect(response.statusCode).toBe(400);

    const membership = await ProjectMember.findOne({
      where: {
        projectId: projectA,
        userId: adminA.id
      }
    });

    expect(membership).not.toBeNull();
  });

  // Test 13 : protection du role du proprietaire
  test("Should prevent project owner demotion", async () => {
    const response = await request(app)
      .patch(
        `/api/projects/${projectA}/members/${adminA.id}`
      )
      .set("Authorization", `Bearer ${adminA.token}`)
      .send({
        role: "MEMBER"
      });

    expect(response.statusCode).toBe(400);

    const membership = await ProjectMember.findOne({
      where: {
        projectId: projectA,
        userId: adminA.id
      }
    });

    expect(membership.role).toBe("ADMIN");
  });

  // Nettoyage final
  afterAll(async () => {
    try {
      if (databaseVerified) {

        if (projectIds.length > 0) {
          await Project.destroy({
            where: { id: projectIds }
          });
        }

        if (userIds.length > 0) {
          await User.destroy({
            where: { id: userIds }
          });
        }
      }
    } finally {
      await sequelize.close();
    }
  });
});