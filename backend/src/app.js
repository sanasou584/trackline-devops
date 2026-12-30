const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const projectRoutes = require("./routes/projectRoutes");
const taskRoutes = require("./routes/taskRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const errorHandler = require("./middleware/errorHandler");
const { generalLimiter } = require("./middleware/rateLimiter");

const app = express();
// Configuration du reverse proxy de confiance
if (process.env.TRUSTED_PROXY_IP) {
  app.set("trust proxy", process.env.TRUSTED_PROXY_IP);
}

// Configuration securisee de CORS
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin && origin !== "*");

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : false,
    credentials: true,
  })
);
// Protection générale contre les requêtes excessives
app.use(generalLimiter);
app.use(express.json());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Return 404 JSON only for unmatched /api/* routes
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found." });
});

// Serve the built React frontend
const publicDir = path.join(__dirname, "..", "public");
app.use(express.static(publicDir));

// SPA fallback — let React Router handle all non-API routes
app.get("*", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use(errorHandler);

module.exports = app;
