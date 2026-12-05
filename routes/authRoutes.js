
import express from "express";
import { body } from "express-validator";

import {
  registerUser,
  loginUser,
  logoutUser
} from "../controllers/authController.js";

import authMiddleware from "../middleware/authMiddleware.js";

import {
  authLimiter,
  validateRequest
} from "../middleware/securityMiddleware.js";

const router = express.Router();

// REGISTER
router.post(
  "/register",
  authLimiter,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 60 })
      .withMessage("Name must contain 2 to 60 characters"),

    body("email")
      .trim()
      .isEmail()
      .withMessage("Enter a valid email address")
      .normalizeEmail(),

    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must contain at least 8 characters")
  ],
  validateRequest,
  registerUser
);

// LOGIN
router.post(
  "/login",
  authLimiter,
  [
    body("email")
      .trim()
      .isEmail()
      .withMessage("Enter a valid email address")
      .normalizeEmail(),

    body("password")
      .notEmpty()
      .withMessage("Password is required")
  ],
  validateRequest,
  loginUser
);

// LOGOUT
router.post("/logout", authMiddleware, logoutUser);

export default router;

