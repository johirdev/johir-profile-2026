import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2, Images, Layers, Lightbulb, Sparkles, Target } from "lucide-react";
import type { Project } from "@/content/schema";
import ProjectGallery from "@/components/site/projects/ProjectGallery";
import ProjectsCoverflow from "@/components/site/projects/ProjectsCoverflow";
import { splitTitle } from "@/components/site/projects/ProjectCard";
import Reveal from "@/components/ui/Reveal";
import SmartImage from "@/components/ui/SmartImage";
import { TechIcon, iconLabel } from "@/lib/icons";
import { GithubIcon } from "@/lib/social";
import { pageMetadata } from "@/lib/seo";
import { findPublicBySlug, listPublic } from "@/server/repo";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await findPublicBySlug<Project>("projects", slug);
  if (!p) return { title: "Project not found" };
  return pageMetadata({ title: `${p.title} — case study`, description: p.summary, path: `/projects/${p.slug}`, image: p.cover || undefined });
}

/** Screenshot shown whole: a blurred copy fills any gap around it. */
function FullImage({ src, alt, sizes, priority }: { src: string; alt: string; sizes: string; priority?: boolean }) {
  return (
    <>
      <SmartImage src={src} alt="" aria-hidden fill sizes="10vw" className="scale-125 object-cover opacity-60 blur-2xl" />
      <SmartImage src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-contain" />
    </>
  );
}

function hostOf(p: Project) {
  try {
    return p.liveUrl ? new URL(p.liveUrl).host : `${p.slug}.app`;
  } catch {
    return p.slug;
  }
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const p = await findPublicBySlug<Project>("projects", slug);
  if (!p) notFound();
  const all = await listPublic<Project>("projects");
  const idx = all.findIndex((x) => x.slug === p.slug);
  // Other projects, starting from the one after this, so the slider opens on "next".
  const others = [...all.slice(idx + 1), ...all.slice(0, Math.max(0, idx))].filter((x) => x.slug !== p.slug).slice(0, 8);
  const accent = p.accent || "#22b8de";
  const [name, sub] = splitTitle(p.title);
  const shots = p.gallery?.length ? p.gallery : p.cover ? [{ image: p.cover }] : [];

  const facts = [
    ["Role", p.role],
    ["Client", p.client],
    ["Year", p.year],
    ["Duration", p.duration],
    ["Status", p.status],
    ["Category", p.category],
  ].filter(([, v]) => v) as [string, string][];

  // The story, in order: what was wrong → what I built → what it does.
  const story = [
    p.problem && { icon: Target, kicker: "The problem", title: "What needed solving", body: p.problem },
    p.solution && { icon: Lightbulb, kicker: "The solution", title: "What I built", body: p.solution },
  ].filter(Boolean) as { icon: typeof Target; kicker: string; title: string; body: string }[];

  return (
    <article className="relative pb-24 pt-24 sm:pt-28" style={{ "--card-accent": accent } as React.CSSProperties}>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[900px] opacity-50"
        style={{ background: `radial-gradient(55% 45% at 50% 10%, ${accent}55, transparent 70%)` }}
      />

      <div className="shell">
        <Link href="/#work" className="mb-6 inline-flex items-center gap-2 rounded-full border border-[rgb(var(--line)/0.1)] bg-[rgb(var(--card)/0.6)] px-4 py-2 text-sm text-soft backdrop-blur-md transition-colors hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> All projects
        </Link>

        {/* ── 1. The product, first ── */}
        <Reveal y={40}>
          <div className="pd-hero relative rounded-[28px] p-2 sm:p-3">
            <div className="relative overflow-hidden rounded-[20px] border border-white/10 bg-elev">
              <div className="relative z-10 flex items-center gap-1.5 border-b border-white/10 bg-[rgb(var(--card)/0.85)] px-4 py-2.5 backdrop-blur">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                <span className="mx-auto truncate rounded-md bg-elev px-4 py-1 font-mono text-[11px] text-muted">{hostOf(p)}</span>
              </div>
              <div className="relative aspect-[2/1]">
                {p.cover ? (
                  <FullImage src={p.cover} alt={`${p.title} screenshot`} sizes="(max-width: 1280px) 100vw, 1280px" priority />
                ) : (
                  <div className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at 0% 0%, ${accent}55, transparent 55%), radial-gradient(90% 90% at 100% 100%, ${accent}33, transparent 60%)` }}>
                    <div className="grid-bg absolute inset-0 opacity-70" />
                  </div>
                )}
                <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.12),transparent_30%)]" />
              </div>
            </div>
          </div>
        </Reveal>

        {/* ── 2. What it is ── */}
        <header className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[1.35fr_1fr] lg:items-start">
          <Reveal>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: accent, borderColor: `${accent}55`, background: `${accent}14` }}>
                Case study · {p.category}
              </span>
              {p.status && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--line)/0.1)] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider">
                  <span className={`h-1.5 w-1.5 rounded-full ${p.status === "Live" ? "animate-pulse-dot bg-emerald-400" : "bg-amber-400"}`} />
                  {p.status}
                </span>
              )}
            </div>
            <h1 className="mt-5 text-balance text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
              {name}
              {sub && <span className="mt-2 block text-[0.55em] font-light italic leading-tight text-soft">{sub}</span>}
            </h1>
            <p className="mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-soft">{p.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {p.liveUrl && (
                <a href={p.liveUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
                  Visit live site <ArrowUpRight className="h-4 w-4" />
                </a>
              )}
              {p.repoUrl && (
                <a href={p.repoUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost">
                  <GithubIcon className="h-4 w-4" /> Source code
                </a>
              )}
            </div>
          </Reveal>

          {facts.length > 0 && (
            <Reveal delay={0.1}>
              <dl className="glass-card grid grid-cols-2 [&>div:nth-child(odd)]:border-r [&>div]:border-b [&>div]:border-[rgb(var(--line)/0.07)]">
                {facts.map(([k, v]) => (
                  <div key={k} className="p-5">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">{k}</dt>
                    <dd className="mt-1.5 text-base font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          )}
        </header>

        {/* ── 3. Results ── */}
        {!!p.metrics?.length && (
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {p.metrics.map((m, i) => (
              <Reveal key={m.label} delay={i * 0.06}>
                <div className="glass-card h-full p-6">
                  <span className="glass-shine" />
                  <p className="text-3xl font-bold tracking-tight sm:text-4xl" style={{ color: accent }}>{m.value}</p>
                  <p className="mt-1 text-sm text-muted">{m.label}</p>
                </div>
              </Reveal>
            ))}
          </div>
        )}

        {/* ── 4. Gallery (sticky, left) + the story (scrolls, right) ── */}
        <div className="mt-20 grid gap-12 sm:mt-24 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Reveal>
              <p className="mb-4 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                <Images className="h-4 w-4" /> Screens
              </p>
              <ProjectGallery shots={shots} title={p.title} />
            </Reveal>
          </div>

          <div className="space-y-16">
            {story.map((s) => (
              <Reveal key={s.kicker}>
                <section className="glass-card p-7 sm:p-9">
                  <span className="glass-shine" />
                  <div className="flex items-center gap-4">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-[0_10px_24px_-8px_var(--card-accent)]" style={{ background: accent }}>
                      <s.icon className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: accent }}>{s.kicker}</p>
                      <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{s.title}</h2>
                    </div>
                  </div>
                  <p className="mt-6 whitespace-pre-line text-pretty text-lg leading-relaxed text-soft sm:text-xl sm:leading-relaxed">{s.body}</p>
                </section>
              </Reveal>
            ))}

            {!!p.features?.length && (
              <Reveal>
                <section>
                  <SectionTitle kicker="The result" title="Key features" accent={accent} icon={<Sparkles className="h-4 w-4" />} />
                  <ul className="mt-8 grid gap-4 sm:grid-cols-2">
                    {p.features.map((f) => (
                      <li key={f} className="glass-card flex items-start gap-4 p-5">
                        <span className="glass-shine" />
                        <CheckCircle2 className="mt-1 h-5 w-5 shrink-0" style={{ color: accent }} />
                        <span className="text-base leading-relaxed sm:text-lg">{f}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </Reveal>
            )}

            {!!p.stack?.length && (
              <Reveal>
                <section>
                  <SectionTitle kicker="Built with" title="Tech stack" accent={accent} icon={<Layers className="h-4 w-4" />} />
                  <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {p.stack.map((k) => (
                      <li key={k} className="glass-card flex items-center gap-3 p-4">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-[rgb(var(--line)/0.1)] bg-elev">
                          <TechIcon name={k} className="h-6 w-6" />
                        </span>
                        <span className="text-base font-medium">{iconLabel(k)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </Reveal>
            )}
          </div>
        </div>
      </div>

      {/* ── 5. Other projects, in the same 3D slider as the home page ── */}
      {others.length > 0 && (
        <div className="mt-24">
          <ProjectsCoverflow
            id="more-work"
            controls={false}
            words={[{ text: "More" }, { text: "projects", cls: "font-light italic text-gradient" }]}
            meta=""
            viewAll={{ href: "/projects", label: "View all projects" }}
            projects={others}
          />
        </div>
      )}
    </article>
  );
}

function SectionTitle({ kicker, title, accent, icon }: { kicker: string; title: string; accent: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-6 border-b border-[rgb(var(--line)/0.08)] pb-5">
      <div>
        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em]" style={{ color: accent }}>
          {icon}
          {kicker}
        </p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      </div>
    </div>
  );
}
