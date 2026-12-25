const { Sequelize } = require("sequelize");

if (!process.env.DATABASE_URL) {
  // Fail fast with a clear message rather than a cryptic connection error.
  console.error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

const sequelize = new Sequelize(process.env.DATABASE_URL, {
  dialect: "postgres",
  logging: false,
  dialectOptions:
    process.env.DB_SSL === "true"
      ? { ssl: { require: true, rejectUnauthorized: false } }
      : {},
});

module.exports = sequelize;
