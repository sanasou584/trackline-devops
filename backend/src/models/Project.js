const { DataTypes, Model } = require("sequelize");
const sequelize = require("../config/db");

class Project extends Model {}

Project.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    ownerId: { type: DataTypes.UUID, allowNull: false, field: "owner_id" },
  },
  { sequelize, modelName: "Project", tableName: "projects", underscored: true }
);

module.exports = Project;
