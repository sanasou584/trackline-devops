const { DataTypes, Model } = require("sequelize");
const sequelize = require("../config/db");

class User extends Model {
  toPublicJSON() {
    return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt };
  }
}

User.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(80), allowNull: false },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    passwordHash: { type: DataTypes.STRING, allowNull: false, field: "password_hash" },
  },
  { sequelize, modelName: "User", tableName: "users", underscored: true }
);

module.exports = User;
