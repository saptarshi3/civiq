"use client";

import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { analyticsOverview } from "@/services/complaints";

export function AnalyticsDashboard() {
  const analytics = useQuery({ queryKey: ["analytics"], queryFn: analyticsOverview });
  const data = analytics.data;

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-4">
        <Metric title="Open complaints" value={data?.unresolved ?? 0} />
        <Metric title="Critical open" value={data?.criticalOpen ?? 0} />
        <Metric title="Avg resolution" value={`${(data?.averageResolutionHours ?? 0).toFixed(1)}h`} />
        <Metric title="Departments" value={data?.departmentWorkload.length ?? 0} />
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_.8fr]">
        <Card>
          <CardHeader><CardTitle>Complaint trend</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trends ?? []}>
                <defs>
                  <linearGradient id="complaints" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="complaints" stroke="hsl(var(--primary))" fill="url(#complaints)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Department workload</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data?.departmentWorkload.map(dept => (
              <div key={dept.id}>
                <div className="flex justify-between text-sm">
                  <span>{dept.name}</span>
                  <span className="text-muted-foreground">{dept.openComplaints} open</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-primary" style={{ width: `${Math.min(100, dept.totalComplaints * 12)}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Metric({ title, value }: { title: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-medium uppercase text-muted-foreground">{title}</p>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}
