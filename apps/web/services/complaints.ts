import type { Complaint, ComplaintStatus, Category, Severity } from "@/types/domain";
import { api } from "./api";

export type ComplaintFilters = {
  status?: ComplaintStatus;
  category?: Category;
  severity?: Severity;
  search?: string;
  page?: number;
  pageSize?: number;
};

export function listComplaints(filters: ComplaintFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, String(value));
  });
  return api<{ items: Complaint[]; total: number; page: number; pageSize: number }>(`/complaints?${params.toString()}`);
}

export function createComplaint(input: unknown) {
  return api<{ complaint: Complaint }>("/complaints", { method: "POST", body: JSON.stringify(input) });
}

export function updateComplaintStatus(id: string, input: { status: ComplaintStatus; remarks: string; evidenceUrl?: string }) {
  return api<{ complaint: Complaint }>(`/complaints/${id}/status`, { method: "PATCH", body: JSON.stringify(input) });
}

export function assignComplaint(id: string, officerId: string) {
  return api<{ complaint: Complaint }>(`/complaints/${id}/assign`, { method: "PATCH", body: JSON.stringify({ officerId }) });
}

export function analyticsOverview() {
  return api<{
    statusCounts: Array<{ status: string; _count: number }>;
    categoryCounts: Array<{ category: string; _count: number }>;
    unresolved: number;
    criticalOpen: number;
    averageResolutionHours: number;
    departmentWorkload: Array<{ id: string; name: string; totalComplaints: number; openComplaints: number; officers: number }>;
    trends: Array<{ date: string; complaints: number; resolved: number }>;
  }>("/analytics/overview");
}
