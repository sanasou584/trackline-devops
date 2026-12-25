const express = require("express");
const authenticate = require("../middleware/authenticate");
const validate = require("../middleware/validate");
const { loadTaskContext, requireProjectAdmin } = require("../middleware/projectAccess");
const { updateTaskSchema, updateStatusSchema } = require("../validators/taskValidators");
const taskController = require("../controllers/taskController");

const router = express.Router();

router.use(authenticate);

// Any project member can view a task.
router.get("/:taskId", loadTaskContext, taskController.getTask);

// Full edits (title, description, priority, due date, reassignment) are an
// admin-only action.
router.put(
  "/:taskId",
  loadTaskContext,
  requireProjectAdmin,
  validate(updateTaskSchema),
  taskController.updateTask
);

// Moving a task across statuses is allowed for the project admin OR the
// member the task is currently assigned to - "Member: view and update
// assigned tasks only".
router.patch(
  "/:taskId/status",
  loadTaskContext,
  validate(updateStatusSchema),
  taskController.updateStatus
);

// Deleting a task is an admin-only action.
router.delete("/:taskId", loadTaskContext, requireProjectAdmin, taskController.deleteTask);

module.exports = router;
