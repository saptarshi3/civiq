import { Router } from "express";
import { Role } from "@prisma/client";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRoles } from "../middlewares/auth.js";
import { asyncHandler } from "../utils/errors.js";

export const userRouter = Router();

userRouter.use(requireAuth, requireRoles(Role.SUPER_ADMIN));

userRouter.get(
  "/officers",
  asyncHandler(async (_req, res) => {
    const officers = await prisma.user.findMany({
      where: { role: Role.OFFICER, isActive: true },
      include: { profile: { include: { department: true } } },
      orderBy: { createdAt: "desc" }
    });
    res.json({ officers: officers.map(({ passwordHash: _passwordHash, ...user }) => user) });
  })
);

userRouter.post(
  "/officers",
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        email: z.string().email().toLowerCase(),
        password: z.string().min(10),
        fullName: z.string().min(2),
        phone: z.string().optional(),
        departmentId: z.string().min(1)
      })
      .parse(req.body);
    const officer = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash: await bcrypt.hash(body.password, 12),
        role: Role.OFFICER,
        profile: { create: { fullName: body.fullName, phone: body.phone, departmentId: body.departmentId } }
      },
      include: { profile: { include: { department: true } } }
    });
    const { passwordHash: _passwordHash, ...safeOfficer } = officer;
    res.status(201).json({ officer: safeOfficer });
  })
);
