
import Task from "../models/Task.js";
import User from "../models/User.js";

// CREATE TASK
export const createTask = async (req, res) => {
    try {
        const {
            title,
            description,
            priority,
            status,
            dueDate,
            assignedTo
        } = req.body;

        if (!title || !description || !dueDate) {
            return res.status(400).json({
                success: false,
                message: "Title, description and due date are required"
            });
        }

        if (isNaN(Date.parse(dueDate))) {
            return res.status(400).json({
                success: false,
                message: "Invalid due date"
            });
        }

        let assignedUserId = assignedTo;

        if (req.user.role === "member") {
            if (
                assignedTo &&
                assignedTo !== req.user._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Members cannot assign tasks to other users"
                });
            }

            assignedUserId = req.user._id;
        }

        if (!assignedUserId) {
            return res.status(400).json({
                success: false,
                message: "Please select a user for this task"
            });
        }

        const assignedUser = await User.findOne({
            _id: assignedUserId,
            isActive: true
        });

        if (!assignedUser) {
            return res.status(404).json({
                success: false,
                message: "Assigned user not found or inactive"
            });
        }

        const allowedPriorities = ["Low", "Medium", "High"];

        if (priority && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority"
            });
        }

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Completed"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        const task = await Task.create({
            title,
            description,
            priority: priority || "Medium",
            status: status || "Pending",
            dueDate,
            assignedTo: assignedUserId,
            createdBy: req.user._id
        });

        const populatedTask = await Task.findById(task._id)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        return res.status(201).json({
            success: true,
            message: "Task created successfully",
            task: populatedTask
        });

    } catch (error) {
        console.error("Create Task Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create task"
        });
    }
};

// GET ALL TASKS WITH SEARCH, FILTER AND SORT
export const getAllTasks = async (req, res) => {
    try {
        const {
            search,
            status,
            priority,
            sortBy = "createdAt",
            order = "desc"
        } = req.query;

        const allowedStatuses = [
            "Pending",
            "In Progress",
            "Completed"
        ];

        const allowedPriorities = ["Low", "Medium", "High"];
        const allowedSortFields = [
            "createdAt",
            "dueDate",
            "priority"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid status filter"
            });
        }

        if (priority && !allowedPriorities.includes(priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority filter"
            });
        }

        if (!allowedSortFields.includes(sortBy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort field"
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                success: false,
                message: "Order must be asc or desc"
            });
        }

        const filter = {};

        // Members see only their assigned tasks
        if (req.user.role === "member") {
            filter.assignedTo = req.user._id;
        }

        // Search by task title
        if (search && search.trim()) {
            const escapedSearch = search.trim().replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            filter.title = {
                $regex: escapedSearch,
                $options: "i"
            };
        }

        // Filter by status and priority
        if (status) {
            filter.status = status;
        }

        if (priority) {
            filter.priority = priority;
        }

        let tasks = await Task.find(filter)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        // Sort by selected field
        const direction = order === "asc" ? 1 : -1;

        if (sortBy === "priority") {
            const priorityOrder = {
                Low: 1,
                Medium: 2,
                High: 3
            };

            tasks.sort((a, b) => {
                return (
                    priorityOrder[a.priority] -
                    priorityOrder[b.priority]
                ) * direction;
            });
        } else {
            tasks.sort((a, b) => {
                return (
                    (new Date(a[sortBy]) - new Date(b[sortBy])) *
                    direction
                );
            });
        }

        return res.status(200).json({
            success: true,
            count: tasks.length,
            filters: {
                search: search || "",
                status: status || "All",
                priority: priority || "All",
                sortBy,
                order
            },
            tasks
        });

    } catch (error) {
        console.error("Get All Tasks Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tasks"
        });
    }
};

// GET SINGLE TASK
export const getSingleTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(id)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        if (
            req.user.role === "member" &&
            task.assignedTo._id.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this task"
            });
        }

        return res.status(200).json({
            success: true,
            task
        });

    } catch (error) {
        console.error("Get Single Task Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch task"
        });
    }
};

// UPDATE TASK
export const updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        if (
            req.user.role === "member" &&
            task.assignedTo.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this task"
            });
        }

        const allowedFields = [
            "title",
            "description",
            "priority",
            "status",
            "dueDate"
        ];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                task[field] = req.body[field];
            }
        }

        if (req.body.assignedTo !== undefined) {
            if (req.user.role !== "admin") {
                return res.status(403).json({
                    success: false,
                    message: "Only admins can reassign tasks"
                });
            }

            const assignedUser = await User.findOne({
                _id: req.body.assignedTo,
                isActive: true
            });

            if (!assignedUser) {
                return res.status(404).json({
                    success: false,
                    message: "Assigned user not found or inactive"
                });
            }

            task.assignedTo = req.body.assignedTo;
        }

        if (!["Low", "Medium", "High"].includes(task.priority)) {
            return res.status(400).json({
                success: false,
                message: "Invalid priority"
            });
        }

        if (
            !["Pending", "In Progress", "Completed"].includes(task.status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid task status"
            });
        }

        if (isNaN(new Date(task.dueDate).getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid due date"
            });
        }

        await task.save();

        const updatedTask = await Task.findById(id)
            .populate("assignedTo", "name email role")
            .populate("createdBy", "name email role");

        return res.status(200).json({
            success: true,
            message: "Task updated successfully",
            task: updatedTask
        });

    } catch (error) {
        console.error("Update Task Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update task"
        });
    }
};

// DELETE TASK
export const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        await Task.findByIdAndDelete(id);

        return res.status(200).json({
            success: true,
            message: "Task deleted successfully"
        });

    } catch (error) {
        console.error("Delete Task Error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete task"
        });
    }
};
