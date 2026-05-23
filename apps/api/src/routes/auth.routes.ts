import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/security.js";
import { asyncHandler, AppError } from "../utils/errors.js";
import { login, loginSchema, logout, refresh, requestPasswordReset, signup, signupSchema } from "../services/auth.service.js";

export const authRouter = Router();

authRouter.post(
  "/signup",
  authLimiter,
  asyncHandler(async (req, res) => {
    const result = await signup(signupSchema.parse(req.body));
    res.status(201).json(safeAuthResponse(result));
  })
);

authRouter.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const result = await login(loginSchema.parse(req.body));
    res.json(safeAuthResponse(result));
  })
);

authRouter.post(
  "/refresh",
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({ refreshToken: z.string().min(40) });
    const result = await refresh(schema.parse(req.body).refreshToken);
    res.json(safeAuthResponse(result));
  })
);

authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    await logout(z.object({ refreshToken: z.string().optional() }).parse(req.body).refreshToken);
    res.status(204).end();
  })
);

authRouter.post(
  "/forgot-password",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email } = z.object({ email: z.string().email().toLowerCase() }).parse(req.body);
    await requestPasswordReset(email);
    res.status(202).json({ ok: true });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!req.user) throw new AppError(401, "Authentication required");
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { profile: { include: { department: true } } }
    });
    if (!user) throw new AppError(404, "User not found");
    res.json({ user: publicUser(user) });
  })
);

function safeAuthResponse(result: {
  user: { id: string; email: string; role: string; profile?: unknown };
  tokens: { accessToken: string; refreshToken: string };
}) {
  return {
    user: publicUser(result.user),
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken
  };
}

function publicUser(user: { id: string; email: string; role: string; profile?: unknown; isActive?: boolean }) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    profile: user.profile ?? null
  };
}
