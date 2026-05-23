import { api, setStoredTokens } from "./api";
import type { User } from "@/types/domain";

type AuthResponse = { user: User; accessToken: string; refreshToken: string };

export async function login(email: string, password: string) {
  const response = await api<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  setStoredTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
  return response.user;
}

export async function signup(input: { email: string; password: string; fullName: string; phone?: string; ward?: string }) {
  const response = await api<AuthResponse>("/auth/signup", { method: "POST", body: JSON.stringify(input) });
  setStoredTokens({ accessToken: response.accessToken, refreshToken: response.refreshToken });
  return response.user;
}

export async function me() {
  return (await api<{ user: User }>("/auth/me")).user;
}

export function logout() {
  setStoredTokens(null);
}
