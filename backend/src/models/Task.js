const { DataTypes, Model } = require("sequelize");
const sequelize = require("../config/db");

class Task extends Model {}

Task.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM("TODO", "IN_PROGRESS", "DONE"),
      allowNull: false,
      defaultValue: "TODO",
    },
    priority: {
      type: DataTypes.ENUM("LOW", "MEDIUM", "HIGH"),
      allowNull: false,
      defaultValue: "MEDIUM",
    },
    dueDate: { type: DataTypes.DATE, allowNull: true, field: "due_date" },
    projectId: { type: DataTypes.UUID, allowNull: false, field: "project_id" },
    assigneeId: { type: DataTypes.UUID, allowNull: true, field: "assignee_id" },
    createdById: { type: DataTypes.UUID, allowNull: false, field: "created_by_id" },
  },
  {
    sequelize,
    modelName: "Task",
    tableName: "tasks",
    underscored: true,
    indexes: [{ fields: ["project_id"] }, { fields: ["assignee_id"] }, { fields: ["status"] }],
  }
);

module.exports = Task;
