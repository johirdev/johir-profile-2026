import "server-only";
import mongoose, { Schema, type Model, type PipelineStage } from "mongoose";
import { connectDB } from "./db";
import { contentModel } from "./models";

/* ============================================================
   Privacy-friendly page-view analytics.
   One document per page view. No IP address or personal data is
   stored: `vid` is a random first-party cookie id (or, for visitors
   sending Global Privacy Control, a hash that changes every day),
   and the country comes from the hosting edge (Vercel / Cloudflare).
   ============================================================ */

export type ViewKind = "page" | "project" | "blog";
export type Device = "mobile" | "tablet" | "desktop";

export interface ViewDoc {
  ts: Date;
  path: string;
  kind: ViewKind;
  slug?: string;
  vid: string;
  country: string; // ISO 3166-1 alpha-2, "ZZ" = unknown
  ref?: string; // referring host or utm_source
  device: Device;
}

const { models, model } = mongoose;

export const ViewModel: Model<ViewDoc> =
  (models.pf_views as Model<ViewDoc>) ||
  (() => {
    const schema = new Schema<ViewDoc>(
      {
        ts: { type: Date, required: true },
        path: { type: String, required: true, maxlength: 200 },
        kind: { type: String, enum: ["page", "project", "blog"], required: true },
        slug: { type: String, maxlength: 120 },
        vid: { type: String, required: true, maxlength: 64 },
        country: { type: String, required: true, maxlength: 2 },
        ref: { type: String, maxlength: 100 },
        device: { type: String, enum: ["mobile", "tablet", "desktop"], required: true },
      },
      { collection: "pf_views", versionKey: false },
    );
    schema.index({ ts: -1 });
    schema.index({ kind: 1, slug: 1, ts: -1 });
    schema.index({ country: 1, ts: -1 });
    return model<ViewDoc>("pf_views", schema);
  })();

/* ── Time ranges (Asia/Dhaka, UTC+6, no DST) ───────────────────────── */

export const TZ = "Asia/Dhaka";
const OFFSET_MS = 6 * 3600_000;
const DAY = 86_400_000;
const TZ_OFFSET = "+06:00";

export const RANGES = ["today", "7d", "15d", "30d", "3m", "6m", "1y", "custom", "all"] as const;
export type RangeKey = (typeof RANGES)[number];
const RANGE_DAYS: Partial<Record<RangeKey, number>> = { "7d": 7, "15d": 15, "30d": 30, "3m": 90, "6m": 182, "1y": 365 };
const EPOCH = new Date("2024-01-01T00:00:00Z");

/** Local (Dhaka) midnight, as a UTC instant, of the day containing `t`. */
const dayStart = (t: number) => Math.floor((t + OFFSET_MS) / DAY) * DAY - OFFSET_MS;
/** "2026-12-14" (local date) → that local midnight as a UTC instant. */
const parseLocalDate = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3]) - OFFSET_MS;
};

export type Bucket = "hour" | "day" | "week";
export interface ResolvedRange {
  from: Date;
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  bucket: Bucket;
}

/** Turns a range key (or custom YYYY-MM-DD dates, inclusive) into concrete instants. */
export function resolveRange(range: RangeKey, fromStr?: string, toStr?: string, now = Date.now()): ResolvedRange {
  let from: number;
  let to = now;
  if (range === "today") from = dayStart(now);
  else if (range === "all") from = EPOCH.getTime();
  else if (range === "custom") {
    from = parseLocalDate(fromStr ?? "");
    to = parseLocalDate(toStr ?? "") + DAY; // inclusive end date
    if (!Number.isFinite(from) || !Number.isFinite(to) || from >= to) throw new RangeError("Pick a valid start and end date");
    if (to - from > 3 * 366 * DAY) throw new RangeError("Custom ranges can span at most 3 years");
  } else from = dayStart(now) - ((RANGE_DAYS[range] ?? 7) - 1) * DAY;

  const span = to - from;
  const bucket: Bucket = span <= 2 * DAY ? "hour" : span <= 120 * DAY ? "day" : "week";
  return { from: new Date(from), to: new Date(to), prevFrom: new Date(from - span), prevTo: new Date(from), bucket };
}

/** Every bucket start in the range, so the chart has no gaps. */
function bucketKeys(from: Date, to: Date, bucket: Bucket): number[] {
  const keys: number[] = [];
  let t: number;
  if (bucket === "hour") t = Math.floor(from.getTime() / 3600_000) * 3600_000;
  else if (bucket === "day") t = dayStart(from.getTime());
  else {
    const d = dayStart(from.getTime());
    const weekday = new Date(d + OFFSET_MS).getUTCDay(); // 0 = Sunday
    t = d - ((weekday + 6) % 7) * DAY; // back to Monday
  }
  const step = bucket === "hour" ? 3600_000 : bucket === "day" ? DAY : 7 * DAY;
  for (; t < to.getTime() && keys.length < 2000; t += step) keys.push(t);
  return keys;
}

/* ── Querying ─────────────────────────────────────────────────────── */

export interface Filters {
  kind?: ViewKind;
  slug?: string;
  country?: string;
}

const matchFor = (from: Date, to: Date, f: Filters) => {
  const m: Record<string, unknown> = { ts: { $gte: from, $lt: to } };
  if (f.kind) m.kind = f.kind;
  if (f.kind && f.kind !== "page" && f.slug) m.slug = f.slug;
  if (f.country) m.country = f.country;
  return m;
};

/** views + unique visitors for a match, grouped by `key` (or overall when null). */
const viewsAndUniques = (key: unknown): PipelineStage.FacetPipelineStage[] => [
  { $group: { _id: { k: key, v: "$vid" }, n: { $sum: 1 } } },
  { $group: { _id: "$_id.k", views: { $sum: "$n" }, uniques: { $sum: 1 } } },
];

type Row = { _id: string | null; views: number; uniques: number };
const rows = (r: Row[] | undefined, limit?: number) =>
  (r ?? [])
    .filter((x) => x._id)
    .sort((a, b) => b.views - a.views || b.uniques - a.uniques)
    .slice(0, limit)
    .map((x) => ({ key: String(x._id), views: x.views, uniques: x.uniques }));

export async function getReport(range: ResolvedRange, filters: Filters) {
  await connectDB();
  const match = matchFor(range.from, range.to, filters);

  const [facet] = await ViewModel.aggregate<Record<string, Row[]>>([
    { $match: match },
    {
      $facet: {
        totals: viewsAndUniques(null),
        series: viewsAndUniques({ $dateTrunc: { date: "$ts", unit: range.bucket, timezone: TZ_OFFSET, startOfWeek: "monday" } }),
        countries: viewsAndUniques("$country"),
        pages: viewsAndUniques("$path"),
        projects: [{ $match: { kind: "project" } }, ...viewsAndUniques("$slug")],
        blogs: [{ $match: { kind: "blog" } }, ...viewsAndUniques("$slug")],
        referrers: [{ $match: { ref: { $exists: true, $ne: "" } } }, ...viewsAndUniques("$ref")],
        devices: viewsAndUniques("$device"),
      },
    },
  ]);

  const [prev] = await ViewModel.aggregate<Row>([{ $match: matchFor(range.prevFrom, range.prevTo, filters) }, ...viewsAndUniques(null)]);

  // Countries seen in the range (ignoring the country filter) for the dropdown.
  const countryOptions = await ViewModel.distinct("country", matchFor(range.from, range.to, { ...filters, country: undefined }));

  const [projects, blogs] = await Promise.all([
    contentModel("projects").find({}, { title: 1, slug: 1 }).lean(),
    contentModel("blogs").find({}, { title: 1, slug: 1 }).lean(),
  ]);
  const titleOf = (list: Record<string, unknown>[]) => new Map(list.map((d) => [String(d.slug), String(d.title)]));
  const projectTitles = titleOf(projects);
  const blogTitles = titleOf(blogs);

  const totals = facet.totals?.[0] ?? { views: 0, uniques: 0 };
  const byBucket = new Map((facet.series ?? []).map((r) => [new Date(r._id as unknown as Date).getTime(), r]));
  const series = bucketKeys(range.from, range.to, range.bucket).map((t) => ({
    t,
    views: byBucket.get(t)?.views ?? 0,
    uniques: byBucket.get(t)?.uniques ?? 0,
  }));

  const countries = rows(facet.countries);
  const withTitles = (r: ReturnType<typeof rows>, titles: Map<string, string>) => r.map((x) => ({ ...x, title: titles.get(x.key) ?? x.key }));

  return {
    range: { from: range.from.getTime(), to: range.to.getTime(), bucket: range.bucket, tz: TZ },
    totals: { views: totals.views, uniques: totals.uniques },
    previous: { views: prev?.views ?? 0, uniques: prev?.uniques ?? 0 },
    series,
    countries: countries.slice(0, 10),
    countryCount: countries.length,
    pages: rows(facet.pages, 10),
    projects: withTitles(rows(facet.projects), projectTitles),
    blogs: withTitles(rows(facet.blogs), blogTitles),
    referrers: rows(facet.referrers, 8),
    devices: rows(facet.devices),
    options: {
      countries: (countryOptions as string[]).filter(Boolean).sort(),
      projects: projects.map((p) => ({ slug: String(p.slug), title: String(p.title) })),
      blogs: blogs.map((b) => ({ slug: String(b.slug), title: String(b.title) })),
    },
  };
}

export type AnalyticsReport = Awaited<ReturnType<typeof getReport>>;

/** Deletes page views in the range (optionally only those matching the filters). */
export async function deleteViews(range: ResolvedRange, filters: Filters) {
  await connectDB();
  const { deletedCount } = await ViewModel.deleteMany(matchFor(range.from, range.to, filters));
  return deletedCount ?? 0;
}

/* ── Recording ────────────────────────────────────────────────────── */

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|skype|curl|wget|python|axios|node-fetch|go-http|java\/|httpclient|postman|insomnia/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

export const deviceOf = (ua: string): Device => (/iPad|Tablet|PlayBook|Silk|Kindle/i.test(ua) ? "tablet" : /Mobi|Android|iPhone|iPod/i.test(ua) ? "mobile" : "desktop");

/** /projects/x → project "x", /blog/y → blog "y", anything else → page. */
export function classify(path: string): { kind: ViewKind; slug?: string } {
  const p = /^\/projects\/([\w-]{1,120})\/?$/.exec(path);
  if (p) return { kind: "project", slug: p[1] };
  const b = /^\/blog\/([\w-]{1,120})\/?$/.exec(path);
  if (b) return { kind: "blog", slug: b[1] };
  return { kind: "page" };
}

export async function recordView(v: ViewDoc) {
  await connectDB();
  await ViewModel.create(v);
}
