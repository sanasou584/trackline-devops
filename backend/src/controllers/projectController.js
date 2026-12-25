const { Project, ProjectMember, Task, User } = require("../models");
const asyncHandler = require("../utils/asyncHandler");
const AppError = require("../utils/AppError");

const memberInclude = {
  model: User,
  as: "user",
  attributes: ["id", "name", "email"],
};

function serializeMember(member) {
  return {
    id: member.id,
    role: member.role,
    joinedAt: member.createdAt,
    user: member.user,
  };
}

// POST /api/projects - create a project. The creator becomes its ADMIN.
const createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const project = await Project.create({
    name,
    description: description || null,
    ownerId: req.user.id,
  });

  await ProjectMember.create({ projectId: project.id, userId: req.user.id, role: "ADMIN" });

  const members = await ProjectMember.findAll({
    where: { projectId: project.id },
    include: [memberInclude],
  });

  res.status(201).json({ project: { ...project.toJSON(), members: members.map(serializeMember) } });
});

// GET /api/projects - list every project the current user belongs to,
// along with their role and a quick task-count summary.
const listProjects = asyncHandler(async (req, res) => {
  const memberships = await ProjectMember.findAll({
    where: { userId: req.user.id },
    include: [{ model: Project }],
    order: [["createdAt", "DESC"]],
  });

  const projects = await Promise.all(
    memberships.map(async (m) => {
      const [memberCount, taskCount] = await Promise.all([
        ProjectMember.count({ where: { projectId: m.Project.id } }),
        Task.count({ where: { projectId: m.Project.id } }),
      ]);
      return { ...m.Project.toJSON(), myRole: m.role, memberCount, taskCount };
    })
  );

  res.json({ projects });
});

// GET /api/projects/:projectId - project detail with members and task stats.
const getProject = asyncHandler(async (req, res) => {
  const members = await ProjectMember.findAll({
    where: { projectId: req.project.id },
    include: [memberInclude],
    order: [["createdAt", "ASC"]],
  });
  const taskCount = await Task.count({ where: { projectId: req.project.id } });

  res.json({
    project: {
      ...req.project.toJSON(),
      myRole: req.projectRole,
      taskCount,
      members: members.map(serializeMember),
    },
  });
});

// PUT /api/projects/:projectId - admin only.
const updateProject = asyncHandler(async (req, res) => {
  await req.project.update(req.body);
  res.json({ project: req.project });
});

// DELETE /api/projects/:projectId - admin only. Cascades to members & tasks.
const deleteProject = asyncHandler(async (req, res) => {
  await req.project.destroy();
  res.status(204).send();
});

// GET /api/projects/:projectId/members
const listMembers = asyncHandler(async (req, res) => {
  const members = await ProjectMember.findAll({
    where: { projectId: req.project.id },
    include: [memberInclude],
    order: [["createdAt", "ASC"]],
  });
  res.json({ members: members.map(serializeMember) });
});

// POST /api/projects/:projectId/members - admin only. Adds an existing
// registered user to the project by email.
const addMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;

  const user = await User.findOne({ where: { email } });
  if (!user) {
    throw new AppError("No registered user was found with that email.", 404);
  }

  const existing = await ProjectMember.findOne({
    where: { projectId: req.project.id, userId: user.id },
  });
  if (existing) {
    throw new AppError("That user is already a member of this project.", 409);
  }

  const member = await ProjectMember.create({ projectId: req.project.id, userId: user.id, role });
  member.user = { id: user.id, name: user.name, email: user.email };

  res.status(201).json({ member: serializeMember(member) });
});

// PATCH /api/projects/:projectId/members/:userId - admin only.
const updateMemberRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (userId === req.project.ownerId && req.body.role === "MEMBER") {
    throw new AppError("The project owner must stay an admin.", 400);
  }

  const member = await ProjectMember.findOne({
    where: { projectId: req.project.id, userId },
    include: [memberInclude],
  });
  if (!member) {
    throw new AppError("That user is not a member of this project.", 404);
  }

  await member.update({ role: req.body.role });
  res.json({ member: serializeMember(member) });
});

// DELETE /api/projects/:projectId/members/:userId - admin only.
const removeMember = asyncHandler(async (req, res) => {
  const { userId } = req.params;

  if (userId === req.project.ownerId) {
    throw new AppError("The project owner cannot be removed from the project.", 400);
  }

  const deleted = await ProjectMember.destroy({ where: { projectId: req.project.id, userId } });
  if (!deleted) {
    throw new AppError("That user is not a member of this project.", 404);
  }

  res.status(204).send();
});

module.exports = {
  createProject,
  listProjects,
  getProject,
  updateProject,
  deleteProject,
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
};
