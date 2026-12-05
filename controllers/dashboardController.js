
import Task from "../models/Task.js";

// GET DASHBOARD STATISTICS
export const getDashboardStats = async (req, res) => {
    try {
        // Admin sees workspace tasks.
        // Member sees only assigned tasks.
        const filter = req.user.role === "admin"
            ? {}
            : { assignedTo: req.user._id };

        const totalTasks = await Task.countDocuments(filter);

        const pendingTasks = await Task.countDocuments({
            ...filter,
            status: "Pending"
        });

        const inProgressTasks = await Task.countDocuments({
            ...filter,
            status: "In Progress"
        });

        const completedTasks = await Task.countDocuments({
            ...filter,
            status: "Completed"
        });

        const recentTasks = await Task.find(filter)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role")
            .sort({ updatedAt: -1 })
            .limit(5);

        return res.status(200).json({
            success: true,
            message: "Dashboard statistics fetched successfully",
            stats: {
                totalTasks,
                pendingTasks,
                inProgressTasks,
                completedTasks
            },
            recentTasks
        });

    } catch (error) {
        console.error("Dashboard Stats Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard statistics"
        });
    }
};
