
import Message from "../models/Message.js";
import User from "../models/User.js";

export const getChatMessages = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!/^[0-9a-fA-F]{24}$/.test(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        const otherUser = await User.findById(userId);

        if (!otherUser || !otherUser.isActive) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const messages = await Message.find({
            $or: [
                { sender: req.user._id, receiver: userId },
                { sender: userId, receiver: req.user._id }
            ]
        })
            .populate("sender", "name email")
            .populate("receiver", "name email")
            .sort({ createdAt: 1 });

        return res.status(200).json({
            success: true,
            messages
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Unable to fetch messages",
            error: error.message
        });
    }
};
