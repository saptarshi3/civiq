"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BarChart3, Bell, LogOut, MapPinned, Moon, PlusCircle, Sun, UserRoundCheck } from "lucide-react";
import { useTheme } from "next-themes";
import { useAuth } from "@/app/providers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { logout } from "@/services/auth";

const nav = {
  CITIZEN: [
    { href: "/citizen/report", label: "Report", icon: PlusCircle },
    { href: "/citizen/complaints", label: "My complaints", icon: MapPinned }
  ],
  OFFICER: [{ href: "/officer", label: "Officer queue", icon: UserRoundCheck }],
  SUPER_ADMIN: [{ href: "/admin", label: "Operations", icon: BarChart3 }]
};

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, setUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  if (loading) return <main className="grid min-h-screen place-items-center text-sm text-muted-foreground">Loading secure workspace...</main>;
  if (!user) {
    router.replace("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-card px-3 py-4 lg:block">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">C</span>
          <span>
            <span className="block text-sm font-semibold">Civiq</span>
            <span className="block text-xs text-muted-foreground">Civic Operations</span>
          </span>
        </Link>
        <nav className="space-y-1">
          {nav[user.role].map(item => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground",
                  pathname === item.href && "bg-muted text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:px-8">
          <div>
            <p className="text-sm font-medium">{user.profile?.fullName ?? user.email}</p>
            <p className="text-xs text-muted-foreground">{user.role.replace("_", " ").toLowerCase()}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" title="Notifications">
              <Bell className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} title="Toggle theme">
              <Sun className="hidden h-4 w-4 dark:block" />
              <Moon className="h-4 w-4 dark:hidden" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                logout();
                setUser(null);
                router.replace("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
