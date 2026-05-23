import { Router } from "express";
import multer from "multer";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middlewares/auth.js";
import { uploadImage } from "../services/storage.service.js";
import { asyncHandler } from "../utils/errors.js";

export const uploadRouter = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 6 } });

uploadRouter.post(
  "/images",
  requireAuth,
  upload.array("images", 6),
  asyncHandler(async (req, res) => {
    const files = (req.files ?? []) as Express.Multer.File[];
    const uploaded = await Promise.all(files.map(file => uploadImage(file, req.user!.id)));
    const records = await prisma.$transaction(
      uploaded.map(file =>
        prisma.complaintImage.create({
          data: { ...file, uploadedById: req.user!.id }
        })
      )
    );
    res.status(201).json({ images: records });
  })
);
