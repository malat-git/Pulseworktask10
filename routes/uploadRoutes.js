
import express from "express";

import { uploadTaskAttachment } from "../controllers/uploadController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post(
    "/task/:taskId",
    authMiddleware,
    upload.single("attachment"),
    uploadTaskAttachment
);

export default router;
