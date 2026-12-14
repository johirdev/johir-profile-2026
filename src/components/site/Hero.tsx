"use client";

import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowDown, ArrowUpRight, Download, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { HeroRole, HeroSettings, SiteSettings } from "@/content/schema";
import { TechIcon, iconLabel } from "@/lib/icons";
import SmartImage from "@/components/ui/SmartImage";
import { MOTION_MQ, gsap, useGSAP } from "@/lib/gsap";

const EASE = [0.22, 1, 0.36, 1] as const;
const FALLBACK_ROLE: HeroRole = {
  title: "Software Engineer",
  accent: "#22b8de",
  icons: [],
  image: "/images/johirul-islam-rasel-software-engineer.png",
};

export default function Hero({
  hero,
  site,
  resumeUrl,
}: {
  hero: HeroSettings;
  site: SiteSettings;
  resumeUrl?: string;
}) {
  const roles = hero.roles?.length ? hero.roles : [FALLBACK_ROLE];
  const [index, setIndex] = useState(0);
  const seconds = Math.min(30, Math.max(3, hero.rotateSeconds || 6));
  const role = roles[index % roles.length];
  const accent = role.accent || "#22b8de";

  const next = useCallback(
    () => setIndex((i) => (i + 1) % roles.length),
    [roles.length],
  );

  // Share the current role colour with the site-wide cursor glow (faded via @property).
  useEffect(() => {
    document.documentElement.style.setProperty("--cursor-accent", accent);
  }, [accent]);
  useEffect(() => () => void document.documentElement.style.removeProperty("--cursor-accent"), []);

  const root = useRef<HTMLElement>(null);
  useHeroIntro(root);

  // Rotates continuously — hovering the banner no longer pauses it.
  useEffect(() => {
    if (roles.length < 2) return;
    const t = setTimeout(next, seconds * 1000);
    return () => clearTimeout(t);
  }, [index, seconds, next, roles.length]);

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={root}
        id="home"
        data-intro="pending"
        aria-label="Introduction"
        className="noise relative isolate overflow-hidden pb-8 pt-24 sm:pt-40 lg:pb-10"
      >
        {/* Backdrop: grid, role-tinted aurora, horizon line */}
        <div className="grid-bg pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <div data-hs="glow" aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -top-40 right-[-10%] -z-10 h-[620px] w-[620px] rounded-full opacity-30 blur-[120px] dark:opacity-40"
          animate={{ backgroundColor: accent }}
          transition={{ duration: 1.2, ease: EASE }}
        />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -left-40 top-1/3 -z-10 h-[420px] w-[420px] rounded-full blur-[120px]"
          style={{ opacity: 0.2 }}
          animate={{ backgroundColor: accent }}
          transition={{ duration: 1.2, ease: EASE }}
        />
        </div>
        {/* Soft fade into the next section instead of a hard edge */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-32 bg-gradient-to-b from-transparent to-bg"
        />

        <div className="shell grid items-center gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
          {/* ── Visual (first on mobile) ── */}
          <div data-hstage className="order-first lg:order-last">
            <Stage role={role} index={index} accent={accent} />
          </div>

          {/* ── Copy ── */}
          <div data-hcopy className="relative">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              {site.available && (
                <span data-hi="chip" className="chip !py-1.5">
                  <span className="h-2 w-2 animate-pulse-dot rounded-full bg-emerald-500" />
                  {"Open to full time opportunities"}
                </span>
              )}
              <span data-hi="chip" className="chip !py-1.5">
                <Sparkles className="h-3.5 w-3.5 text-accent" /> AI-native
                workflow
              </span>
            </div>

            <p data-hi="greeting" className="mb-2 text-base font-medium text-soft sm:text-lg">
              {hero.greeting}
            </p>

            <h1 data-hi="title" className="text-[clamp(1.7rem,3.5vw,3.05rem)] font-bold leading-[1.02] tracking-[-0.03em]">
              <span className="mb-2 block text-[0.6em] font-semibold leading-tight tracking-tight text-fg/90">
                {(hero.headline ?? "").split(" ").map((w, i, all) => (
                  <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
                    <span data-hw className="inline-block will-change-transform">
                      {w}
                      {i < all.length - 1 && <>&nbsp;</>}
                    </span>
                  </span>
                ))}
              </span>
              <span
                data-hi="role"
                className="relative block min-h-[1.15em] whitespace-nowrap"
                aria-live="polite"
              >
                <AnimatePresence mode="wait">
                  <RoleWord
                    key={role.title + index}
                    text={role.title}
                    accent={accent}
                  />
                </AnimatePresence>
              </span>
            </h1>

            <div data-hi="desc" className="mt-5 min-h-[7.5rem] max-w-lg sm:min-h-[6.25rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.45, ease: EASE }}
                >
                  {role.tagline && (
                    <p
                      className="role-tint mb-2 font-mono text-xs uppercase tracking-[0.2em]"
                      style={{ color: accent }}
                    >
                      {"// "}
                      {role.tagline}
                    </p>
                  )}
                  <p className="text-pretty text-[15px] leading-relaxed text-soft sm:text-base">
                    {role.description || hero.bio}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                data-hi="btn"
                href={hero.primaryHref || "#contact"}
                className="btn-primary"
              >
                {hero.primaryLabel || "Start a project"}{" "}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              {resumeUrl && (
                <a
                  data-hi="btn"
                  href={resumeUrl}
                  target="_blank"
                  rel="noopener"
                  className="btn-ghost"
                >
                  <Download className="h-4 w-4" /> Download CV
                </a>
              )}
              <Link
                data-hi="btn"
                href="#work"
                className="btn hidden px-3 text-soft hover:text-fg sm:inline-flex"
              >
                View work <ArrowDown className="h-4 w-4" />
              </Link>
            </div>

            {!!hero.stats?.length && (
              <dl data-hi="stats" className="mt-7 grid max-w-md grid-cols-3 divide-x rounded-2xl border bg-card/60 backdrop-blur">
                {hero.stats.map((s) => (
                  <div key={s.label} data-hstat className="px-3 py-3 text-center sm:px-4">
                    <dt className="sr-only">{s.label}</dt>
                    <dd className="text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
                      <StatValue value={s.value} />
                    </dd>
                    <dd className="mt-1 text-[11px] text-muted sm:text-xs">
                      {s.label}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
        <style>{`@keyframes heroProgress{from{width:0}to{width:100%}}`}</style>
      </section>
    </MotionConfig>
  );
}

/** Role title revealed letter by letter with a blur-in. */
function RoleWord({ text, accent }: { text: string; accent: string }) {
  const words = text.split(" ");
  return (
    <motion.span className="role-word block" initial="hidden" animate="show" exit="exit" style={{ color: accent }}>
      {words.map((w, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {w.split("").map((ch, ci) => (
            <motion.span
              key={ci}
              className="inline-block"
              variants={{
                hidden: { opacity: 0, y: "0.4em", filter: "blur(8px)" },
                show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { delay: (wi * 6 + ci) * 0.025, duration: 0.45, ease: EASE } },
                exit: { opacity: 0, y: "-0.3em", filter: "blur(6px)", transition: { duration: 0.2 } },
              }}
            >
              {ch}
            </motion.span>
          ))}
          {wi < words.length - 1 && <span>&nbsp;</span>}
        </span>
      ))}
    </motion.span>
  );
}

/* ───────────────────────── Right-side stage ───────────────────────── */

function Stage({ role, index, accent }: { role: HeroRole; index: number; accent: string }) {
  const icons = useMemo(() => (role.icons ?? []).slice(0, 8), [role.icons]);
  const image = role.image || "/images/johirul-islam-rasel-software-engineer.png";

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[min(92vw,580px)] lg:mr-0">
      {/* Rings */}
      <div data-hs="rings" className="absolute inset-0">
        <div className="absolute inset-[3%] animate-spin-slow rounded-full border border-dashed border-[rgb(var(--line)/0.14)]" />
        <div className="absolute inset-[16%] animate-spin-rev rounded-full border border-[rgb(var(--line)/0.1)]" />
      </div>
      <div data-hs="aura" className="absolute inset-0">
      <motion.div
        aria-hidden
        className="absolute inset-[22%] rounded-full blur-3xl"
        animate={{ backgroundColor: accent, opacity: 0.35 }}
        transition={{ duration: 1, ease: EASE }}
      />

      {/* Platform disc behind the portrait */}
      <motion.div
        className="absolute inset-x-[14%] bottom-[4%] top-[18%] overflow-hidden rounded-full"
        animate={{
          background: `radial-gradient(circle at 50% 30%, ${accent}55, ${accent}12 55%, transparent 72%)`,
        }}
        transition={{ duration: 1, ease: EASE }}
      >
        <div className="grid-bg absolute inset-0 opacity-60" />
      </motion.div>
      </div>

      {/* Portrait — swaps with a lift + clip reveal when the role's image changes */}
      <div data-hs="portrait" className="absolute inset-x-[3%] bottom-0 top-[-6%] [mask-image:linear-gradient(to_bottom,black_78%,transparent)]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={
              image +
              (image === "/images/johirul-islam-rasel-software-engineer.png"
                ? ""
                : index)
            }
            className="absolute inset-0"
            initial={{
              opacity: 0,
              y: 40,
              scale: 0.96,
              clipPath: "inset(100% 0 0 0)",
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              clipPath: "inset(0% 0 0 0)",
            }}
            exit={{ opacity: 0, y: -20, scale: 1.02 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <SmartImage
              src={image}
              alt="Johirul Islam Rasel — Software Engineer"
              fill
              priority
              sizes="(max-width: 1024px) 92vw, 580px"
              className="object-contain object-bottom drop-shadow-[0_30px_40px_rgb(0_0_0/0.35)]"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Technology icons placed on the orbit ring, each floating gently */}
      <div data-hs="icons" className="absolute inset-0">
        <AnimatePresence>
          {icons.map((key, i) => {
            const angle = (i / icons.length) * Math.PI * 2 - Math.PI / 2;
            const r = 46;
            return (
              <motion.div
                key={`${index}-${key}`}
                className="absolute"
                style={{
                  left: `${50 + r * Math.cos(angle)}%`,
                  top: `${50 + r * Math.sin(angle)}%`,
                }}
                initial={{ opacity: 0, scale: 0, rotate: -90 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{
                  opacity: 0,
                  scale: 0,
                  transition: { duration: 0.2, delay: i * 0.02 },
                }}
                transition={{
                  type: "spring",
                  stiffness: 260,
                  damping: 18,
                  delay: 0.15 + i * 0.07,
                }}
              >
                <div className="-translate-x-1/2 -translate-y-1/2">
                  <motion.div
                    animate={{ y: [0, -8, 0] }}
                    transition={{
                      duration: 3.2 + (i % 3) * 0.6,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.25,
                    }}
                    className="group grid h-10 w-10 place-items-center rounded-xl border bg-card/90 shadow-lg backdrop-blur-md sm:h-12 sm:w-12"
                    style={{ boxShadow: `0 10px 30px -12px ${accent}` }}
                    title={iconLabel(key)}
                  >
                    <TechIcon
                      name={key}
                      className="h-[18px] w-[18px] sm:h-6 sm:w-6"
                      title={iconLabel(key)}
                    />
                  </motion.div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Floating code card */}
      <div data-hs="code" className="pointer-events-none absolute inset-0">
      <AnimatePresence mode="wait">
        {role.code && (
          <motion.div
            key={`code-${index}`}
            initial={{ opacity: 0, x: -24, rotate: -4 }}
            animate={{ opacity: 1, x: 0, rotate: -2 }}
            exit={{ opacity: 0, x: -16, rotate: -4 }}
            transition={{ duration: 0.55, ease: EASE, delay: 0.2 }}
            className="absolute left-0 -bottom-[2%] w-[50%] max-w-[220px] sm:bottom-[7%] overflow-hidden rounded-xl border border-white/20 bg-zinc-950/30 text-zinc-50 shadow-[0_12px_40px_-18px_rgba(0,0,0,0.7)] ring-1 ring-inset ring-white/5 backdrop-blur-[3px] backdrop-saturate-150 [text-shadow:0_1px_2px_rgb(0_0_0/0.65)] sm:-left-4"
            style={{
              backgroundImage: `linear-gradient(135deg, ${accent}2e, transparent 60%)`,
            }}
          >
            <div className="flex items-center gap-1.5 border-b border-white/15 bg-white/[0.04] px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
              <span className="ml-2 truncate font-mono text-[10px] text-zinc-400">
                {role.codeTitle}
              </span>
            </div>
            <pre className="overflow-hidden px-2.5 py-2 font-mono text-[8px] leading-[1.55] sm:text-[9.5px]">
              {role.code
                .split("\n")
                .slice(0, 5)
                .map((line, i) => (
                  <motion.code
                    key={i}
                    className="block whitespace-pre"
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.35 + i * 0.09 }}
                  >
                    <span className="mr-3 select-none text-white/40">
                      {i + 1}
                    </span>
                    <Colorize line={line} accent={accent} />
                  </motion.code>
                ))}
              <span
                className="ml-6 inline-block h-3 w-1.5 animate-blink align-middle"
                style={{ background: accent }}
              />
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

/** Tiny keyword tint for the decorative code card. */
function Colorize({ line, accent }: { line: string; accent: string }) {
  const parts = line.split(/(\b(?:export|default|async|function|const|await|return|if|func|import|from|jobs|steps|runs-on|uses|run)\b|"[^"]*"|\/\/.*$)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^(export|default|async|function|const|await|return|if|func|import|from|jobs|steps|runs-on|uses|run)$/.test(p) ? (
          <span key={i} style={{ color: accent }}>{p}</span>
        ) : p.startsWith('"') ? (
          <span key={i} className="text-[#a5e075]">{p}</span>
        ) : p.startsWith("//") ? (
          <span key={i} className="italic text-zinc-500">{p}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/* ───────────────────────── GSAP intro ───────────────────────── */

/** Must match the hero-intro-fallback delay in globals.css. */
const INTRO_FALLBACK_MS = 4000;

/** End state for elements with CSS transitions; inline styles are dropped after. */
const SETTLED = { autoAlpha: 1, y: 0, scale: 1, clearProps: "transform,opacity,visibility" } as const;

const STAT_RE = /^(\D*)(\d+(?:\.\d+)?)(.*)$/;

/** Stat number; the intro counts the digits up from 0 (full value is SSR'd). */
function StatValue({ value }: { value: string }) {
  const m = STAT_RE.exec(value);
  if (!m) return <>{value}</>;
  return (
    <>
      {m[1]}
      <span data-count={m[2]} data-decimals={m[2].split(".")[1]?.length ?? 0}>
        {m[2]}
      </span>
      {m[3]}
    </>
  );
}

/**
 * Home-page entrance, choreographed on one GSAP timeline:
 * aura + rings bloom → portrait rises → copy cascades (chips, greeting,
 * masked headline words, role sweep, text, buttons) → icons orbit in →
 * code card slides → stats panel opens and the numbers count up.
 * Then: soft mouse parallax on the stage and a gentle scroll-away drift.
 * Reduced motion: everything is simply shown.
 */
function useHeroIntro(root: React.RefObject<HTMLElement | null>) {
  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const done = () => el.setAttribute("data-intro", "done");
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();

      mm.add({ motion: MOTION_MQ, desktop: "(min-width: 1024px) and (pointer: fine)" }, (ctx) => {
        const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean };
        // Reduced motion, or the page woke up after the CSS fallback (4s) already
        // revealed everything: keep it visible rather than hiding and replaying.
        const fallback = q("[data-hi]")[0]
          ?.getAnimations?.()
          .find((an) => (an as CSSAnimation).animationName === "hero-intro-fallback");
        const late = Number(fallback?.currentTime ?? 0) > INTRO_FALLBACK_MS - 300;
        if (!motion || late) {
          done();
          return;
        }

        const counts = q<HTMLElement>("[data-count]");
        counts.forEach((c) => (c.textContent = (0).toFixed(Number(c.dataset.decimals) || 0)));

        const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onStart: done });
        tl.from(q("[data-hs=glow]"), { autoAlpha: 0, scale: 0.6, duration: 2.2, ease: "power2.out" }, 0)
          .from(q("[data-hs=aura]"), { autoAlpha: 0, scale: 0.3, duration: 1.8 }, 0.05)
          .from(q("[data-hs=rings]"), { autoAlpha: 0, scale: 0.6, rotate: -90, duration: 2 }, 0.05)
          .from(q("[data-hs=portrait]"), { autoAlpha: 0, yPercent: 14, scale: 0.92, clipPath: "inset(100% 0% 0% 0%)", duration: 1.6 }, 0.25)
          // Explicit end values: these elements carry CSS transitions, which would
          // otherwise skew the values GSAP records if the intro is ever rebuilt.
          .fromTo(q("[data-hi=chip]"), { autoAlpha: 0, y: 22, scale: 0.9 }, { ...SETTLED, duration: 0.9, stagger: 0.08 }, 0.15)
          .from(q("[data-hi=greeting]"), { autoAlpha: 0, y: 22, filter: "blur(8px)", duration: 1 }, 0.25)
          .set(q("[data-hi=title]"), { autoAlpha: 1 }, 0.3)
          .from(q("[data-hw]"), { yPercent: 115, rotate: 6, duration: 1.1, stagger: 0.06 }, 0.3)
          .from(q("[data-hi=role]"), { autoAlpha: 0, x: -24, clipPath: "inset(-20% 100% -20% 0%)", duration: 1.3, ease: "power4.out" }, 0.55)
          .from(q("[data-hi=desc]"), { autoAlpha: 0, y: 24, filter: "blur(6px)", duration: 1 }, 0.75)
          .fromTo(q("[data-hi=btn]"), { autoAlpha: 0, y: 26, scale: 0.9 }, { ...SETTLED, duration: 0.9, stagger: 0.09, ease: "back.out(1.7)" }, 0.9)
          .from(q("[data-hs=icons]"), { autoAlpha: 0, scale: 0.55, rotate: -40, duration: 1.6 }, 0.7)
          .from(q("[data-hs=code]"), { autoAlpha: 0, x: -50, rotate: -6, duration: 1.1 }, 1)
          .from(q("[data-hi=stats]"), { autoAlpha: 0, clipPath: "inset(0% 50% 0% 50% round 16px)", duration: 1.1, ease: "power4.inOut" }, 1.05)
          .fromTo(q("[data-hstat]"), { autoAlpha: 0, y: 14 }, { ...SETTLED, duration: 0.7, stagger: 0.1 }, 1.4);

        counts.forEach((c, i) => {
          const target = Number(c.dataset.count) || 0;
          const dec = Number(c.dataset.decimals) || 0;
          const o = { v: 0 };
          tl.to(o, { v: target, duration: 1.8, ease: "power3.out", onUpdate: () => (c.textContent = o.v.toFixed(dec)) }, 1.45 + i * 0.12);
        });

        // Gentle drift as the hero scrolls away.
        const copy = q("[data-hcopy]")[0];
        const stage = q("[data-hstage]")[0];
        gsap.to(copy, { yPercent: -12, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        gsap.to(stage, { yPercent: 8, scale: 0.96, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });

        if (!desktop) return () => counts.forEach((c) => (c.textContent = c.dataset.count ?? ""));

        // Mouse parallax: layers drift at different depths.
        const layers = (["rings", "aura", "icons", "portrait"] as const).map((k, i) => ({
          el: q(`[data-hs=${k}]`)[0],
          depth: [10, 6, 22, 14][i],
        }));
        const movers = layers.filter((l) => l.el).map((l) => ({
          depth: l.depth,
          x: gsap.quickTo(l.el, "x", { duration: 1.2, ease: "power3" }),
          y: gsap.quickTo(l.el, "y", { duration: 1.2, ease: "power3" }),
        }));
        let ready = false;
        tl.call(() => void (ready = true), [], 1.9);
        const onMove = (e: PointerEvent) => {
          if (!ready) return;
          const r = el.getBoundingClientRect();
          if (e.clientY > r.bottom) return;
          const nx = (e.clientX / innerWidth - 0.5) * 2;
          const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
          movers.forEach((m) => (m.x(nx * m.depth), m.y(ny * m.depth)));
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => {
          window.removeEventListener("pointermove", onMove);
          counts.forEach((c) => (c.textContent = c.dataset.count ?? ""));
        };
      });

      return () => done();
    },
    { scope: root },
  );
}
