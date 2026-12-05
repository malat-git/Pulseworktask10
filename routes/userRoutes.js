
import express from "express";
import { body, param } from "express-validator";

import {
  getAllUsers,
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  getSingleUser,
  updateUserRole,
  updateUserStatus
} from "../controllers/userController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import roleMiddleware from "../middleware/roleMiddleware.js";
import auditActivity from "../middleware/activityLogger.js";
import { validateRequest } from "../middleware/securityMiddleware.js";

const router = express.Router();

// CURRENT USER PROFILE
router.get("/me", authMiddleware, getMyProfile);

router.put(
  "/me/profile",
  authMiddleware,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage("Name must contain 2 to 60 characters")
  ],
  validateRequest,
  updateMyProfile
);

router.put(
  "/me/password",
  authMiddleware,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),

    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("New password must contain at least 8 characters")
  ],
  validateRequest,
  changeMyPassword
);

// ADMIN USER MANAGEMENT
router.get(
  "/",
  authMiddleware,
  roleMiddleware("admin"),
  getAllUsers
);

router.get(
  "/:id",
  authMiddleware,
  roleMiddleware("admin"),
  [param("id").isMongoId().withMessage("Invalid user ID")],
  validateRequest,
  getSingleUser
);

router.put(
  "/:id/role",
  authMiddleware,
  roleMiddleware("admin"),
  [
    param("id").isMongoId().withMessage("Invalid user ID"),
    body("role")
      .isIn(["admin", "member"])
      .withMessage("Role must be admin or member")
  ],
  validateRequest,
  auditActivity(
    "USER_ROLE_UPDATED",
    "User",
    req => `Updated role for user ${req.params.id}`
  )(updateUserRole)
);

router.put(
  "/:id/status",
  authMiddleware,
  roleMiddleware("admin"),
  [
    param("id").isMongoId().withMessage("Invalid user ID"),
    body("isActive")
      .isBoolean()
      .withMessage("isActive must be true or false")
  ],
  validateRequest,
  auditActivity(
    "USER_STATUS_UPDATED",
    "User",
    req => `Updated account status for user ${req.params.id}`
  )(updateUserStatus)
);

export default router;
