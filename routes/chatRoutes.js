
import express from "express";
import { getChatMessages } from "../controllers/chatController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/:userId", authMiddleware, getChatMessages);

export default router;
