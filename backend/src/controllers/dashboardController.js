const { Op } = require("sequelize");
const { Task, ProjectMember, Project } = require("../models");
const asyncHandler = require("../utils/asyncHandler");

function groupByStatus(tasks) {
  return {
    TODO: tasks.filter((t) => t.status === "TODO").length,
    IN_PROGRESS: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    DONE: tasks.filter((t) => t.status === "DONE").length,
  };
}

// GET /api/dashboard - a personal overview spanning every project the
// current user belongs to: what's assigned to them, what's overdue, and
// what's coming up soon.
const myDashboard = asyncHandler(async (req, res) => {
  const memberships = await ProjectMember.findAll({
    where: { userId: req.user.id },
    attributes: ["projectId"],
  });
  const projectIds = memberships.map((m) => m.projectId);

  if (projectIds.length === 0) {
    return res.json({
      projectCount: 0,
      assignedToMe: { total: 0, byStatus: groupByStatus([]) },
      overdue: [],
      dueSoon: [],
    });
  }

  const now = new Date();
  const sevenDaysOut = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const projectAttrs = { model: Project, as: "project", attributes: ["id", "name"] };

  const [assignedToMe, overdue, dueSoon] = await Promise.all([
    Task.findAll({
      where: { projectId: { [Op.in]: projectIds }, assigneeId: req.user.id },
      include: [projectAttrs],
    }),
    Task.findAll({
      where: {
        projectId: { [Op.in]: projectIds },
        assigneeId: req.user.id,
        status: { [Op.ne]: "DONE" },
        dueDate: { [Op.lt]: now },
      },
      include: [projectAttrs],
      order: [["dueDate", "ASC"]],
    }),
    Task.findAll({
      where: {
        projectId: { [Op.in]: projectIds },
        assigneeId: req.user.id,
        status: { [Op.ne]: "DONE" },
        dueDate: { [Op.gte]: now, [Op.lte]: sevenDaysOut },
      },
      include: [projectAttrs],
      order: [["dueDate", "ASC"]],
    }),
  ]);

  res.json({
    projectCount: projectIds.length,
    assignedToMe: { total: assignedToMe.length, byStatus: groupByStatus(assignedToMe) },
    overdue,
    dueSoon,
  });
});

// GET /api/projects/:projectId/dashboard - project-wide stats, visible to
// any member.
const projectDashboard = asyncHandler(async (req, res) => {
  const tasks = await Task.findAll({
    where: { projectId: req.project.id },
    include: [{ association: "assignee", attributes: ["id", "name", "email"] }],
  });

  const now = new Date();
  const overdue = tasks.filter((t) => t.dueDate && t.dueDate < now && t.status !== "DONE");

  const byAssigneeMap = new Map();
  for (const task of tasks) {
    const key = task.assignee ? task.assignee.id : "unassigned";
    const label = task.assignee ? task.assignee.name : "Unassigned";
    if (!byAssigneeMap.has(key)) {
      byAssigneeMap.set(key, { assigneeId: task.assignee?.id || null, name: label, total: 0, done: 0 });
    }
    const entry = byAssigneeMap.get(key);
    entry.total += 1;
    if (task.status === "DONE") entry.done += 1;
  }

  res.json({
    totalTasks: tasks.length,
    byStatus: groupByStatus(tasks),
    overdueCount: overdue.length,
    overdue,
    byAssignee: Array.from(byAssigneeMap.values()),
  });
});

module.exports = { myDashboard, projectDashboard };
