"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, BookOpen, CalendarRange, Eye, FolderKanban, Globe2, Loader2, RefreshCw, Table2, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { AnalyticsReport } from "@/server/analytics";
import { api } from "./api";
import Confirm from "./Confirm";

const TZ = "Asia/Dhaka";
const RANGES = [
  ["today", "Today"],
  ["7d", "7 days"],
  ["15d", "15 days"],
  ["30d", "30 days"],
  ["3m", "3 months"],
  ["6m", "6 months"],
  ["1y", "1 year"],
  ["all", "All time"],
  ["custom", "Custom"],
] as const;
type RangeKey = (typeof RANGES)[number][0];
type Kind = "" | "page" | "project" | "blog";

/** Today's date in Dhaka as YYYY-MM-DD. */
const todayLocal = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const daysAgoLocal = (n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(Date.now() - n * 86_400_000));

const nf = new Intl.NumberFormat("en");
const regionNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryName = (code: string) => (code === "ZZ" ? "Unknown" : (regionNames?.of(code) ?? code));
const flag = (code: string) => (code === "ZZ" || code.length !== 2 ? "🌐" : String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))));

export default function AnalyticsDashboard({ canDelete }: { canDelete: boolean }) {
  const [range, setRange] = useState<RangeKey>("7d");
  const [from, setFrom] = useState(daysAgoLocal(6));
  const [to, setTo] = useState(todayLocal());
  const [kind, setKind] = useState<Kind>("");
  const [country, setCountry] = useState("");
  const [data, setData] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const p = new URLSearchParams({ range });
    if (range === "custom") {
      p.set("from", from);
      p.set("to", to);
    }
    if (kind) p.set("kind", kind);
    if (country) p.set("country", country);
    return p.toString();
  }, [range, from, to, kind, country]);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api<AnalyticsReport>(`/api/analytics?${query}`)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [query]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch whenever the filters change
  useEffect(load, [load]);

  const projectViews = data?.projects.reduce((s, r) => s + r.views, 0) ?? 0;
  const blogViews = data?.blogs.reduce((s, r) => s + r.views, 0) ?? 0;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analytics</h1>
          <p className="mt-1 text-sm text-soft">Who visited, when and from where — plus views for every project and blog post. Times are Bangladesh time.</p>
        </div>
        <button onClick={load} className="btn-ghost !py-2" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {/* ── Filters (one row) ── */}
      <div className="panel mb-6 flex flex-wrap items-center gap-3 p-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Date range">
          {RANGES.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setRange(k)}
              aria-pressed={range === k}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${range === k ? "bg-fg text-bg" : "text-soft hover:bg-elev hover:text-fg"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {range === "custom" && (
          <div className="flex items-center gap-2 text-xs">
            <CalendarRange className="h-4 w-4 text-muted" />
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border bg-card px-2 py-1.5" aria-label="From date" />
            <span className="text-muted">to</span>
            <input type="date" value={to} min={from} max={todayLocal()} onChange={(e) => setTo(e.target.value)} className="rounded-lg border bg-card px-2 py-1.5" aria-label="To date" />
          </div>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} className="rounded-lg border bg-card px-2.5 py-1.5 text-xs" aria-label="Page type">
            <option value="">All pages</option>
            <option value="page">Site pages</option>
            <option value="project">Project details</option>
            <option value="blog">Blog posts</option>
          </select>
          <select value={country} onChange={(e) => setCountry(e.target.value)} className="rounded-lg border bg-card px-2.5 py-1.5 text-xs" aria-label="Country">
            <option value="">All countries</option>
            {data?.options.countries.map((c) => (
              <option key={c} value={c}>
                {flag(c)} {countryName(c)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="panel mb-6 border-red-500/40 p-4 text-sm text-red-500">{error}</div>}

      {!data ? (
        <Loader2 className="mx-auto mt-16 h-6 w-6 animate-spin text-muted" />
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {/* ── Headline numbers ── */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat icon={Users} label="Visitors" value={data.totals.uniques} prev={data.previous.uniques} />
            <Stat icon={Eye} label="Page views" value={data.totals.views} prev={data.previous.views} />
            <Stat icon={Globe2} label="Countries" value={data.countryCount} />
            <Stat icon={FolderKanban} label="Project views" value={projectViews} />
            <Stat icon={BookOpen} label="Blog views" value={blogViews} />
          </div>

          {/* ── When ── */}
          <section className="panel p-5">
            <h2 className="font-semibold">Visitors over time</h2>
            <p className="text-xs text-muted">
              {data.range.bucket === "hour" ? "Per hour" : data.range.bucket === "day" ? "Per day" : "Per week"} · {fmtRange(data.range.from, data.range.to)}
            </p>
            <TimeChart series={data.series} bucket={data.range.bucket} />
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* ── Where from ── */}
            <section className="panel p-5">
              <h2 className="flex items-center gap-2 font-semibold">
                <Globe2 className="h-4 w-4 text-muted" /> Where visitors come from
              </h2>
              <p className="text-xs text-muted">Top countries · {data.countryCount} in total</p>
              <BarList
                rows={data.countries.map((r) => ({ key: r.key, label: `${flag(r.key)}  ${countryName(r.key)}`, views: r.views, uniques: r.uniques }))}
                empty="No visits in this range yet."
                onPick={(k) => setCountry(k === country ? "" : k)}
              />
            </section>

            {/* ── Sources ── */}
            <section className="panel p-5">
              <h2 className="font-semibold">How they found the site</h2>
              <p className="text-xs text-muted">Referring sites and campaigns · direct visits not listed</p>
              <BarList rows={data.referrers.map((r) => ({ key: r.key, label: r.key, views: r.views, uniques: r.uniques }))} empty="No referrers in this range." />
              {data.devices.length > 0 && (
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-[rgb(var(--line)/0.08)] pt-3 text-xs text-soft">
                  {data.devices.map((d) => (
                    <span key={d.key}>
                      <span className="capitalize">{d.key}</span> <strong className="text-fg">{nf.format(d.uniques)}</strong> visitors
                    </span>
                  ))}
                </p>
              )}
            </section>
          </div>

          {/* ── Project details views ── */}
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <FolderKanban className="h-4 w-4 text-muted" /> Project details views
            </h2>
            <p className="text-xs text-muted">How many times each project page was opened</p>
            <ContentTable rows={data.projects} all={data.options.projects} base="/projects" />
          </section>

          {/* ── Blog views ── */}
          <section className="panel p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <BookOpen className="h-4 w-4 text-muted" /> Blog views
            </h2>
            <p className="text-xs text-muted">How many times each blog post was read</p>
            <ContentTable rows={data.blogs} all={data.options.blogs} base="/blog" />
          </section>

          {canDelete && <DeletePanel onDeleted={load} />}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── Pieces ─────────────────────────── */

function fmtRange(from: number, to: number) {
  const f = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
  return `${f.format(new Date(from))} – ${f.format(new Date(to - 1))}`;
}

function Stat({ icon: Icon, label, value, prev }: { icon: typeof Eye; label: string; value: number; prev?: number }) {
  const change = prev === undefined ? null : prev === 0 ? (value > 0 ? null : 0) : Math.round(((value - prev) / prev) * 100);
  return (
    <div className="panel p-4">
      <p className="flex items-center gap-2 text-xs text-muted">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      <p className="mt-2 text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">{nf.format(value)}</p>
      {change !== null && (
        <p className={`mt-1 inline-flex items-center gap-0.5 text-xs ${change >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
          {change >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {Math.abs(change)}% <span className="text-muted">vs previous period</span>
        </p>
      )}
    </div>
  );
}

function BarList({
  rows,
  empty,
  onPick,
}: {
  rows: { key: string; label: string; views: number; uniques: number }[];
  empty: string;
  onPick?: (key: string) => void;
}) {
  if (!rows.length) return <p className="mt-6 text-sm text-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.uniques), 1);
  return (
    <ul className="mt-4 space-y-1.5">
      <li className="flex justify-end gap-6 px-2 text-[10px] uppercase tracking-wider text-muted">
        <span className="w-14 text-right">Visitors</span>
        <span className="w-14 text-right">Views</span>
      </li>
      {rows.map((r) => (
        <li key={r.key}>
          <button
            type="button"
            onClick={onPick ? () => onPick(r.key) : undefined}
            disabled={!onPick}
            title={onPick ? "Filter by this country" : undefined}
            className="relative flex w-full items-center gap-6 overflow-hidden rounded-lg px-2 py-1.5 text-left text-sm enabled:hover:bg-elev"
          >
            <span aria-hidden className="absolute inset-y-0.5 left-0 rounded-md bg-[var(--series-1)] opacity-15" style={{ width: `${(r.uniques / max) * 100}%` }} />
            <span className="relative min-w-0 flex-1 truncate">{r.label}</span>
            <span className="relative w-14 text-right font-semibold tabular-nums">{nf.format(r.uniques)}</span>
            <span className="relative w-14 text-right tabular-nums text-soft">{nf.format(r.views)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function ContentTable({
  rows,
  all,
  base,
}: {
  rows: { key: string; title: string; views: number; uniques: number }[];
  all: { slug: string; title: string }[];
  base: string;
}) {
  // Every item is listed, so ones nobody opened show up with 0.
  const seen = new Set(rows.map((r) => r.key));
  const list = [...rows, ...all.filter((a) => !seen.has(a.slug)).map((a) => ({ key: a.slug, title: a.title, views: 0, uniques: 0 }))];
  if (!list.length) return <p className="mt-6 text-sm text-muted">Nothing published yet.</p>;
  const max = Math.max(...list.map((r) => r.views), 1);
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-wider text-muted">
            <th className="w-8 pb-2 font-medium">#</th>
            <th className="pb-2 font-medium">Title</th>
            <th className="w-24 pb-2 text-right font-medium">Views</th>
            <th className="w-24 pb-2 text-right font-medium">Visitors</th>
          </tr>
        </thead>
        <tbody>
          {list.map((r, i) => (
            <tr key={r.key} className="border-t border-[rgb(var(--line)/0.06)]">
              <td className="py-2.5 font-mono text-xs text-muted">{i + 1}</td>
              <td className="py-2.5 pr-4">
                <Link href={`${base}/${r.key}`} target="_blank" className="font-medium hover:text-accent-ink">
                  {r.title}
                </Link>
                <span className="mt-1.5 block h-1 rounded-full bg-[var(--series-1)]" style={{ width: `${(r.views / max) * 100}%`, minWidth: r.views ? 4 : 0 }} />
              </td>
              <td className="py-2.5 text-right font-semibold tabular-nums">{nf.format(r.views)}</td>
              <td className="py-2.5 text-right tabular-nums text-soft">{nf.format(r.uniques)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── Line chart: visitors + views over time, with crosshair tooltip ── */

type Point = { t: number; views: number; uniques: number };

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

function TimeChart({ series, bucket }: { series: Point[]; bucket: "hour" | "day" | "week" }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(800);
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 240;
  const pad = { l: 40, r: 12, t: 12, b: 28 };
  const iw = w - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const n = series.length;
  const max = niceMax(Math.max(...series.map((p) => p.views), 0));
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const path = (k: "views" | "uniques") => series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");

  const label = useMemo(() => {
    const opts: Intl.DateTimeFormatOptions =
      bucket === "hour" ? { timeZone: TZ, hour: "numeric" } : { timeZone: TZ, day: "numeric", month: "short" };
    const f = new Intl.DateTimeFormat("en-GB", opts);
    return (t: number) => f.format(new Date(t));
  }, [bucket]);
  const longLabel = useMemo(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(bucket === "hour" ? { hour: "numeric", minute: "2-digit" } : {}),
    });
    return (t: number) => (bucket === "week" ? `Week of ${f.format(new Date(t))}` : f.format(new Date(t)));
  }, [bucket]);

  const ticks = Math.min(n, Math.max(2, Math.floor(iw / 90)));
  const tickIdx = n <= 1 ? [0] : Array.from({ length: ticks }, (_, k) => Math.round((k / (ticks - 1)) * (n - 1)));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    const i = n <= 1 ? 0 : Math.round(((px - pad.l) / iw) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const hp = hover !== null ? series[hover] : null;

  return (
    <div className="viz-root mt-4">
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-soft">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-[var(--series-1)]" /> Visitors
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full bg-[var(--series-2)]" /> Page views
        </span>
        <button onClick={() => setTable((t) => !t)} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-elev" aria-pressed={table}>
          <Table2 className="h-3.5 w-3.5" /> {table ? "Show chart" : "Show table"}
        </button>
      </div>

      {table ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-card text-left text-[10px] uppercase tracking-wider text-muted">
              <tr>
                <th className="pb-2 font-medium">When</th>
                <th className="pb-2 text-right font-medium">Visitors</th>
                <th className="pb-2 text-right font-medium">Page views</th>
              </tr>
            </thead>
            <tbody>
              {[...series].reverse().map((p) => (
                <tr key={p.t} className="border-t border-[rgb(var(--line)/0.06)]">
                  <td className="py-1.5">{longLabel(p.t)}</td>
                  <td className="py-1.5 text-right tabular-nums">{nf.format(p.uniques)}</td>
                  <td className="py-1.5 text-right tabular-nums">{nf.format(p.views)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div ref={box} className="relative">
          <svg width={w} height={H} className="block touch-none select-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label="Visitors and page views over time">
            {/* grid + y labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((f) => (
              <g key={f}>
                <line x1={pad.l} x2={w - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="rgb(var(--line) / 0.08)" />
                <text x={pad.l - 8} y={y(max * f)} dy="0.32em" textAnchor="end" className="fill-[rgb(var(--muted))] text-[10px] tabular-nums">
                  {nf.format(Math.round(max * f))}
                </text>
              </g>
            ))}
            {/* x labels */}
            {tickIdx.map((i) => (
              <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-[rgb(var(--muted))] text-[10px]">
                {label(series[i].t)}
              </text>
            ))}
            {/* area under visitors */}
            {n > 1 && <path d={`${path("uniques")}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="var(--series-1)" opacity={0.1} />}
            <path d={path("views")} fill="none" stroke="var(--series-2)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <path d={path("uniques")} fill="none" stroke="var(--series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {n === 1 && (
              <>
                <circle cx={x(0)} cy={y(series[0].views)} r={4} fill="var(--series-2)" />
                <circle cx={x(0)} cy={y(series[0].uniques)} r={4} fill="var(--series-1)" />
              </>
            )}
            {/* crosshair */}
            {hp && hover !== null && (
              <g>
                <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} stroke="rgb(var(--line) / 0.3)" />
                <circle cx={x(hover)} cy={y(hp.views)} r={4.5} fill="var(--series-2)" stroke="rgb(var(--card))" strokeWidth={2} />
                <circle cx={x(hover)} cy={y(hp.uniques)} r={4.5} fill="var(--series-1)" stroke="rgb(var(--card))" strokeWidth={2} />
              </g>
            )}
          </svg>
          {hp && hover !== null && (
            <div
              className="pointer-events-none absolute top-2 z-10 min-w-40 rounded-lg border bg-card px-3 py-2 text-xs shadow-lg"
              style={{ left: Math.min(Math.max(x(hover) + 12, 0), w - 170) }}
            >
              <p className="mb-1 font-medium">{longLabel(hp.t)}</p>
              <p className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-soft">
                  <span className="h-2 w-2 rounded-full bg-[var(--series-1)]" /> Visitors
                </span>
                <strong className="tabular-nums">{nf.format(hp.uniques)}</strong>
              </p>
              <p className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-1.5 text-soft">
                  <span className="h-2 w-2 rounded-full bg-[var(--series-2)]" /> Page views
                </span>
                <strong className="tabular-nums">{nf.format(hp.views)}</strong>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Delete by date range (super admin) ── */

function DeletePanel({ onDeleted }: { onDeleted: () => void }) {
  const [from, setFrom] = useState(daysAgoLocal(29));
  const [to, setTo] = useState(todayLocal());
  const [count, setCount] = useState<number | null>(null);
  const [checking, setChecking] = useState(false);

  const fmt = (s: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${s}T00:00:00Z`));

  const ask = async () => {
    setChecking(true);
    try {
      const r = await api<AnalyticsReport>(`/api/analytics?${new URLSearchParams({ range: "custom", from, to })}`);
      setCount(r.totals.views);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setChecking(false);
    }
  };

  const run = async () => {
    try {
      const r = await api<{ deleted: number }>("/api/analytics", { method: "DELETE", body: { range: "custom", from, to } });
      toast.success(`Deleted ${nf.format(r.deleted)} page ${r.deleted === 1 ? "view" : "views"}`);
      onDeleted();
    } catch (e) {
      toast.error((e as Error).message);
    }
    setCount(null);
  };

  return (
    <section className="panel border-red-500/25 p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <Trash2 className="h-4 w-4 text-red-500" /> Delete visitor data
      </h2>
      <p className="text-xs text-muted">Removes every recorded visit between these dates (Bangladesh time, both days included). This can&apos;t be undone.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border bg-card px-2.5 py-1.5" aria-label="Delete from date" />
        <span className="text-muted">to</span>
        <input type="date" value={to} min={from} max={todayLocal()} onChange={(e) => setTo(e.target.value)} className="rounded-lg border bg-card px-2.5 py-1.5" aria-label="Delete to date" />
        <button onClick={ask} disabled={checking || !from || !to || from > to} className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-3 py-1.5 font-medium text-red-500 hover:bg-red-500/10 disabled:opacity-50">
          {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete data
        </button>
      </div>
      {count !== null && (
        <Confirm
          title={count ? `Delete ${nf.format(count)} page ${count === 1 ? "view" : "views"}?` : "Nothing to delete"}
          body={
            count
              ? `All visits from ${fmt(from)} to ${fmt(to)} will be removed permanently. This can't be undone.`
              : `There are no recorded visits from ${fmt(from)} to ${fmt(to)}.`
          }
          confirmLabel={count ? "Delete permanently" : "OK"}
          onConfirm={count ? run : () => setCount(null)}
          onClose={() => setCount(null)}
        />
      )}
    </section>
  );
}
