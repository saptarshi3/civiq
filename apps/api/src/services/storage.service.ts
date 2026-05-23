import crypto from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../config/env.js";
import { AppError } from "../utils/errors.js";

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxBytes = 8 * 1024 * 1024;

const client = new S3Client({
  endpoint: env.S3_ENDPOINT,
  region: env.S3_REGION,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY
  },
  forcePathStyle: env.S3_FORCE_PATH_STYLE
});

export async function uploadImage(file: Express.Multer.File, userId: string) {
  if (!allowedMimeTypes.has(file.mimetype)) {
    throw new AppError(415, "Only JPEG, PNG, and WebP images are accepted", "INVALID_FILE_TYPE");
  }
  if (file.size > maxBytes) {
    throw new AppError(413, "Images must be smaller than 8 MB", "FILE_TOO_LARGE");
  }

  const checksum = crypto.createHash("sha256").update(file.buffer).digest("hex");
  const extension = file.mimetype === "image/png" ? "png" : file.mimetype === "image/webp" ? "webp" : "jpg";
  const objectKey = `complaints/${userId}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

  await client.send(
    new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: objectKey,
      Body: file.buffer,
      ContentType: file.mimetype,
      ChecksumSHA256: Buffer.from(checksum, "hex").toString("base64")
    })
  );

  return {
    objectKey,
    url: `${env.PUBLIC_ASSET_BASE_URL}/${objectKey}`,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    checksum
  };
}
