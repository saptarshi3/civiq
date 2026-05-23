"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./providers";

export default function Home() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (user.role === "SUPER_ADMIN") router.replace("/admin");
    else if (user.role === "OFFICER") router.replace("/officer");
    else router.replace("/citizen/report");
  }, [loading, router, user]);

  return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Opening Civiq workspace...</main>;
}
