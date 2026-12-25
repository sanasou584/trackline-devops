const express = require("express");
const authenticate = require("../middleware/authenticate");
const { myDashboard } = require("../controllers/dashboardController");

const router = express.Router();

router.get("/", authenticate, myDashboard);

module.exports = router;
