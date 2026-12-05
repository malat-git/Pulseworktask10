import express from "express";

import { assignTask } from "../controllers/assignmentController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import taskNotificationMiddleware from "../middleware/taskNotificationMiddleware.js";
import auditActivity from "../middleware/activityLogger.js";

const router = express.Router();

router.put(
  "/:taskId/assign",
  authMiddleware,
  roleMiddleware("admin"),
  auditActivity("TASK_ASSIGNED", "Task", (req) =>
    `Assigned task ${req.params.taskId} to a user`
  )(taskNotificationMiddleware(assignTask, "TASK_ASSIGNED"))
);

export default router;

