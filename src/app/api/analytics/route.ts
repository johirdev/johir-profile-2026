import type { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/auth";
import { RANGES, deleteViews, getReport, resolveRange, type Filters } from "@/server/analytics";
import { HttpError, fail, handle, isSameOrigin, ok, readJson } from "@/server/security";

const Query = z.object({
  range: z.enum(RANGES).default("7d"),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  kind: z.enum(["page", "project", "blog"]).optional(),
  slug: z.string().regex(/^[\w-]{1,120}$/).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
});
type Q = z.infer<typeof Query>;

function parse(input: Record<string, unknown>) {
  const q = Query.safeParse(input);
  if (!q.success) throw new HttpError(400, "Invalid analytics filters");
  try {
    const range = resolveRange(q.data.range, q.data.from, q.data.to);
    const filters: Filters = { kind: q.data.kind, slug: q.data.slug, country: q.data.country };
    return { q: q.data as Q, range, filters };
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
}

/** Analytics report for the admin dashboard. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  const params = Object.fromEntries([...req.nextUrl.searchParams].filter(([, v]) => v !== ""));
  const { range, filters } = parse(params);
  return ok(await getReport(range, filters));
});

/** Deletes recorded views for a range (+ optional filters). Super admin only. */
export const DELETE = handle(async (req: NextRequest) => {
  if (!isSameOrigin(req)) return fail("Cross-site request blocked", 403);
  await requireAdmin(req, "superadmin");
  const body = await readJson<Record<string, unknown>>(req);
  const clean = Object.fromEntries(Object.entries(body ?? {}).filter(([, v]) => v !== "" && v != null));
  const { range, filters } = parse(clean);
  return ok({ deleted: await deleteViews(range, filters) });
});
