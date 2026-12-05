
import Task from "../models/Task.js";
import User from "../models/User.js";

// ASSIGN TASK TO A MEMBER (ADMIN ONLY)
export const assignTask = async (req, res) => {
    try {
        const { taskId } = req.params;
        const { assignedTo } = req.body;

        if (!/^[0-9a-fA-F]{24}$/.test(taskId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        if (!assignedTo || !/^[0-9a-fA-F]{24}$/.test(assignedTo)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid user ID"
            });
        }

        const task = await Task.findById(taskId);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        const member = await User.findOne({
            _id: assignedTo,
            isActive: true
        });

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "User not found or account inactive"
            });
        }

        if (member.role !== "member") {
            return res.status(400).json({
                success: false,
                message: "Tasks can only be assigned to members"
            });
        }

        task.assignedTo = member._id;
        await task.save();

        const updatedTask = await Task.findById(taskId)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        return res.status(200).json({
            success: true,
            message: "Task assigned successfully",
            task: updatedTask
        });

    } catch (error) {
        console.error("Assign Task Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to assign task"
        });
    }
};
