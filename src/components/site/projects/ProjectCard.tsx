import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Project } from "@/content/schema";
import SmartImage from "@/components/ui/SmartImage";
import { iconLabel } from "@/lib/icons";

/** "CoreOku – Collectibles Auction Marketplace" → ["CoreOku", "Collectibles Auction Marketplace"]. */
export function splitTitle(title: string): [string, string | undefined] {
  const m = /^(.+?)\s+[–—-]\s+(.+)$/.exec(title);
  return m ? [m[1], m[2]] : [title, undefined];
}

/**
 * Image-led project card. Hovering slowly scrolls the screenshot from top to
 * bottom (object-position), lifts an arrow button and tints the frame with
 * the project's accent. `data-pimg` is the layer the showcase parallaxes.
 */
export default function ProjectCard({
  project: p,
  index,
  priority = false,
  showSummary = false,
  sizes = "(min-width: 1024px) 440px, 82vw",
}: {
  project: Project;
  index: number;
  priority?: boolean;
  showSummary?: boolean;
  sizes?: string;
}) {
  const accent = p.accent || "#22b8de";
  const [name, sub] = splitTitle(p.title);
  const href = `/projects/${p.slug}`;

  return (
    <article className="group/card relative" style={{ "--card-accent": accent } as React.CSSProperties}>
      <Link
        href={href}
        aria-label={`${p.title} — case study`}
        className="block rounded-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-bg"
      >
        <div className="relative aspect-[4/3.3] overflow-hidden rounded-[28px] border border-[rgb(var(--line)/0.1)] bg-elev transition-[border-color] duration-500 group-hover/card:border-[color:var(--card-accent)]">
          <div data-pimg className="absolute inset-y-0 -inset-x-[7%]">
            {p.cover ? (
              <SmartImage
                src={p.cover}
                alt={`${p.title} screenshot`}
                fill
                priority={priority}
                sizes={sizes}
                className="object-cover object-top transition-[object-position,transform] duration-[4000ms] ease-in-out group-hover/card:scale-[1.04] group-hover/card:object-bottom"
              />
            ) : (
              <div
                className="absolute inset-0"
                style={{ background: `radial-gradient(120% 90% at 0% 0%, ${accent}55, transparent 60%), radial-gradient(90% 90% at 100% 100%, ${accent}33, transparent 60%)` }}
              >
                <div className="grid-bg absolute inset-0 opacity-60" />
                <p className="absolute inset-x-8 bottom-8 text-3xl font-bold leading-tight tracking-tight">{name}</p>
              </div>
            )}
          </div>

          {/* Shade + accent wash for legibility of the overlays */}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.55),transparent_38%),linear-gradient(to_bottom,rgb(0_0_0/0.35),transparent_30%)]" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 group-hover/card:opacity-100"
            style={{ background: `radial-gradient(80% 60% at 50% 100%, ${accent}, transparent 70%)` }}
          />

          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 sm:inset-x-5 sm:top-5">
            <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-white backdrop-blur-md">
              {p.category}
            </span>
            {p.status === "Live" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-400" /> Live
              </span>
            )}
          </div>

          <span className="absolute bottom-4 left-5 font-mono text-xs tracking-[0.2em] text-white/80 sm:bottom-5 sm:left-6">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span
            aria-hidden
            className="absolute bottom-4 right-4 grid h-12 w-12 scale-0 place-items-center rounded-full bg-white text-black shadow-lg transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/card:scale-100 group-focus-visible/card:scale-100 sm:bottom-5 sm:right-5"
          >
            <ArrowUpRight className="h-5 w-5 transition-transform duration-500 group-hover/card:rotate-45" />
          </span>
        </div>
      </Link>

      <div className="mt-5 px-1">
        <h3 className="text-xl font-semibold leading-snug tracking-tight sm:text-[22px]">
          <Link href={href} tabIndex={-1} className="transition-colors hover:text-[color:var(--card-accent)]">
            {name}
          </Link>
        </h3>
        {sub && <p className="mt-0.5 line-clamp-1 text-sm text-soft">{sub}</p>}
        {showSummary && p.summary && <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-soft">{p.summary}</p>}
        <p className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-muted">
          {[p.year, ...(p.stack ?? []).slice(0, 3).map(iconLabel)].filter(Boolean).map((t, i) => (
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
