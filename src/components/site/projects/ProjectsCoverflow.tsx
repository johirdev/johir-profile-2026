"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Project } from "@/content/schema";
import SmartImage from "@/components/ui/SmartImage";
import { MOTION_MQ, gsap, useGSAP } from "@/lib/gsap";
import { TechIcon, iconLabel } from "@/lib/icons";
import { splitTitle } from "./ProjectCard";
import type { ShowcaseWord } from "../showcase/HorizontalShowcase";

const AUTOPLAY_MS = 3800;
const VISIBLE = 1; // full cards on each side of the active one (3 on screen); the next ones peek in from the edges

/**
 * Home "Selected work": a 3D, slightly concave coverflow of tall glass
 * cards. GSAP tweens one continuous `pos` value and every card's transform is
 * derived from its distance to it, so autoplay, arrows, dots, keyboard and
 * drag all share the same motion. It loops endlessly.
 */
export default function ProjectsCoverflow({
  id = "work",
  controls = true,
  words,
  meta,
  viewAll,
  projects,
}: {
  id?: string;
  /** Arrow buttons + dots under the slider. */
  controls?: boolean;
  words: ShowcaseWord[];
  meta: string;
  viewAll: { href: string; label: string };
  projects: Project[];
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLDivElement[]>([]);
  const state = useRef({ pos: 0 });
  const tween = useRef<gsap.core.Tween | null>(null);
  const pausedUntil = useRef(0);
  const hovering = useRef(false);
  const [active, setActive] = useState(0);
  const n = projects.length;

  /** Lay every card out from the current continuous position. */
  const layout = useCallback(() => {
    const el = stage.current;
    if (!el || !n) return;
    const w = cards.current[0]?.offsetWidth ?? 320;
    const narrow = el.clientWidth < 640;
    const gap = w * (narrow ? 0.86 : 1.04);
    const pos = state.current.pos;

    cards.current.forEach((card, i) => {
      // Shortest signed distance on the loop.
      let d = gsap.utils.wrap(-n / 2, n / 2, i - pos);
      if (n % 2 === 0 && d === -n / 2) d = n / 2;
      const a = Math.abs(d);
      const s = Math.sign(d);
      // Concave curve: outer edges turn toward the viewer.
      const x = s * (a <= 1 ? a * gap : gap + (a - 1) * gap * 0.9);
      const rot = -s * Math.min(a, 2) * (narrow ? 10 : 14);
      const z = Math.min(a, 3) * (narrow ? 20 : 46) - (a < 1 ? a * 30 : 30);
      const y = Math.min(a, 1) * -10;
      gsap.set(card, {
        x,
        y,
        z,
        rotateY: rot,
        scale: a < 1 ? 1.06 - a * 0.1 : 0.96,
        zIndex: 100 - Math.round(a * 10),
        autoAlpha:
          a <= VISIBLE
            ? 1
            : gsap.utils.clamp(
                0,
                1,
                1 - (a - VISIBLE) * 0.35 - Math.max(0, a - VISIBLE - 1) * 1.5,
              ),
      });
      const shade = card.querySelector<HTMLElement>("[data-shade]");
      if (shade)
        shade.style.opacity = String(
          a <= 1 ? a * 0.45 : Math.min(1, 0.45 + (a - 1) * 0.4),
        );
      const glass = card.querySelector<HTMLElement>("[data-glass]");
      if (glass) glass.style.opacity = String(Math.max(0, 1 - a * 2.2));
    });
  }, [n]);

  const reduced = () =>
    typeof window !== "undefined" && !matchMedia(MOTION_MQ).matches;

  /** Glide to an absolute (unwrapped) position. */
  const glideTo = useCallback(
    (target: number, duration = 1.1) => {
      tween.current?.kill();
      tween.current = gsap.to(state.current, {
        pos: target,
        duration: reduced() ? 0 : duration,
        ease: "expo.out",
        onUpdate: layout,
      });
      setActive(((Math.round(target) % n) + n) % n);
    },
    [layout, n],
  );

  const step = useCallback(
    (dir: number) => glideTo(Math.round(state.current.pos) + dir),
    [glideTo],
  );

  const goTo = useCallback(
    (i: number) => {
      const cur = Math.round(state.current.pos);
      let d = gsap.utils.wrap(-n / 2, n / 2, i - cur);
      if (n % 2 === 0 && d === -n / 2) d = n / 2;
      glideTo(cur + Math.round(d));
    },
    [glideTo, n],
  );

  const pause = () => (pausedUntil.current = Date.now() + 6000);

  /* Entrance + initial layout */
  useGSAP(
    () => {
      layout();
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add(MOTION_MQ, () => {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: q("[data-phead]")[0],
              start: "top 85%",
              toggleActions: "play none none none",
            },
          })
          .from(q("[data-pw]"), {
            yPercent: 110,
            autoAlpha: 0,
            filter: "blur(8px)",
            duration: 1,
            stagger: 0.06,
            ease: "expo.out",
          })
          .fromTo(
            q("[data-pcta]"),
            { autoAlpha: 0, x: 30 },
            {
              autoAlpha: 1,
              x: 0,
              duration: 0.9,
              ease: "expo.out",
              clearProps: "transform,opacity,visibility",
            },
            0.3,
          )
          .from(
            q("[data-pmeta]"),
            { autoAlpha: 0, y: 12, duration: 0.7 },
            0.45,
          );

        // Cards sweep in from the side the first time the slider is seen.
        gsap.fromTo(
          stage.current,
          { autoAlpha: 0, y: 60 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: {
              trigger: stage.current,
              start: "top 85%",
              toggleActions: "play none none none",
            },
            onStart: () => {
              state.current.pos = -2.5;
              layout();
              gsap.to(state.current, {
                pos: 0,
                duration: 1.8,
                ease: "expo.out",
                onUpdate: layout,
              });
            },
          },
        );
      });
    },
    { scope: root, dependencies: [n] },
  );

  /* Relayout on resize */
  useEffect(() => {
    const ro = new ResizeObserver(() => layout());
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [layout]);

  /* Autoplay while on screen */
  useEffect(() => {
    if (n < 2 || reduced()) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), {
      threshold: 0.35,
    });
    if (stage.current) io.observe(stage.current);
    const t = setInterval(() => {
      if (
        !visible ||
        document.hidden ||
        hovering.current ||
        Date.now() < pausedUntil.current
      )
        return;
      step(1);
    }, AUTOPLAY_MS);
    return () => {
      clearInterval(t);
      io.disconnect();
    };
  }, [n, step]);

  /* Drag / swipe */
  useEffect(() => {
    const el = stage.current;
    if (!el || n < 2) return;
    let startX = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    let vel = 0;
    let dragging = false;
    let moved = false;

    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startPos = state.current.pos;
      vel = 0;
      tween.current?.kill();
      pause();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6 && !moved) {
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.dataset.dragging = "";
      }
      if (!moved) return;
      const w = cards.current[0]?.offsetWidth ?? 320;
      const now = performance.now();
      vel = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      state.current.pos = startPos - dx / w;
      layout();
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      delete el.dataset.dragging;
      if (!moved) return;
      const w = cards.current[0]?.offsetWidth ?? 320;
      const fling = (-vel * 220) / w;
      glideTo(
        Math.round(state.current.pos + gsap.utils.clamp(-2, 2, fling)),
        0.9,
      );
    };
    // Swallow the click that ends a drag so it doesn't open a project.
    const click = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("click", click, true);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("click", click, true);
    };
  }, [glideTo, layout, n]);

  if (!n) return null;
  const titleId = `${id}-title`;

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={titleId}
      className="relative overflow-x-clip py-12 sm:py-16"
    >
      <div className="shell">
        <div
          data-phead
          className="mb-6 flex flex-wrap items-end justify-between gap-6 sm:mb-8"
        >
          <h2
            id={titleId}
            className={
              words.length
                ? "text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-tight"
                : "sr-only"
            }
          >
            {!words.length && "Projects"}
            {words.map((w, i) => (
              <span key={i}>
                {w.br && <br className="hidden sm:block" />}
                <span className="inline-block overflow-hidden pb-[0.1em] align-bottom">
                  <span data-pw className={`inline-block ${w.cls ?? ""}`}>
                    {w.text}
                  </span>
                </span>{" "}
              </span>
            ))}
          </h2>

          <div className="flex items-center gap-6">
            {meta && (
              <p
                data-pmeta
                className="hidden font-mono text-xs uppercase tracking-[0.2em] text-muted xl:block"
              >
                {meta}
              </p>
            )}
            <Link
              data-pcta
              href={viewAll.href}
              className="group/va inline-flex items-center gap-3 rounded-full bg-brand py-2 pl-6 pr-2 text-sm font-semibold text-on-accent shadow-[0_10px_30px_-10px_rgb(var(--accent)/0.7)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              {viewAll.label}
              <span className="grid h-9 w-9 place-items-center rounded-full bg-white text-black transition-transform duration-500 group-hover/va:rotate-[-45deg]">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* 3D stage */}
      <div
        ref={stage}
        role="region"
        aria-roledescription="carousel"
        aria-label="Selected projects"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          pause();
          step(e.key === "ArrowRight" ? 1 : -1);
        }}
        onPointerEnter={() => (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
        className="coverflow relative mx-auto w-full cursor-grab touch-pan-y select-none outline-none data-[dragging]:cursor-grabbing"
      >

        <div className="absolute inset-0 [transform-style:preserve-3d]">
          {projects.map((p, i) => {
            const accent = p.accent || "#22b8de";
            const [name, sub] = splitTitle(p.title);
            const isActive = i === active;
            const href = `/projects/${p.slug}`;
            return (
              <div
                key={p._id}
                ref={(el) => {
                  if (el) cards.current[i] = el;
                }}
                aria-hidden={!isActive}
                data-active={isActive ? "" : undefined}
                className="coverflow-card absolute left-1/2 top-4 will-change-transform"
                style={{ "--card-accent": accent } as React.CSSProperties}
              >
                <Link
                  href={href}
                  tabIndex={isActive ? 0 : -1}
                  aria-label={`${p.title} — case study`}
                  draggable={false}
                  onClick={(e) => {
                    if (!isActive) {
                      e.preventDefault();
                      pause();
                      goTo(i);
                    }
                  }}
                  className="cf-face group/cf relative block rounded-[24px] p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {/* ── Screenshot ── */}
                  <div className="cf-media relative overflow-hidden rounded-[16px] bg-elev">
                    {p.cover ? (
                      <>
                        {/* Blurred copy fills any gap; the sharp screenshot is shown whole on top. */}
                        <SmartImage
                          src={p.cover}
                          alt=""
                          aria-hidden
                          fill
                          draggable={false}
                          sizes="10vw"
                          className="pointer-events-none scale-125 object-cover opacity-70 blur-2xl"
                        />
                        <SmartImage
                          src={p.cover}
                          alt={`${p.title} screenshot`}
                          fill
                          priority={i < 3}
                          draggable={false}
                          sizes="(min-width: 768px) 32vw, 88vw"
                          className="pointer-events-none object-contain transition-transform duration-700 ease-out group-hover/cf:scale-[1.04]"
                        />
                      </>
                    ) : (
                      <div
                        className="absolute inset-0"
                        style={{
                          background: `radial-gradient(120% 90% at 0% 0%, ${accent}66, transparent 60%), radial-gradient(90% 90% at 100% 100%, ${accent}44, transparent 60%)`,
                        }}
                      >
                        <div className="grid-bg absolute inset-0 opacity-60" />
                        <p className="absolute inset-x-6 bottom-5 text-2xl font-bold tracking-tight">
                          {name}
                        </p>
                      </div>
                    )}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.18),transparent_30%)]"
                    />
                    <div
                      aria-hidden
                      className="cf-shine pointer-events-none absolute inset-0"
                    />

                    <span className="absolute left-3 top-3 rounded-full border border-white/25 bg-black/40 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-white backdrop-blur-md">
                      {p.category}
                    </span>
                    {p.status && (
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/40 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur-md">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${p.status === "Live" ? "animate-pulse-dot bg-emerald-400" : "bg-amber-400"}`}
                        />
                        {p.status}
                      </span>
                    )}
                    {/* Glass frame, lit on the active card */}
                    <div
                      data-glass
                      aria-hidden
                      className="pointer-events-none absolute inset-2 rounded-[11px] border border-white/55 opacity-0 shadow-[inset_0_0_30px_rgb(255_255_255/0.08)]"
                    />
                  </div>

                  {/* ── Info ── */}
                  <div className="relative flex flex-col px-2.5 pb-2 pt-4 sm:px-3">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                      <span className="text-[color:var(--card-accent)]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        aria-hidden
                        className="h-px w-6 bg-[color:var(--card-accent)] opacity-60"
                      />
                      {[p.year, p.role].filter(Boolean).join(" · ")}
                    </div>

                    <div className="mt-2 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-bold leading-tight tracking-tight sm:text-xl">
                          {name}
                        </h3>
                        {sub && (
                          <p className="mt-0.5 truncate text-[13px] text-soft">
                            {sub}
                          </p>
                        )}
                      </div>
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[color:var(--card-accent)] text-white transition-transform duration-500 group-hover/cf:rotate-45">
                        <ArrowUpRight className="h-5 w-5" />
                      </span>
                    </div>

                    {p.summary && (
                      <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-soft">
                        {p.summary}
                      </p>
                    )}

                    {!!p.stack?.length && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {p.stack.slice(0, 4).map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[rgb(var(--line)/0.1)] bg-[rgb(var(--line)/0.04)] px-2.5 py-1 text-[11px] font-medium"
                          >
                            <TechIcon name={t} className="h-3.5 w-3.5" />
                            {iconLabel(t)}
                          </span>
                        ))}
                        {p.stack.length > 4 && (
                          <span className="rounded-full border border-[rgb(var(--line)/0.1)] px-2.5 py-1 text-[11px] text-muted">
                            +{p.stack.length - 4}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Dims cards away from the centre */}
                  <div
                    data-shade
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[rgb(var(--bg)/0.6)]"
                  />
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {/* Controls */}
      {controls && (
        <div className="shell mt-2 flex items-center justify-center gap-5">
          <button
            type="button"
            aria-label="Previous project"
            onClick={() => (pause(), step(-1))}
            className="grid h-11 w-11 place-items-center rounded-full border border-[rgb(var(--line)/0.12)] bg-[rgb(var(--elev)/0.6)] backdrop-blur-md transition-colors hover:border-[rgb(var(--accent)/0.6)] hover:text-accent-ink"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            {projects.map((p, i) => (
              <button
                key={p._id}
                type="button"
                aria-label={`Show ${p.title}`}
                aria-current={i === active}
                onClick={() => (pause(), goTo(i))}
                className={`h-2 rounded-full transition-all duration-500 ${i === active ? "w-7 bg-brand" : "w-2 bg-[rgb(var(--line)/0.2)] hover:bg-[rgb(var(--line)/0.4)]"}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Next project"
            onClick={() => (pause(), step(1))}
            className="grid h-11 w-11 place-items-center rounded-full border border-[rgb(var(--line)/0.12)] bg-[rgb(var(--elev)/0.6)] backdrop-blur-md transition-colors hover:border-[rgb(var(--accent)/0.6)] hover:text-accent-ink"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
      <p className="sr-only" aria-live="polite">
        {projects[active]?.title}
      </p>
    </section>
  );
}
