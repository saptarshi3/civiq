import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Role, User } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export function signAccessToken(user: Pick<User, "id" | "email" | "role">) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"]
  });
}

export async function createRefreshToken(userId: string) {
  const refreshToken = crypto.randomBytes(48).toString("hex");
  const tokenHash = await bcrypt.hash(refreshToken, 12);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
  return refreshToken;
}

export async function verifyRefreshToken(refreshToken: string) {
  const activeTokens = await prisma.refreshToken.findMany({
    where: { revokedAt: null, expiresAt: { gt: new Date() } },
    include: { user: true }
  });
  for (const row of activeTokens) {
    if (await bcrypt.compare(refreshToken, row.tokenHash)) return row;
  }
  return null;
}

export async function rotateTokens(user: Pick<User, "id" | "email" | "role">): Promise<TokenPair> {
  return {
    accessToken: signAccessToken(user),
    refreshToken: await createRefreshToken(user.id)
  };
}

export function roleRank(role: Role) {
  return role === "SUPER_ADMIN" ? 3 : role === "OFFICER" ? 2 : 1;
}
