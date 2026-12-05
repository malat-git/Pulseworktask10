import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    action: {
      type: String,
      required: true
    },

    description: {
      type: String,
      required: true
    },

    resourceType: {
      type: String,
      default: "General"
    },

    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },

    role: {
      type: String,
      enum: ["admin", "member"],
      required: true
    },

    endpoint: {
      type: String,
      default: ""
    },

    method: {
      type: String,
      default: ""
    },

    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: true }
);

const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;