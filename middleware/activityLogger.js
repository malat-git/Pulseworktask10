import ActivityLog from "../models/ActivityLog.js";

const auditActivity = (action, resourceType, descriptionBuilder) => {
  return (controller) => {
    return async (req, res, next) => {
      try {
        await controller(req, res, next);

        if (
          res.statusCode >= 200 &&
          res.statusCode < 300 &&
          req.user
        ) {
          const description = descriptionBuilder(req);

          ActivityLog.create({
            user: req.user._id,
            action,
            description,
            resourceType,
            resourceId: req.params.taskId || req.params.id || null,
            role: req.user.role,
            endpoint: req.originalUrl,
            method: req.method,
            details: {
              body: {
                title: req.body?.title,
                status: req.body?.status,
                priority: req.body?.priority,
                role: req.body?.role,
                isActive: req.body?.isActive
              }
            }
          }).catch((error) => {
            console.error("Activity log save error:", error);
          });
        }
      } catch (error) {
        next(error);
      }
    };
  };
};

export default auditActivity;