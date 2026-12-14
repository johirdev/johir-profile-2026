import type { NextRequest } from "next/server";
import sharp, { type OutputInfo } from "sharp";
import { z } from "zod";
import { requireAdmin } from "@/server/auth";
import { connectDB } from "@/server/db";
import { sniff } from "@/server/media";
import { MediaModel } from "@/server/models";
import { fail, handle, isSameOrigin, ok, rateLimit } from "@/server/security";

export const runtime = "nodejs";

const MAX_INPUT = 15 * 1024 * 1024;
const MAX_WIDTH = 1600;
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);

/** Crop rectangle in pixels of the EXIF-oriented, rotated image (react-easy-crop's croppedAreaPixels). */
const cropSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
  rotation: z.number().finite().min(-360).max(360).default(0),
});

/**
 * Receives the original file plus crop parameters, then crops, rotates,
 * resizes (max 1600px wide) and re-encodes to WebP q80 on the server, and
 * returns a tiny blur placeholder alongside the stored URL.
 */
export const POST = handle(async (req: NextRequest) => {
  if (!isSameOrigin(req)) return fail("Cross-site request blocked", 403);
  const session = await requireAdmin(req);
  if (!rateLimit(`about-upload:${session.id}`, 40, 10 * 60 * 1000).ok) return fail("Upload limit reached — wait a few minutes", 429);
  if (Number(req.headers.get("content-length") || 0) > MAX_INPUT + 64_000) return fail("File too large (max 15 MB)", 413);

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("No file received");
  let crop: z.infer<typeof cropSchema>;
  try {
    const parsed = cropSchema.safeParse(JSON.parse(String(form.get("crop") ?? "")));
    if (!parsed.success) return fail("Invalid crop");
    crop = parsed.data;
  } catch {
    return fail("Invalid crop");
  }

  const input = Buffer.from(await file.arrayBuffer());
  if (input.length > MAX_INPUT) return fail("File too large (max 15 MB)", 413);
  const type = sniff(input);
  if (!type || !IMAGE_TYPES.has(type)) return fail("Only PNG, JPG, WEBP, GIF or AVIF images are allowed", 415);

  let output: Buffer;
  let info: OutputInfo;
  let blur: string;
  try {
    // 1. Apply EXIF orientation — the browser cropper sees the oriented image.
    let work = await sharp(input, { failOn: "error", limitInputPixels: 80_000_000 }).rotate().toBuffer();
    // 2. Free rotation, onto a transparent canvas the size of the rotated bounding box.
    const angle = ((crop.rotation % 360) + 360) % 360;
    if (angle !== 0) {
      work = await sharp(work).ensureAlpha().rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    }
    // 3. Clamp the crop to the real image and extract it.
    const meta = await sharp(work).metadata();
    const W = meta.width ?? 0;
    const H = meta.height ?? 0;
    const left = Math.max(0, Math.min(W - 1, Math.round(crop.x)));
    const top = Math.max(0, Math.min(H - 1, Math.round(crop.y)));
    const width = Math.max(1, Math.min(W - left, Math.round(crop.width)));
    const height = Math.max(1, Math.min(H - top, Math.round(crop.height)));

    const result = await sharp(work)
      .extract({ left, top, width, height })
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 80, effort: 5 })
      .toBuffer({ resolveWithObject: true });
    output = result.data;
    info = result.info;

    const tiny = await sharp(output).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
    blur = `data:image/webp;base64,${tiny.toString("base64")}`;
  } catch (err) {
    console.warn("[about-story] image processing failed:", (err as Error).message);
    return fail("That image could not be processed — try another file", 422);
  }

  await connectDB();
  const doc = await MediaModel.create({
    data: output,
    contentType: "image/webp",
    size: output.length,
    name: `about-story-${Date.now()}.webp`,
    uploadedBy: session.id,
  });
  return ok({ url: `/api/media/${doc._id}`, blur, w: info.width, h: info.height, size: output.length }, 201);
});
