import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE } from "@/server/auth";
import { hasDatabase } from "@/server/db";
import { classify, deviceOf, isBot, recordView } from "@/server/analytics";
import { clientIp, isSameOrigin, rateLimit } from "@/server/security";

const VID_COOKIE = "pf_vid";
const Body = z.object({
  path: z.string().max(200).regex(/^\/[\w\-./%~]*$/),
  ref: z.string().max(300).optional(),
});

const noContent = () => new NextResponse(null, { status: 204 });

/** Referring host (or utm_source), ignoring our own host. */
function refHost(raw: string | undefined, ownHost: string | null) {
  if (!raw) return undefined;
  if (raw.startsWith("utm:")) return raw.slice(4).toLowerCase().replace(/[^\w.-]/g, "").slice(0, 60) || undefined;
  try {
    const host = new URL(raw).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === ownHost?.replace(/^www\./, "").split(":")[0]) return undefined;
    return host.slice(0, 100);
  } catch {
    return undefined;
  }
}

/**
 * Records one page view (sent by PageViewTracker with sendBeacon).
 * Always answers 204 so the browser never shows errors for analytics.
 */
export async function POST(req: NextRequest) {
  try {
    if (!hasDatabase() || !isSameOrigin(req)) return noContent();
    const ua = req.headers.get("user-agent") ?? "";
    if (isBot(ua)) return noContent();
    // The admin's own browsing is not counted.
    if (req.cookies.get(SESSION_COOKIE)) return noContent();

    const ip = clientIp(req);
    if (!rateLimit(`track:${ip}`, 120, 10 * 60_000).ok) return noContent();

    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return noContent();
    const { path, ref } = parsed.data;
    if (/^\/(admin|api)(\/|$)/.test(path)) return noContent();

    const countryHeader = (req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry") || "").toUpperCase();
    const country = /^[A-Z]{2}$/.test(countryHeader) && countryHeader !== "XX" && countryHeader !== "T1" ? countryHeader : "ZZ";

    // Visitor id: random first-party cookie. With Global Privacy Control we set
    // no cookie and use a hash that rotates daily (unique per day only).
    const gpc = req.headers.get("sec-gpc") === "1";
    let vid = req.cookies.get(VID_COOKIE)?.value;
    let setCookie = false;
    if (gpc) {
      const day = new Date().toISOString().slice(0, 10);
      vid = createHash("sha256").update(`${process.env.JWT_SECRET ?? "pf"}:${day}:${ip}:${ua}`).digest("hex").slice(0, 32);
    } else if (!vid || !/^[a-f0-9]{32}$/.test(vid)) {
      vid = randomBytes(16).toString("hex");
      setCookie = true;
    }

    await recordView({
      ts: new Date(),
      path,
      ...classify(path),
      vid,
      country,
      ref: refHost(ref, req.headers.get("x-forwarded-host") || req.headers.get("host")),
      device: deviceOf(ua),
    });

    const res = noContent();
    if (setCookie) {
      res.cookies.set(VID_COOKIE, vid, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 365 * 24 * 3600,
      });
    }
    return res;
  } catch {
    return noContent();
  }
}
