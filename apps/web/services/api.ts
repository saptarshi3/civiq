const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type RequestOptions = RequestInit & { auth?: boolean };

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export function getStoredTokens() {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("civiq.tokens");
  return raw ? (JSON.parse(raw) as { accessToken: string; refreshToken: string }) : null;
}

export function setStoredTokens(tokens: { accessToken: string; refreshToken: string } | null) {
  if (typeof window === "undefined") return;
  if (!tokens) localStorage.removeItem("civiq.tokens");
  else localStorage.setItem("civiq.tokens", JSON.stringify(tokens));
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const tokens = getStoredTokens();
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (tokens?.accessToken) headers.set("Authorization", `Bearer ${tokens.accessToken}`);
  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new ApiError(response.status, payload?.error?.message ?? "Request failed", payload?.error?.details);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export async function uploadImages(files: File[]) {
  const tokens = getStoredTokens();
  const data = new FormData();
  files.forEach(file => data.append("images", file));
  const response = await fetch(`${API_URL}/api/uploads/images`, {
    method: "POST",
    body: data,
    headers: tokens?.accessToken ? { Authorization: `Bearer ${tokens.accessToken}` } : undefined
  });
  if (!response.ok) throw new ApiError(response.status, "Image upload failed");
  return (await response.json()) as { images: Array<{ id: string; url: string }> };
}
