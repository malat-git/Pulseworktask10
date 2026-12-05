
import Notification from "../models/Notification.js";
import { getIO } from "../config/socketStore.js";

const notificationMessages = {
  TASK_CREATED: {
    title: "New Task Assigned",
    message: (task) => `A new task "${task.title}" has been assigned to you.`
  },
  TASK_UPDATED: {
    title: "Task Updated",
    message: (task) => `The task "${task.title}" has been updated.`
  },
  TASK_ASSIGNED: {
    title: "Task Assigned",
    message: (task) => `The task "${task.title}" has been assigned to you.`
  }
};

const taskNotificationMiddleware = (handler, type) => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);

    res.json = (body) => {
      const result = originalJson(body);

      if (
        res.statusCode >= 200 &&
        res.statusCode < 300 &&
        body?.success &&
        body?.task
      ) {
        void (async () => {
          try {
            const task = body.task;
            const recipientId = task.assignedTo?._id || task.assignedTo;
            const senderId = req.user?._id;

            if (
              !recipientId ||
              !senderId ||
              recipientId.toString() === senderId.toString()
            ) {
              return;
            }

            const config = notificationMessages[type];

            const notification = await Notification.create({
              recipient: recipientId,
              sender: senderId,
              task: task._id,
              type,
              title: config.title,
              message: config.message(task)
            });

            const populatedNotification =
              await Notification.findById(notification._id)
                .populate("sender", "name email")
                .populate("task", "title status priority");

            getIO().to(recipientId.toString()).emit(
              "notification:new",
              populatedNotification
            );
          } catch (error) {
            console.error("Task notification error:", error);
          }
        })();
      }

      return result;
    };

    try {
      await handler(req, res, next);
    } catch (error) {
      next(error);
    }
  };
};

export default taskNotificationMiddleware;
