import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import type { BlogPost } from "@/content/schema";
import SmartImage from "@/components/ui/SmartImage";
import { fmtDate } from "../BlogCard";

/** Accents for posts without one, so cover-less cards still differ. */
const PALETTE = ["#22b8de", "#a78bfa", "#f59e0b", "#22c55e", "#f472b6", "#3b82f6"];

/**
 * Image-led article card matching the project cards. Posts without a cover
 * get a typographic cover: accent mesh, grid, the post's topic and title.
 * `data-pimg` is the layer the showcase parallaxes.
 */
export default function BlogShowcaseCard({ post: p, index, priority = false }: { post: BlogPost; index: number; priority?: boolean }) {
  const accent = p.accent || PALETTE[index % PALETTE.length];
  const href = `/blog/${p.slug}`;
  const topic = p.tags?.[0] ?? p.subject;

  return (
    <article className="group/card relative" style={{ "--card-accent": accent } as React.CSSProperties}>
      <Link
        href={href}
        aria-label={p.title}
        className="block rounded-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-bg"
      >
        <div className="relative aspect-[4/3.3] overflow-hidden rounded-[28px] border border-[rgb(var(--line)/0.1)] bg-elev transition-[border-color] duration-500 group-hover/card:border-[color:var(--card-accent)]">
          <div data-pimg className="absolute inset-y-0 -inset-x-[7%]">
            {p.cover ? (
              <SmartImage
                src={p.cover}
                alt=""
                fill
                priority={priority}
                sizes="(min-width: 1024px) 440px, 82vw"
                className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-[1.06]"
              />
            ) : (
              <div
                className="absolute inset-0 transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-[1.06]"
                style={{
                  background: `radial-gradient(90% 80% at 85% 10%, ${accent}66, transparent 60%), radial-gradient(70% 70% at 10% 95%, ${accent}38, transparent 65%), rgb(var(--elev))`,
                }}
              >
                <div className="grid-bg absolute inset-0 opacity-50" />
                <span aria-hidden className="absolute -right-2 top-6 font-mono text-[7rem] font-bold leading-none opacity-[0.07]">
                  {"{ }"}
                </span>
                {/* Topic as the cover's headline (the title already sits under the card). */}
                <p
                  className="absolute inset-x-[12%] bottom-[4.5rem] line-clamp-2 bg-clip-text text-[clamp(1.6rem,2.6vw,2.25rem)] font-bold leading-[1.02] tracking-[-0.03em] text-transparent"
                  style={{ backgroundImage: `linear-gradient(120deg, rgb(var(--fg)), ${accent})` }}
                >
                  {topic}
                </p>
              </div>
            )}
          </div>

          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.55),transparent_38%),linear-gradient(to_bottom,rgb(0_0_0/0.35),transparent_30%)]" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 group-hover/card:opacity-100"
            style={{ background: `radial-gradient(80% 60% at 50% 100%, ${accent}, transparent 70%)` }}
          />

          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-5">
            {p.cover && topic ? (
              <span className="max-w-[65%] truncate rounded-full border border-white/15 bg-black/35 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white backdrop-blur-md">
                {topic}
              </span>
            ) : (
              <span />
            )}
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
              <Clock className="h-3 w-3" /> {p.readMinutes ?? 5} min
            </span>
          </div>

          <span className="absolute bottom-4 left-5 font-mono text-xs tracking-[0.2em] text-white/80 sm:bottom-5 sm:left-6">{String(index + 1).padStart(2, "0")}</span>
          <span
            aria-hidden
            className="absolute bottom-4 right-4 grid h-12 w-12 scale-0 place-items-center rounded-full bg-white text-black shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-100 sm:bottom-5 sm:right-5"
          >
            <ArrowUpRight className="h-5 w-5 transition-transform duration-500 group-hover/card:rotate-45" />
          </span>
        </div>
      </Link>

      <div className="mt-5 px-1">
        <h3 className="line-clamp-2 text-xl font-semibold leading-snug tracking-tight sm:text-[21px]">
          <Link href={href} tabIndex={-1} className="transition-colors hover:text-[color:var(--card-accent)]">
            {p.title}
          </Link>
        </h3>
        <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
          {[fmtDate(p.createdAt), ...(p.tags ?? []).slice(1, 3)].filter(Boolean).map((t, i) => (
            <span key={`${t}-${i}`} className="inline-flex items-center gap-2.5">
              {i > 0 && <span aria-hidden className="h-1 w-1 rounded-full" style={{ background: accent }} />}
              {t}
            </span>
          ))}
        </p>
      </div>
    </article>
  );
}
