const request = require("supertest");
const { randomUUID } = require("crypto");
const app = require("../src/app");

const {
  sequelize,
  User,
  Project
} = require("../src/models");

describe("Dashboard API", () => {
  let admin;
  let member;
  let outsider;
  let projectId;
  let emptyProjectId;

  let overdueTask;
  let upcomingTask;
  let completedTask;
  let unassignedTask;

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
  async function createProject(name) {
    const response = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ name });

    expect(response.statusCode).toBe(201);

    projectIds.push(response.body.project.id);

    return response.body.project.id;
  }

  // Generer une date relative
  function dateOffset(days) {
    return new Date(
      Date.now() + days * 24 * 60 * 60 * 1000
    ).toISOString();
  }

  // Creer une tache
  async function createTask(data, status) {
    const response = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send(data);

    expect(response.statusCode).toBe(201);

    const task = response.body.task;

    if (status) {
      const updated = await request(app)
        .patch(`/api/tasks/${task.id}/status`)
        .set("Authorization", `Bearer ${admin.token}`)
        .send({ status });

      expect(updated.statusCode).toBe(200);

      return updated.body.task;
    }

    return task;
  }

  // Consulter le dashboard personnel
  async function getMyDashboard(user) {
    return request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${user.token}`);
  }

  // Consulter le dashboard d'un projet
  async function getProjectDashboard(user, id) {
    return request(app)
      .get(`/api/projects/${id}/dashboard`)
      .set("Authorization", `Bearer ${user.token}`);
  }

  // Initialisation
  beforeAll(async () => {
    const [results] = await sequelize.query(
      "SELECT current_database() AS name"
    );

    if (results[0].name !== "trackline_test") {
      throw new Error("Tests must use trackline_test");
    }

    databaseVerified = true;

    await sequelize.sync();

    admin = await createUser("Dashboard Admin");
    member = await createUser("Dashboard Member");
    outsider = await createUser("Dashboard Outsider");

    projectId = await createProject("Dashboard Project");

    emptyProjectId = await createProject("Empty Project");

    const membership = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({
        email: member.email,
        role: "MEMBER"
      });

    expect(membership.statusCode).toBe(201);

    overdueTask = await createTask({
      title: "Overdue Task",
      priority: "HIGH",
      assigneeId: member.id,
      dueDate: dateOffset(-3)
    }, "TODO");

    upcomingTask = await createTask({
      title: "Upcoming Task",
      priority: "MEDIUM",
      assigneeId: member.id,
      dueDate: dateOffset(3)
    }, "IN_PROGRESS");

    completedTask = await createTask({
      title: "Completed Task",
      priority: "LOW",
      assigneeId: member.id,
      dueDate: dateOffset(-5)
    }, "DONE");

    unassignedTask = await createTask({
      title: "Unassigned Task",
      priority: "LOW"
    }, "TODO");
  });

  // Test 1 : utilisateur sans projet
  test("Should return empty personal dashboard", async () => {
    const response = await getMyDashboard(outsider);

    expect(response.statusCode).toBe(200);
    expect(response.body.projectCount).toBe(0);
    expect(response.body.assignedToMe.total).toBe(0);
    expect(response.body.overdue).toEqual([]);
    expect(response.body.dueSoon).toEqual([]);
  });

  // Test 2 : nombre de projets
  test("Should return correct project count", async () => {
    const response = await getMyDashboard(admin);

    expect(response.statusCode).toBe(200);
    expect(response.body.projectCount).toBe(2);
  });

  // Test 3 : nombre de taches affectees
  test("Should count assigned tasks", async () => {
    const response = await getMyDashboard(member);

    expect(response.statusCode).toBe(200);
    expect(response.body.assignedToMe.total).toBe(3);
  });

  // Test 4 : repartition par statut
  test("Should group assigned tasks by status", async () => {
    const response = await getMyDashboard(member);

    expect(response.statusCode).toBe(200);

    expect(response.body.assignedToMe.byStatus).toEqual({
      TODO: 1,
      IN_PROGRESS: 1,
      DONE: 1
    });
  });

  // Test 5 : taches en retard
  test("Should identify overdue tasks", async () => {
    const response = await getMyDashboard(member);

    expect(response.statusCode).toBe(200);

    const ids = response.body.overdue.map(task => task.id);

    expect(ids).toEqual([overdueTask.id]);
  });

  // Test 6 : prochaines echeances
  test("Should identify tasks due within seven days", async () => {
    const response = await getMyDashboard(member);

    expect(response.statusCode).toBe(200);

    const ids = response.body.dueSoon.map(task => task.id);

    expect(ids).toEqual([upcomingTask.id]);
  });

  // Test 7 : exclure les taches terminees
  test("Should exclude completed tasks from overdue tasks", async () => {
    const response = await getMyDashboard(member);

    expect(response.statusCode).toBe(200);

    const ids = response.body.overdue.map(task => task.id);

    expect(ids).not.toContain(completedTask.id);
  });

  // Test 8 : projet vide
  test("Should return empty project dashboard", async () => {
    const response = await getProjectDashboard(
      admin,
      emptyProjectId
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.totalTasks).toBe(0);
    expect(response.body.overdueCount).toBe(0);
    expect(response.body.byAssignee).toEqual([]);

    expect(response.body.byStatus).toEqual({
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0
    });
  });

  // Test 9 : statistiques globales
  test("Should return correct project statistics", async () => {
    const response = await getProjectDashboard(
      admin,
      projectId
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.totalTasks).toBe(4);
    expect(response.body.overdueCount).toBe(1);

    expect(response.body.byStatus).toEqual({
      TODO: 2,
      IN_PROGRESS: 1,
      DONE: 1
    });
  });

  // Test 10 : statistiques par membre
  test("Should return statistics by assignee", async () => {
    const response = await getProjectDashboard(
      admin,
      projectId
    );

    expect(response.statusCode).toBe(200);

    expect(response.body.byAssignee).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          assigneeId: member.id,
          total: 3,
          done: 1
        })
      ])
    );
  });

  // Test 11 : taches non affectees
  test("Should group unassigned tasks", async () => {
    const response = await getProjectDashboard(
      admin,
      projectId
    );

    expect(response.statusCode).toBe(200);

    expect(response.body.byAssignee).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          assigneeId: null,
          name: "Unassigned",
          total: 1,
          done: 0
        })
      ])
    );
  });

  // Test 12 : acces par un membre
  test("Should allow project member to view dashboard", async () => {
    const response = await getProjectDashboard(
      member,
      projectId
    );

    expect(response.statusCode).toBe(200);
    expect(response.body.totalTasks).toBe(4);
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