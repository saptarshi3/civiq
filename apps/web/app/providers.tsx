"use client";

import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { io } from "socket.io-client";
import { getStoredTokens } from "@/services/api";
import { me } from "@/services/auth";
import type { User } from "@/types/domain";

const AuthContext = createContext<{
  user: User | null;
  loading: boolean;
  setUser: (user: User | null) => void;
}>({ user: null, loading: true, setUser: () => undefined });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 }
  }
});

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getStoredTokens()) {
      setLoading(false);
      return;
    }
    me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(() => ({ user, loading, setUser }), [user, loading]);
  return (
    <AuthContext.Provider value={value}>
      <RealtimeBridge user={user} />
      {children}
    </AuthContext.Provider>
  );
}

function RealtimeBridge({ user }: { user: User | null }) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!user) return;
    const socket = io(process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:4000", {
      auth: { userId: user.id, role: user.role }
    });
    socket.on("complaint:changed", () => {
      queryClient.invalidateQueries({ queryKey: ["complaints"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    });
    socket.on("notification:new", () => queryClient.invalidateQueries({ queryKey: ["notifications"] }));
    return () => {
      socket.disconnect();
    };
  }, [queryClient, user]);
  return null;
}

export function useAuth() {
  return useContext(AuthContext);
}
