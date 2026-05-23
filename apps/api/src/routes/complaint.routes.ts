import { Router } from "express";
import { ComplaintStatus, Role } from "@prisma/client";
import { z } from "zod";
import { requireAuth, requireRoles } from "../middlewares/auth.js";
import {
  assignComplaint,
  complaintCreateSchema,
  complaintQuerySchema,
  createComplaint,
  getComplaintForUser,
  listComplaints,
  updateComplaintStatus
} from "../services/complaint.service.js";
import { asyncHandler } from "../utils/errors.js";

export const complaintRouter = Router();
const idParamSchema = z.object({ id: z.string().min(1) });

complaintRouter.use(requireAuth);

complaintRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const query = complaintQuerySchema.parse(req.query);
    res.json(await listComplaints(req.user!, query));
  })
);

complaintRouter.post(
  "/",
  requireRoles(Role.CITIZEN, Role.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const complaint = await createComplaint(req.user!.id, complaintCreateSchema.parse(req.body));
    res.status(201).json({ complaint });
  })
);

complaintRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    res.json({ complaint: await getComplaintForUser(req.user!, id) });
  })
);

complaintRouter.patch(
  "/:id/status",
  requireRoles(Role.OFFICER, Role.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const body = z
      .object({
        status: z.nativeEnum(ComplaintStatus),
        remarks: z.string().min(3).max(2000),
        evidenceUrl: z.string().url().optional()
      })
      .parse(req.body);
    const { id } = idParamSchema.parse(req.params);
    const complaint = await updateComplaintStatus(req.user!, id, body.status, body.remarks, body.evidenceUrl);
    res.json({ complaint });
  })
);

complaintRouter.patch(
  "/:id/assign",
  requireRoles(Role.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { officerId } = z.object({ officerId: z.string().min(1) }).parse(req.body);
    const { id } = idParamSchema.parse(req.params);
    const complaint = await assignComplaint(req.user!.id, id, officerId);
    res.json({ complaint });
  })
);
