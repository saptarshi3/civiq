import { Router } from "express";
import { ComplaintCategory, Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRoles } from "../middlewares/auth.js";
import { asyncHandler } from "../utils/errors.js";

export const departmentRouter = Router();

departmentRouter.get(
  "/",
  requireAuth,
  asyncHandler(async (_req, res) => {
    const departments = await prisma.department.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
    res.json({ departments });
  })
);

departmentRouter.post(
  "/",
  requireAuth,
  requireRoles(Role.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { id } = z.object({ id: z.string().min(1) }).parse(req.params);
    const body = z
      .object({
        name: z.string().min(2).max(120),
        slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
        description: z.string().max(240).optional(),
        categories: z.array(z.nativeEnum(ComplaintCategory)).min(1)
      })
      .parse(req.body);
    const department = await prisma.department.create({ data: body });
    res.status(201).json({ department });
  })
);

departmentRouter.patch(
  "/:id",
  requireAuth,
  requireRoles(Role.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { id } = z.object({ id: z.string().min(1) }).parse(req.params);
    const body = z
      .object({
        name: z.string().min(2).max(120).optional(),
        description: z.string().max(240).optional(),
        categories: z.array(z.nativeEnum(ComplaintCategory)).min(1).optional(),
        isActive: z.boolean().optional()
      })
      .parse(req.body);
    const department = await prisma.department.update({ where: { id }, data: body });
    res.json({ department });
  })
);
