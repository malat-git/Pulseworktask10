
import express from "express";
import { body, param } from "express-validator";

import {
  createTask,
  getAllTasks,
  getSingleTask,
  updateTask,
  deleteTask
} from "../controllers/taskController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import auditActivity from "../middleware/activityLogger.js";
import taskNotificationMiddleware from "../middleware/taskNotificationMiddleware.js";
import { validateRequest } from "../middleware/securityMiddleware.js";

const router = express.Router();

// CREATE TASK VALIDATION
const createTaskValidation = [
  body("title")
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Task title must contain 3 to 100 characters"),

  body("description")
    .optional({ values: "falsy" })
    .isLength({ max: 2000 })
    .withMessage("Description cannot exceed 2000 characters"),

  body("priority")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority must be Low, Medium, or High"),

  body("status")
    .optional()
    .isIn(["Pending", "In Progress", "Completed"])
    .withMessage("Invalid task status"),

  body("assignedTo")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Invalid assigned user ID"),

  body("dueDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("Enter a valid due date")
];

// UPDATE TASK VALIDATION
const updateTaskValidation = [
  body("title")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Task title must contain 3 to 100 characters"),

  body("description")
    .optional({ values: "falsy" })
    .isLength({ max: 2000 })
    .withMessage("Description cannot exceed 2000 characters"),

  body("priority")
    .optional()
    .isIn(["Low", "Medium", "High"])
    .withMessage("Priority must be Low, Medium, or High"),

  body("status")
    .optional()
    .isIn(["Pending", "In Progress", "Completed"])
    .withMessage("Invalid task status"),

  body("assignedTo")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Invalid assigned user ID"),

  body("dueDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("Enter a valid due date")
];

// CREATE TASK
router.post(
  "/",
  authMiddleware,
  createTaskValidation,
  validateRequest,
  auditActivity(
    "TASK_CREATED",
    "Task",
    req => `Created task: ${req.body.title}`
  )(
    taskNotificationMiddleware(createTask, "TASK_CREATED")
  )
);

// GET ALL TASKS
router.get("/", authMiddleware, getAllTasks);

// GET SINGLE TASK
router.get(
  "/:id",
  authMiddleware,
  [param("id").isMongoId().withMessage("Invalid task ID")],
  validateRequest,
  getSingleTask
);

// UPDATE TASK
router.put(
  "/:id",
  authMiddleware,
  [param("id").isMongoId().withMessage("Invalid task ID")],
  updateTaskValidation,
  validateRequest,
  auditActivity(
    "TASK_UPDATED",
    "Task",
    req => `Updated task: ${req.params.id}`
  )(
    taskNotificationMiddleware(updateTask, "TASK_UPDATED")
  )
);

// DELETE TASK - ADMIN ONLY
router.delete(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  [param("id").isMongoId().withMessage("Invalid task ID")],
  validateRequest,
  auditActivity(
    "TASK_DELETED",
    "Task",
    req => `Deleted task: ${req.params.id}`
  )(deleteTask)
);

export default router;

