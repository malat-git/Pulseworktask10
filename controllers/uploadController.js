
import streamifier from "streamifier";
import cloudinary from "../config/cloudinary.js";
import Task from "../models/Task.js";

export const uploadTaskAttachment = async (req, res) => {
    try {
        const { taskId } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(taskId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a file"
            });
        }

        const task = await Task.findById(taskId);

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
                message: "You cannot upload files to this task"
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "pulseworks_attachments",
                    resource_type: "auto"
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            streamifier.createReadStream(req.file.buffer).pipe(stream);
        });

        task.attachment = result.secure_url;
        await task.save();

        return res.status(200).json({
            success: true,
            message: "File uploaded successfully",
            attachment: result.secure_url
        });

    } catch (error) {
        console.error("Upload Error:", error);

        return res.status(500).json({
            success: false,
            message: "File upload failed"
        });
    }
};
