const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../src/app");
const { sequelize, User, Project, Task } = require("../src/models");

describe("Tasks API", () => {
  let admin;
  let member;
  let otherMember;
  let outsider;
  let projectId;
  let taskId;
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

  // Ajouter un membre au projet
  async function addMember(user) {
    const response = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: user.email,
        role: "MEMBER"
      });

    expect(response.statusCode).toBe(201);
  }

  // Initialiser les donnees de test
  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    databaseVerified = true;

    await sequelize.sync();

    admin = await createUser("Task Admin");
    member = await createUser("Assigned Member");
    otherMember = await createUser("Other Member");
    outsider = await createUser("External User");

    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        name: "Tasks Test Project"
      });

    expect(response.statusCode).toBe(201);

    projectId = response.body.project.id;

    await addMember(member);
    await addMember(otherMember);
  });

  // Creer une tache avant chaque test
  beforeEach(async () => {
    const response = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Test Task",
        description: "Automated test task",
        priority: "HIGH",
        assigneeId: member.id
      });

    expect(response.statusCode).toBe(201);

    taskId = response.body.task.id;
  });

  // Nettoyer la tache apres chaque test
  afterEach(async () => {
    if (databaseVerified && taskId) {
      await Task.destroy({
        where: { id: taskId }
      });

      taskId = undefined;
    }
  });

  // Test 1 : creation
  test("Should create a task", async () => {
    const task = await Task.findByPk(taskId);

    expect(task).not.toBeNull();
    expect(task.title).toBe("Test Task");
    expect(task.priority).toBe("HIGH");
    expect(task.projectId).toBe(projectId);
  });

  // Test 2 : affectation
  test("Should assign task to a project member", async () => {
    const task = await Task.findByPk(taskId);

    expect(task.assigneeId).toBe(member.id);
  });

  // Test 3 : liste des taches
  test("Should list project tasks", async () => {
    const response = await request(app)
      .get(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.statusCode).toBe(200);

    expect(response.body.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: taskId })
      ])
    );
  });

  // Test 4 : consultation par un membre
  test("Should return task details", async () => {
    const response = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${member.token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.task.id).toBe(taskId);
  });

  // Test 5 : modification
  test("Should update a task", async () => {
    const response = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "Updated Task",
        priority: "LOW"
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.task.title).toBe("Updated Task");
    expect(response.body.task.priority).toBe("LOW");
  });

  // Test 6 : changement de statut par le membre affecte
  test("Should allow assignee to update status", async () => {
    const response = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set("Authorization", `Bearer ${member.token}`)
      .send({
        status: "IN_PROGRESS"
      });

    expect(response.statusCode).toBe(200);
    expect(response.body.task.status).toBe("IN_PROGRESS");
  });

  // Test 7 : changement de statut par un autre membre
  test("Should reject status update by unassigned member", async () => {
    const response = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set("Authorization", `Bearer ${otherMember.token}`)
      .send({
        status: "DONE"
      });

    expect(response.statusCode).toBe(403);
  });

  // Test 8 : suppression
  test("Should delete a task", async () => {
    const response = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${admin.token}`);

    expect(response.statusCode).toBe(204);

    const task = await Task.findByPk(taskId);

    expect(task).toBeNull();
  });

  // Test 9 : donnees invalides
  test("Should reject invalid task data", async () => {
    const response = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        title: "",
        priority: "INVALID"
      });

    expect(response.statusCode).toBe(400);
  });

  // Test 10 : affectation a un utilisateur externe
  test("Should reject assignment to non-member", async () => {
    const response = await request(app)
      .put(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        assigneeId: outsider.id
      });

    expect(response.statusCode).toBe(400);
  });

  // Test 11 : acces externe
  test("Should reject access from non-member", async () => {
    const response = await request(app)
      .get(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${outsider.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 12 : suppression par un membre
  test("Should prevent member from deleting task", async () => {
    const response = await request(app)
      .delete(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${member.token}`);

    expect(response.statusCode).toBe(403);
  });

  // Test 13 : statut invalide
  test("Should reject invalid task status", async () => {
    const response = await request(app)
      .patch(`/api/tasks/${taskId}/status`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        status: "INVALID"
      });

    expect(response.statusCode).toBe(400);
  });

  // Nettoyage final
  afterAll(async () => {
    try {
      if (databaseVerified) {
        if (projectId) {
          await Project.destroy({
            where: { id: projectId }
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