import { Router } from "express";
import { Role } from "@prisma/client";
import { requireAuth, requireRoles } from "../middlewares/auth.js";
import { getAnalyticsOverview } from "../services/analytics.service.js";
import { asyncHandler } from "../utils/errors.js";

export const analyticsRouter = Router();

analyticsRouter.get(
  "/overview",
  requireAuth,
  requireRoles(Role.OFFICER, Role.SUPER_ADMIN),
  asyncHandler(async (_req, res) => {
    res.json(await getAnalyticsOverview());
  })
);
