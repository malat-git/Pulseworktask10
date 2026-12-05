
import express from "express";
import { param } from "express-validator";

import { generateTaskSummary } from "../controllers/aiController.js";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  aiLimiter,
  validateRequest
} from "../middleware/securityMiddleware.js";

const router = express.Router();

router.post(
  "/summary/:taskId",
  authMiddleware,
  aiLimiter,
  [
    param("taskId")
      .isMongoId()
      .withMessage("Invalid task ID")
  ],
  validateRequest,
  generateTaskSummary
);

export default router;

