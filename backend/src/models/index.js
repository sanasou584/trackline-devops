const sequelize = require("../config/db");
const User = require("./User");
const Project = require("./Project");
const ProjectMember = require("./ProjectMember");
const Task = require("./Task");

// A user owns many projects; a project has exactly one owner.
Project.belongsTo(User, { as: "owner", foreignKey: "ownerId" });
User.hasMany(Project, { as: "ownedProjects", foreignKey: "ownerId" });

// Membership join table: which users belong to which projects, and at
// what role.
Project.hasMany(ProjectMember, { as: "members", foreignKey: "projectId", onDelete: "CASCADE" });
ProjectMember.belongsTo(Project, { foreignKey: "projectId" });

User.hasMany(ProjectMember, { as: "memberships", foreignKey: "userId", onDelete: "CASCADE" });
ProjectMember.belongsTo(User, { as: "user", foreignKey: "userId" });

// A project has many tasks.
Project.hasMany(Task, { as: "tasks", foreignKey: "projectId", onDelete: "CASCADE" });
Task.belongsTo(Project, { as: "project", foreignKey: "projectId" });

// A task has an optional assignee and a required creator, both users.
User.hasMany(Task, { as: "assignedTasks", foreignKey: "assigneeId" });
Task.belongsTo(User, { as: "assignee", foreignKey: "assigneeId" });

User.hasMany(Task, { as: "createdTasks", foreignKey: "createdById" });
Task.belongsTo(User, { as: "createdBy", foreignKey: "createdById" });

module.exports = { sequelize, User, Project, ProjectMember, Task };
