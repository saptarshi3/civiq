"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Search } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { cn, formatStatus, severityTone } from "@/lib/utils";
import { assignComplaint, listComplaints, updateComplaintStatus } from "@/services/complaints";
import { api } from "@/services/api";
import type { ComplaintStatus, User } from "@/types/domain";

export function ComplaintTable({ mode }: { mode: "citizen" | "officer" | "admin" }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ComplaintStatus | "">("");
  const complaints = useQuery({ queryKey: ["complaints", mode, search, status], queryFn: () => listComplaints({ search, status: status || undefined }) });
  const officers = useQuery({
    queryKey: ["officers"],
    queryFn: () => api<{ officers: User[] }>("/users/officers"),
    enabled: mode === "admin"
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: ComplaintStatus }) =>
      updateComplaintStatus(id, { status: nextStatus, remarks: `Status moved to ${formatStatus(nextStatus)} from Civiq workspace.` }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["complaints"] })
  });
  const assignMutation = useMutation({
    mutationFn: ({ id, officerId }: { id: string; officerId: string }) => assignComplaint(id, officerId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["complaints"] })
  });

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
        <div className="relative md:w-80">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search complaints" value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <Select className="md:w-48" value={status} onChange={event => setStatus(event.target.value as ComplaintStatus | "")}>
          <option value="">All statuses</option>
          {["PENDING", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "REJECTED"].map(item => (
            <option key={item} value={item}>{formatStatus(item)}</option>
          ))}
        </Select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-muted/60 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Reference</th>
              <th className="px-4 py-3">Issue</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Severity</th>
              <th className="px-4 py-3">Department</th>
              {mode !== "citizen" ? <th className="px-4 py-3">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {complaints.data?.items.map(complaint => (
              <tr key={complaint.id} className="border-t border-border">
                <td className="whitespace-nowrap px-4 py-3 font-medium">{complaint.referenceCode}</td>
                <td className="min-w-72 px-4 py-3">
                  <p className="font-medium">{complaint.title}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{complaint.description}</p>
                </td>
                <td className="px-4 py-3"><Badge className="bg-muted text-foreground">{formatStatus(complaint.status)}</Badge></td>
                <td className="px-4 py-3"><Badge className={cn(severityTone(complaint.severity))}>{complaint.severity}</Badge></td>
                <td className="px-4 py-3">{complaint.department?.name ?? "Unassigned"}</td>
                {mode !== "citizen" ? (
                  <td className="min-w-64 px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {mode === "admin" ? (
                        <Select
                          className="h-8 w-44"
                          defaultValue=""
                          onChange={event => event.target.value && assignMutation.mutate({ id: complaint.id, officerId: event.target.value })}
                        >
                          <option value="">Assign officer</option>
                          {officers.data?.officers.map(officer => (
                            <option key={officer.id} value={officer.id}>{officer.profile?.fullName ?? officer.email}</option>
                          ))}
                        </Select>
                      ) : null}
                      <Button size="sm" variant="secondary" onClick={() => statusMutation.mutate({ id: complaint.id, nextStatus: "IN_PROGRESS" })}>
                        Start
                      </Button>
                      <Button size="sm" onClick={() => statusMutation.mutate({ id: complaint.id, nextStatus: "RESOLVED" })}>
                        <CheckCircle2 className="h-4 w-4" />
                        Resolve
                      </Button>
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
        {!complaints.isLoading && !complaints.data?.items.length ? (
          <div className="p-8 text-center text-sm text-muted-foreground">No complaints match the current filters.</div>
        ) : null}
      </div>
    </div>
  );
}
