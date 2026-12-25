const { Op } = require("sequelize");
const { Task, ProjectMember, User } = require("../models");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

const taskInclude = [
  { model: User, as: "assignee", attributes: ["id", "name", "email"] },
  { model: User, as: "createdBy", attributes: ["id", "name", "email"] },
];

// An assignee (if any) must actually belong to the project. Task
// create/edit routes are admin-only at the route level, so no separate
// role check is needed here - just referential integrity.
async function assertAssigneeBelongsToProject(assigneeId, projectId) {
  if (!assigneeId) return;
  const membership = await ProjectMember.findOne({ where: { projectId, userId: assigneeId } });
  if (!membership) {
    throw new AppError("The assignee must be a member of this project.", 400);
  }
}

// POST /api/projects/:projectId/tasks - admin only (see projectRoutes.js).
const createTask = asyncHandler(async (req, res) => {
  const { title, description, priority, dueDate, assigneeId } = req.body;

  await assertAssigneeBelongsToProject(assigneeId, req.project.id);

  const task = await Task.create({
    title,
    description: description || null,
    priority,
    dueDate: dueDate ? new Date(dueDate) : null,
    projectId: req.project.id,
    assigneeId: assigneeId || null,
    createdById: req.user.id,
  });

  await task.reload({ include: taskInclude });
  res.status(201).json({ task });
});

// GET /api/projects/:projectId/tasks?status=&assigneeId=&overdue=true
// Open to any project member - "Member: view ... tasks".
const listTasks = asyncHandler(async (req, res) => {
  const { status, assigneeId, overdue } = req.query;

  const where = { projectId: req.project.id };
  if (status) where.status = status;
  if (assigneeId) where.assigneeId = assigneeId;
  if (overdue === "true") {
    where.dueDate = { [Op.lt]: new Date() };
    where.status = { [Op.ne]: "DONE" };
  }

  const tasks = await Task.findAll({
    where,
    include: taskInclude,
    order: [
      ["dueDate", "ASC"],
      ["createdAt", "DESC"],
    ],
  });

  res.json({ tasks });
});

// GET /api/tasks/:taskId - open to any project member.
const getTask = asyncHandler(async (req, res) => {
  const task = await Task.findByPk(req.task.id, { include: taskInclude });
  res.json({ task });
});

// PUT /api/tasks/:taskId - admin only (see taskRoutes.js).
const updateTask = asyncHandler(async (req, res) => {
  if (Object.prototype.hasOwnProperty.call(req.body, "assigneeId")) {
    await assertAssigneeBelongsToProject(req.body.assigneeId, req.project.id);
  }

  const data = { ...req.body };
  if (Object.prototype.hasOwnProperty.call(data, "dueDate")) {
    data.dueDate = data.dueDate ? new Date(data.dueDate) : null;
  }

  await req.task.update(data);
  await req.task.reload({ include: taskInclude });
  res.json({ task: req.task });
});

// PATCH /api/tasks/:taskId/status
// Allowed for the project admin, or the member the task is currently
// assigned to - this is the one write action a Member has: "view and
// update assigned tasks only".
const updateStatus = asyncHandler(async (req, res) => {
  const isAdmin = req.projectRole === "ADMIN";
  const isAssignee = req.task.assigneeId === req.user.id;

  if (!isAdmin && !isAssignee) {
    throw new AppError("You can only update the status of tasks assigned to you.", 403);
  }

  await req.task.update({ status: req.body.status });
  await req.task.reload({ include: taskInclude });
  res.json({ task: req.task });
});

// DELETE /api/tasks/:taskId - admin only (see taskRoutes.js).
const deleteTask = asyncHandler(async (req, res) => {
  await req.task.destroy();
  res.status(204).send();
});

module.exports = { createTask, listTasks, getTask, updateTask, updateStatus, deleteTask };
