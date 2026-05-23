import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middlewares/auth.js";
import { asyncHandler } from "../utils/errors.js";

export const notificationRouter = Router();

notificationRouter.use(requireAuth);

notificationRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    res.json({ notifications });
  })
);

notificationRouter.patch(
  "/read",
  asyncHandler(async (req, res) => {
    const { ids } = z.object({ ids: z.array(z.string()).min(1).max(50) }).parse(req.body);
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, id: { in: ids } },
      data: { readAt: new Date() }
    });
    res.json({ ok: true });
  })
);
