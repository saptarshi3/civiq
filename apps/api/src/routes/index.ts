import { Router } from "express";
import { analyticsRouter } from "./analytics.routes.js";
import { authRouter } from "./auth.routes.js";
import { complaintRouter } from "./complaint.routes.js";
import { departmentRouter } from "./department.routes.js";
import { notificationRouter } from "./notification.routes.js";
import { uploadRouter } from "./upload.routes.js";
import { userRouter } from "./user.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/complaints", complaintRouter);
apiRouter.use("/departments", departmentRouter);
apiRouter.use("/notifications", notificationRouter);
apiRouter.use("/uploads", uploadRouter);
apiRouter.use("/users", userRouter);
apiRouter.use("/analytics", analyticsRouter);
