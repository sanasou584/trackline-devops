const express = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { requireProjectMember, requireProjectAdmin } = require("../middleware/projectAccess");

const {
  createProjectSchema,
  updateProjectSchema,
  addMemberSchema,
  updateMemberRoleSchema,
} = require("../validators/projectValidators");
const { createTaskSchema } = require("../validators/taskValidators");

const projectController = require("../controllers/projectController");
const taskController = require("../controllers/taskController");
const dashboardController = require("../controllers/dashboardController");

const router = express.Router();

router.use(authenticate);

// Projects
router.post("/", validate(createProjectSchema), projectController.createProject);
router.get("/", projectController.listProjects);

router.get("/:projectId", requireProjectMember, projectController.getProject);
router.put(
  "/:projectId",
  requireProjectMember,
  requireProjectAdmin,
  validate(updateProjectSchema),
  projectController.updateProject
);
router.delete("/:projectId", requireProjectMember, requireProjectAdmin, projectController.deleteProject);

// Project-level dashboard
router.get("/:projectId/dashboard", requireProjectMember, dashboardController.projectDashboard);

// Members
router.get("/:projectId/members", requireProjectMember, projectController.listMembers);
router.post(
  "/:projectId/members",
  requireProjectMember,
  requireProjectAdmin,
  validate(addMemberSchema),
  projectController.addMember
);
router.patch(
  "/:projectId/members/:userId",
  requireProjectMember,
  requireProjectAdmin,
  validate(updateMemberRoleSchema),
  projectController.updateMemberRole
);
router.delete(
  "/:projectId/members/:userId",
  requireProjectMember,
  requireProjectAdmin,
  projectController.removeMember
);

// Tasks nested under a project.
// Creating, fully editing, and deleting tasks is an admin action ("Admin:
// manage tasks and users"). Every member can still view all tasks in the
// project ("Member: view ... assigned tasks") - see taskRoutes.js for the
// status-update endpoint members use on their own tasks.
router.post(
  "/:projectId/tasks",
  requireProjectMember,
  requireProjectAdmin,
  validate(createTaskSchema),
  taskController.createTask
);
router.get("/:projectId/tasks", requireProjectMember, taskController.listTasks);

module.exports = router;
