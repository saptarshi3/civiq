import { ComplaintStatus, Severity } from "@prisma/client";
import { prisma } from "../config/prisma.js";

export async function getAnalyticsOverview() {
  const [statusCounts, categoryCounts, severityCounts, departmentWorkload, recentComplaints, resolved] = await Promise.all([
    prisma.complaint.groupBy({ by: ["status"], _count: true }),
    prisma.complaint.groupBy({ by: ["category"], _count: true }),
    prisma.complaint.groupBy({ by: ["severity"], _count: true }),
    prisma.department.findMany({
      include: {
        _count: { select: { complaints: true, profiles: true } },
        complaints: { where: { status: { in: [ComplaintStatus.PENDING, ComplaintStatus.ASSIGNED, ComplaintStatus.IN_PROGRESS] } }, select: { id: true } }
      },
      orderBy: { name: "asc" }
    }),
    prisma.complaint.findMany({
      select: { createdAt: true, status: true, category: true },
      where: { createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } }
    }),
    prisma.complaint.findMany({
      where: { status: ComplaintStatus.RESOLVED, resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true }
    })
  ]);

  const averageResolutionHours = resolved.length
    ? resolved.reduce((sum, row) => sum + ((row.resolvedAt?.getTime() ?? 0) - row.createdAt.getTime()) / 36e5, 0) / resolved.length
    : 0;

  const unresolved = statusCounts
    .filter(item => item.status !== ComplaintStatus.RESOLVED && item.status !== ComplaintStatus.REJECTED)
    .reduce((sum, item) => sum + item._count, 0);

  return {
    statusCounts,
    categoryCounts,
    severityCounts,
    unresolved,
    criticalOpen: severityCounts.find(item => item.severity === Severity.CRITICAL)?._count ?? 0,
    averageResolutionHours,
    departmentWorkload: departmentWorkload.map(dept => ({
      id: dept.id,
      name: dept.name,
      totalComplaints: dept._count.complaints,
      openComplaints: dept.complaints.length,
      officers: dept._count.profiles
    })),
    trends: groupByDay(recentComplaints)
  };
}

function groupByDay(rows: { createdAt: Date; status: string; category: string }[]) {
  const map = new Map<string, { date: string; complaints: number; resolved: number }>();
  for (const row of rows) {
    const date = row.createdAt.toISOString().slice(0, 10);
    const current = map.get(date) ?? { date, complaints: 0, resolved: 0 };
    current.complaints += 1;
    if (row.status === "RESOLVED") current.resolved += 1;
    map.set(date, current);
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}
