import "server-only";

/**
 * The type is decided from the file's magic bytes, never from the browser's
 * Content-Type or the extension. SVG is deliberately not accepted — it can
 * carry script.
 */
export function sniff(b: Buffer): string | null {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 6) === "GIF87a" || b.toString("ascii", 0, 6) === "GIF89a") return "image/gif";
  if (b.toString("ascii", 4, 12) === "ftypavif") return "image/avif";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}

export const mediaIdFromUrl = (url: string) => /^\/api\/media\/([0-9a-f]{24})$/i.exec(url)?.[1] ?? null;
