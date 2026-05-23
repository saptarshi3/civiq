"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { signup } from "@/services/auth";
import { useAuth } from "../providers";

export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", phone: "", ward: "" });
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="grid min-h-screen place-items-center px-5">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create citizen account</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={async event => {
              event.preventDefault();
              setError(null);
              try {
                const user = await signup(form);
                setUser(user);
                router.replace("/citizen/report");
              } catch (err) {
                setError(err instanceof Error ? err.message : "Unable to create account");
              }
            }}
          >
            <Field label="Full name">
              <Input value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} required />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required />
            </Field>
            <Field label="Password">
              <Input type="password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required minLength={10} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Phone">
                <Input value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} />
              </Field>
              <Field label="Ward">
                <Input value={form.ward} onChange={event => setForm({ ...form, ward: event.target.value })} />
              </Field>
            </div>
            {error ? <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}
            <Button>Create account</Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
