import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { Role } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/errors.js";
import { rotateTokens, verifyRefreshToken } from "./token.service.js";
import { sendEmail } from "./email.service.js";

export const signupSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(10),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(8).max(30).optional(),
  ward: z.string().max(80).optional()
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase(),
  password: z.string().min(1)
});

export async function signup(input: z.infer<typeof signupSchema>) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new AppError(409, "An account already exists for this email", "EMAIL_IN_USE");

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: Role.CITIZEN,
      profile: {
        create: {
          fullName: input.fullName,
          phone: input.phone,
          ward: input.ward
        }
      }
    },
    include: { profile: true }
  });
  return { user, tokens: await rotateTokens(user) };
}

export async function login(input: z.infer<typeof loginSchema>) {
  const user = await prisma.user.findUnique({ where: { email: input.email }, include: { profile: true } });
  if (!user || !user.isActive) throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new AppError(401, "Invalid credentials", "INVALID_CREDENTIALS");
  return { user, tokens: await rotateTokens(user) };
}

export async function refresh(refreshToken: string) {
  const token = await verifyRefreshToken(refreshToken);
  if (!token) throw new AppError(401, "Refresh token is invalid or expired", "REFRESH_INVALID");
  await prisma.refreshToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
  return { user: token.user, tokens: await rotateTokens(token.user) };
}

export async function logout(refreshToken?: string) {
  if (!refreshToken) return;
  const token = await verifyRefreshToken(refreshToken);
  if (token) await prisma.refreshToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return;
  const resetCode = cryptoRandomCode();
  await prisma.notification.create({
    data: {
      userId: user.id,
      type: "PASSWORD_RESET",
      title: "Password reset requested",
      body: `Use reset code ${resetCode}. Codes are delivered by the configured email provider.`
    }
  });
  await sendEmail({
    to: user.email,
    subject: "Civiq password reset",
    text: `Your Civiq password reset code is ${resetCode}.`
  });
}

function cryptoRandomCode() {
  return crypto.randomInt(100000, 999999).toString();
}
