import { ComplaintCategory, ComplaintStatus, Prisma, Role, Severity } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { emitComplaintChanged } from "../realtime.js";
import { AppError } from "../utils/errors.js";
import { analyzeComplaint } from "./ml.service.js";
import { notifyRole, notifyUser } from "./notification.service.js";

export const complaintCreateSchema = z.object({
  title: z.string().min(5).max(140),
  description: z.string().min(20).max(4000),
  category: z.nativeEnum(ComplaintCategory),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  address: z.string().max(240).optional(),
  ward: z.string().max(80).optional(),
  imageIds: z.array(z.string().min(1)).max(6).default([])
});

export const complaintQuerySchema = z.object({
  status: z.nativeEnum(ComplaintStatus).optional(),
  category: z.nativeEnum(ComplaintCategory).optional(),
  severity: z.nativeEnum(Severity).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(5).max(100).default(20)
});

export async function createComplaint(userId: string, input: z.infer<typeof complaintCreateSchema>) {
  const department = await prisma.department.findFirst({
    where: { isActive: true, categories: { has: input.category } }
  });

  const images = input.imageIds.length
    ? await prisma.complaintImage.findMany({ where: { id: { in: input.imageIds }, uploadedById: userId, complaintId: null } })
    : [];

  const candidates = await findDuplicateCandidates(input.latitude, input.longitude, input.category);
  const ml = await analyzeComplaint({
    title: input.title,
    description: input.description,
    category: input.category,
    latitude: input.latitude,
    longitude: input.longitude,
    imageUrls: images.map(image => image.url),
    candidates
  });

  const referenceCode = `CVQ-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const complaint = await prisma.complaint.create({
    data: {
      referenceCode,
      title: input.title,
      description: input.description,
      category: input.category,
      severity: ml.available ? (ml.severity as Severity) : Severity.MEDIUM,
      latitude: new Prisma.Decimal(input.latitude),
      longitude: new Prisma.Decimal(input.longitude),
      address: input.address,
      ward: input.ward,
      citizenId: userId,
      departmentId: department?.id,
      duplicateConfidence: ml.duplicateConfidence,
      duplicateOfId: ml.duplicateOfId,
      aiMetadata: ml.metadata as Prisma.InputJsonValue,
      images: { connect: images.map(image => ({ id: image.id })) },
      updates: {
        create: {
          authorId: userId,
          remarks: "Complaint submitted by citizen.",
          status: ComplaintStatus.PENDING
        }
      }
    },
    include: complaintInclude
  });

  await notifyRole(Role.SUPER_ADMIN, {
    type: "COMPLAINT_CREATED",
    title: "New complaint submitted",
    body: `${complaint.referenceCode}: ${complaint.title}`,
    href: `/admin?complaint=${complaint.id}`
  });

  emitComplaintChanged(complaint);
  return complaint;
}

export async function listComplaints(user: Express.User, query: z.infer<typeof complaintQuerySchema>) {
  const where: Prisma.ComplaintWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.category) where.category = query.category;
  if (query.severity) where.severity = query.severity;
  if (query.search) {
    where.OR = [
      { title: { contains: query.search, mode: "insensitive" } },
      { referenceCode: { contains: query.search, mode: "insensitive" } },
      { description: { contains: query.search, mode: "insensitive" } }
    ];
  }

  if (user.role === Role.CITIZEN) where.citizenId = user.id;
  if (user.role === Role.OFFICER) where.assignments = { some: { officerId: user.id, endedAt: null } };

  const [items, total] = await prisma.$transaction([
    prisma.complaint.findMany({
      where,
      include: complaintInclude,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize
    }),
    prisma.complaint.count({ where })
  ]);

  return { items, total, page: query.page, pageSize: query.pageSize };
}

export async function getComplaintForUser(user: Express.User, id: string) {
  const complaint = await prisma.complaint.findUnique({ where: { id }, include: complaintInclude });
  if (!complaint) throw new AppError(404, "Complaint not found", "NOT_FOUND");
  if (user.role === Role.CITIZEN && complaint.citizenId !== user.id) throw new AppError(403, "Forbidden", "FORBIDDEN");
  if (user.role === Role.OFFICER && !complaint.assignments.some(item => item.officerId === user.id && !item.endedAt)) {
    throw new AppError(403, "Forbidden", "FORBIDDEN");
  }
  return complaint;
}

export async function updateComplaintStatus(user: Express.User, id: string, status: ComplaintStatus, remarks: string, evidenceUrl?: string) {
  const existing = await getComplaintForUser(user, id);
  if (user.role === Role.CITIZEN) throw new AppError(403, "Citizens cannot update complaint status", "FORBIDDEN");

  const complaint = await prisma.complaint.update({
    where: { id },
    data: {
      status,
      resolvedAt: status === ComplaintStatus.RESOLVED ? new Date() : null,
      updates: { create: { authorId: user.id, status, remarks, evidenceUrl } }
    },
    include: complaintInclude
  });

  await notifyUser({
    userId: existing.citizenId,
    type: "STATUS_CHANGED",
    title: "Complaint status updated",
    body: `${existing.referenceCode} is now ${status.replace("_", " ").toLowerCase()}.`,
    href: `/citizen/complaints?id=${existing.id}`
  });
  emitComplaintChanged(complaint);
  return complaint;
}

export async function assignComplaint(adminId: string, complaintId: string, officerId: string) {
  const officer = await prisma.user.findFirst({ where: { id: officerId, role: Role.OFFICER, isActive: true } });
  if (!officer) throw new AppError(404, "Officer not found", "OFFICER_NOT_FOUND");

  await prisma.officerAssignment.updateMany({
    where: { complaintId, endedAt: null },
    data: { endedAt: new Date() }
  });

  const complaint = await prisma.complaint.update({
    where: { id: complaintId },
    data: {
      status: ComplaintStatus.ASSIGNED,
      assignments: { create: { officerId, assignedById: adminId } },
      updates: { create: { authorId: adminId, status: ComplaintStatus.ASSIGNED, remarks: "Assigned to department officer." } }
    },
    include: complaintInclude
  });

  await notifyUser({
    userId: officerId,
    type: "COMPLAINT_ASSIGNED",
    title: "New complaint assigned",
    body: `${complaint.referenceCode}: ${complaint.title}`,
    href: `/officer?complaint=${complaint.id}`,
    email: officer.email
  });
  emitComplaintChanged(complaint);
  return complaint;
}

async function findDuplicateCandidates(latitude: number, longitude: number, category: ComplaintCategory) {
  const delta = 0.015;
  const rows = await prisma.complaint.findMany({
    where: {
      category,
      status: { notIn: [ComplaintStatus.RESOLVED, ComplaintStatus.REJECTED] },
      latitude: { gte: latitude - delta, lte: latitude + delta },
      longitude: { gte: longitude - delta, lte: longitude + delta }
    },
    include: { images: true },
    take: 30,
    orderBy: { createdAt: "desc" }
  });
  return rows.map(row => ({
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    imageUrls: row.images.map(image => image.url)
  }));
}

const complaintInclude = {
  citizen: { select: { id: true, email: true, profile: true } },
  department: true,
  images: true,
  updates: { include: { author: { select: { id: true, email: true, role: true, profile: true } } }, orderBy: { createdAt: "desc" as const } },
  assignments: { include: { officer: { select: { id: true, email: true, role: true, profile: true } } }, orderBy: { assignedAt: "desc" as const } }
};
