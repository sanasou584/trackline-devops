require("dotenv").config();
const app = require("./app");
const { sequelize } = require("./models");

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await sequelize.authenticate();
    // Creates any tables that don't exist yet. Safe to run on every boot -
    // it will not drop or destructively alter existing tables.
    await sequelize.sync();
    console.log("Database connected and synced.");

    app.listen(PORT, () => {
      console.log(`Team Task Manager API listening on port ${PORT}`);
    });
  } catch (err) {
    console.error("Failed to start the server:", err);
    process.exit(1);
  }
}

start();
