import mongoose from "mongoose";
import ActivityLog from "../models/ActivityLog.js";

export const getActivityLogs = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20)
    );

    const filter = {};

    // Members can view only their own activity.
    if (req.user.role !== "admin") {
      filter.user = req.user._id;
    } else if (req.query.userId) {
      if (!mongoose.isValidObjectId(req.query.userId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user ID"
        });
      }

      filter.user = req.query.userId;
    }

    if (req.query.action) {
      filter.action = req.query.action;
    }

    const total = await ActivityLog.countDocuments(filter);

    const logs = await ActivityLog.find(filter)
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      logs
    });
  } catch (error) {
    console.error("Activity history error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch activity history"
    });
  }
};