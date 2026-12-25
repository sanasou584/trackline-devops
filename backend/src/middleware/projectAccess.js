const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");
const { Project, ProjectMember, Task } = require("../models");

// Loads the project named by req.params.projectId and confirms the
// authenticated user is a member of it. Attaches req.project and
// req.projectRole ("ADMIN" | "MEMBER") for downstream handlers.
const requireProjectMember = asyncHandler(async (req, res, next) => {
  const { projectId } = req.params;

  const project = await Project.findByPk(projectId);
  if (!project) {
    throw new AppError("Project not found.", 404);
  }

  const membership = await ProjectMember.findOne({
    where: { projectId, userId: req.user.id },
  });

  if (!membership) {
    throw new AppError("You are not a member of this project.", 403);
  }

  req.project = project;
  req.projectRole = membership.role;
  next();
});

// Must run after requireProjectMember. Restricts the route to project admins.
const requireProjectAdmin = (req, res, next) => {
  if (req.projectRole !== "ADMIN") {
    return next(new AppError("Only a project admin can do this.", 403));
  }
  next();
};

// Loads the task named by req.params.taskId along with its parent project,
// and confirms the authenticated user is a member of that project.
// Attaches req.task, req.project and req.projectRole.
const loadTaskContext = asyncHandler(async (req, res, next) => {
  const { taskId } = req.params;

  const task = await Task.findByPk(taskId, { include: [{ model: Project, as: "project" }] });

  if (!task) {
    throw new AppError("Task not found.", 404);
  }

  const membership = await ProjectMember.findOne({
    where: { projectId: task.projectId, userId: req.user.id },
  });

  if (!membership) {
    throw new AppError("You are not a member of this task's project.", 403);
  }

  req.task = task;
  req.project = task.project;
  req.projectRole = membership.role;
  next();
});

module.exports = { requireProjectMember, requireProjectAdmin, loadTaskContext };
