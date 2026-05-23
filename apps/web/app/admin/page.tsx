"use client";

import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { AnalyticsDashboard } from "@/components/dashboard/analytics-dashboard";
import { ComplaintTable } from "@/components/complaints/complaint-table";
import { AppShell } from "@/components/layout/app-shell";
import { listComplaints } from "@/services/complaints";

const ComplaintMap = dynamic(() => import("@/components/maps/complaint-map").then(mod => mod.ComplaintMap), { ssr: false });

export default function AdminPage() {
  const complaints = useQuery({ queryKey: ["complaints", "admin-map"], queryFn: () => listComplaints({ pageSize: 100 }) });
  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-normal">Operations dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage complaints, assignments, performance, and civic response health.</p>
      </div>
      <div className="grid gap-5">
        <AnalyticsDashboard />
        <ComplaintMap complaints={complaints.data?.items ?? []} />
        <ComplaintTable mode="admin" />
      </div>
    </AppShell>
  );
}
