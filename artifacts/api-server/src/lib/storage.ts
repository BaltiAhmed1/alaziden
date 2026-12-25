import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { supabaseAdmin } from "./supabase";
import { logger } from "./logger";
import { fromBuffer } from "file-type";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

export const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), "uploads");

function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

/**
 * Validates image buffer by magic bytes and uploads to Supabase Storage
 * when configured, or falls back to safe local disk storage under /api/uploads.
 */
export async function uploadImage(
  file: Express.Multer.File,
  bucket: string = "images"
): Promise<string | null> {
  try {
    if (!file || !file.buffer || file.buffer.length === 0) {
      logger.error("No file buffer provided for upload");
      return null;
    }

    // Magic byte validation to prevent spoofed/malicious uploads
    const typeInfo = await fromBuffer(file.buffer);
    if (
      !typeInfo ||
      !ALLOWED_MIME_TYPES.has(typeInfo.mime) ||
      !ALLOWED_EXTENSIONS.has(typeInfo.ext)
    ) {
      logger.error(
        { fileType: typeInfo?.mime, ext: typeInfo?.ext },
        "Invalid image type detected by magic bytes"
      );
      return null;
    }

    const randomId = crypto.randomBytes(8).toString("hex");
    const fileName = `${Date.now()}-${randomId}.${typeInfo.ext}`;

    if (isSupabaseConfigured()) {
      logger.info({ bucket, fileName }, "Attempting Supabase upload");
      const { error } = await supabaseAdmin.storage
        .from(bucket)
        .upload(fileName, file.buffer, {
          contentType: typeInfo.mime,
          upsert: false,
        });

      if (!error) {
        const { data: publicUrlData } = supabaseAdmin.storage
          .from(bucket)
          .getPublicUrl(fileName);

        if (publicUrlData?.publicUrl) {
          logger.info({ publicUrl: publicUrlData.publicUrl }, "Supabase upload successful");
          return publicUrlData.publicUrl;
        }
      } else {
        logger.warn(
          { err: error.message, bucket },
          "Supabase upload failed; falling back to local disk storage"
        );
      }
    }

    // Safe local disk fallback
    await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
    const destination = path.resolve(LOCAL_UPLOADS_DIR, path.basename(fileName));
    if (!destination.startsWith(LOCAL_UPLOADS_DIR)) {
      logger.error("Path traversal attempt blocked in uploadImage");
      return null;
    }

    await fs.writeFile(destination, file.buffer);
    const localUrl = `/api/uploads/${path.basename(fileName)}`;
    logger.info({ localUrl }, "Local upload successful");
    return localUrl;
  } catch (err) {
    logger.error({ err }, "Unexpected error during image upload");
    return null;
  }
}

/**
 * Deletes an image from Supabase Storage or local uploads directory.
 */
export async function deleteImage(
  url: string,
  bucket: string = "images"
): Promise<boolean> {
  try {
    if (!url) return false;

    if (url.startsWith("/api/uploads/")) {
      const safeName = path.basename(url.slice("/api/uploads/".length));
      const target = path.resolve(LOCAL_UPLOADS_DIR, safeName);
      if (!target.startsWith(LOCAL_UPLOADS_DIR)) return false;
      await fs.unlink(target).catch(() => {});
      return true;
    }

    if (!isSupabaseConfigured()) return false;

    const marker = `${bucket}/`;
    const idx = url.indexOf(marker);
    if (idx === -1) {
      return false;
    }

    const filePath = url.slice(idx + marker.length).split("?")[0];
    if (!filePath) return false;

    const { error } = await supabaseAdmin.storage.from(bucket).remove([filePath]);
    if (error) {
      logger.warn({ err: error.message, filePath }, "Supabase storage delete failed");
      return false;
    }
    return true;
  } catch (err) {
    logger.error({ err }, "Unexpected error during image deletion");
    return false;
  }
}
