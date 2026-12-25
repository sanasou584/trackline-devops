const { DataTypes, Model } = require("sequelize");
const sequelize = require("../config/db");

class ProjectMember extends Model {}

ProjectMember.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    projectId: { type: DataTypes.UUID, allowNull: false, field: "project_id" },
    userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
    role: {
      type: DataTypes.ENUM("ADMIN", "MEMBER"),
      allowNull: false,
      defaultValue: "MEMBER",
    },
  },
  {
    sequelize,
    modelName: "ProjectMember",
    tableName: "project_members",
    underscored: true,
    indexes: [{ unique: true, fields: ["project_id", "user_id"] }],
  }
);

module.exports = ProjectMember;
