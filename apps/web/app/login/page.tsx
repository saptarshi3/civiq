"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { login } from "@/services/auth";
import { useAuth } from "../providers";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState("admin@civiq.local");
  const [password, setPassword] = useState("CiviqAdmin#2026");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signInWithCredentials(nextEmail: string, nextPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const user = await login(nextEmail, nextPassword);
      setUser(user);
      router.replace(user.role === "SUPER_ADMIN" ? "/admin" : user.role === "OFFICER" ? "/officer" : "/citizen/report");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-[1fr_480px]">
      <section className="hidden border-r border-border bg-card px-12 py-10 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-primary font-bold text-primary-foreground">C</span>
          <span className="text-lg font-semibold">Civiq</span>
        </div>
        <div className="max-w-xl">
          <Building2 className="mb-5 h-10 w-10 text-primary" />
          <h1 className="text-4xl font-semibold tracking-normal">Civic operations built for accountable public infrastructure.</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            Report, route, prioritize, resolve, and measure civic issues through one secure municipal workflow.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">Enterprise-grade complaint management for smart-city teams.</p>
      </section>
      <section className="flex items-center justify-center px-5">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Sign in to Civiq</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-4"
              onSubmit={async event => {
                event.preventDefault();
                await signInWithCredentials(email, password);
              }}
            >
              <Field label="Email">
                <Input type="email" value={email} onChange={event => setEmail(event.target.value)} />
              </Field>
              <Field label="Password">
                <Input type="password" value={password} onChange={event => setPassword(event.target.value)} />
              </Field>
              {error ? <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
              <Button disabled={loading}>{loading ? "Signing in..." : "Sign in"}</Button>
              <Button
                type="button"
                variant="secondary"
                disabled={loading}
                onClick={() => signInWithCredentials("citizen@civiq.local", "CiviqCitizen#2026")}
              >
                Continue as citizen demo
              </Button>
              <Button type="button" variant="secondary" onClick={() => router.push("/signup")}>
                Create citizen account
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
