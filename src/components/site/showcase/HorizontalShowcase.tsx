"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { MOTION_MQ, STORY_MQ, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";

const CARD_W = "w-[82vw] max-w-[420px] shrink-0 snap-start sm:w-[44vw] story:w-[min(30vw,50svh,440px)] story:max-w-none";

export type ShowcaseWord = { text: string; cls?: string; br?: boolean };

/**
 * Home-page card row (used by Selected work and the blog).
 * Desktop: the section pins and vertical scrolling drives the row from the
 * first card to the last, then the page carries on. Images drift inside their
 * frames (`[data-pimg]` parallax).
 * Tablet/mobile: a swipeable snap row that auto-advances while in view and
 * pauses as soon as the visitor touches or swipes it.
 */
export default function HorizontalShowcase({
  id,
  words,
  meta,
  viewAll,
  items,
  end,
}: {
  id: string;
  words: ShowcaseWord[];
  meta: string;
  viewAll: { href: string; label: string };
  items: { key: string; node: ReactNode }[];
  end: { kicker: string; title: ReactNode; sub: string };
}) {
  const root = useRef<HTMLElement>(null);
  const list = items;

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = gsap.utils.selector(el);
      const mm = gsap.matchMedia();

      mm.add({ story: STORY_MQ, motion: MOTION_MQ }, (ctx) => {
        const { story, motion } = ctx.conditions as { story: boolean; motion: boolean };
        if (!motion) return;

        // Heading words rise out of a blur; the button and cards follow.
        const head = q("[data-phead]")[0];
        gsap
          .timeline({ scrollTrigger: { trigger: head, start: "top 85%", toggleActions: "play none none none" } })
          .from(q("[data-pw]"), { yPercent: 110, autoAlpha: 0, filter: "blur(8px)", duration: 1, stagger: 0.06, ease: "expo.out" })
          .fromTo(q("[data-pcta]"), { autoAlpha: 0, x: 30 }, { autoAlpha: 1, x: 0, duration: 0.9, ease: "expo.out", clearProps: "transform,opacity,visibility" }, 0.3)
          .from(q("[data-pmeta]"), { autoAlpha: 0, y: 12, duration: 0.7 }, 0.45);
        gsap.from(q("[data-pitem]"), {
          y: 90,
          autoAlpha: 0,
          rotate: 2.5,
          duration: 1.2,
          stagger: 0.09,
          ease: "expo.out",
          scrollTrigger: { trigger: q("[data-ptrack]")[0], start: "top 88%", toggleActions: "play none none none" },
        });

        if (!story) return;

        /* ── Desktop: pin + scroll the row horizontally ── */
        const track = q<HTMLElement>("[data-ptrack]")[0];
        const dist = () => Math.max(0, track.scrollWidth - track.clientWidth);

        const scroll = gsap.to(track, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: q("[data-ppin]")[0],
            // Centred slightly below the middle so the heading clears the fixed navbar.
            start: "center center+=36",
            end: () => `+=${dist()}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Screenshots drift against the row's motion.
        q<HTMLElement>("[data-pitem] [data-pimg]").forEach((img) =>
          gsap.fromTo(
            img,
            { xPercent: 5 },
            { xPercent: -5, ease: "none", scrollTrigger: { trigger: img, containerAnimation: scroll, start: "left right", end: "right left", scrub: true } },
          ),
        );
        ScrollTrigger.refresh();
      });
    },
    { scope: root, dependencies: [list.length] },
  );

  // Tablet/mobile autoplay: advance one card every few seconds while visible.
  useEffect(() => {
    const el = root.current;
    const track = el?.querySelector<HTMLElement>("[data-ptrack]");
    if (!el || !track) return;
    if (matchMedia(STORY_MQ).matches || !matchMedia(MOTION_MQ).matches) return;

    let pausedUntil = 0;
    const pause = () => (pausedUntil = Date.now() + 6000);
    const onScreen = () => {
      const r = track.getBoundingClientRect();
      return r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2;
    };
    const tick = setInterval(() => {
      if (document.hidden || Date.now() < pausedUntil || !onScreen()) return;
      const cards = [...track.children] as HTMLElement[];
      const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
      track.scrollTo({ left: atEnd ? 0 : track.scrollLeft + step, behavior: "smooth" });
    }, 3500);
    const events = ["pointerdown", "touchstart", "wheel", "pointerenter", "focusin"] as const;
    events.forEach((ev) => track.addEventListener(ev, pause, { passive: true }));
    return () => {
      clearInterval(tick);
      events.forEach((ev) => track.removeEventListener(ev, pause));
    };
  }, [list.length]);

  if (!list.length) return null;
  const titleId = `${id}-title`;

  return (
    <section ref={root} id={id} aria-labelledby={titleId} className="relative overflow-x-clip py-12 sm:py-16">
      <div data-ppin className="shell">
        <div data-phead className="mb-8 flex flex-col gap-6 sm:mb-12 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id={titleId} className="text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-tight">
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
          </div>

          <div className="flex items-center gap-6">
            <p data-pmeta className="hidden font-mono text-xs uppercase tracking-[0.2em] text-muted xl:block">
              {meta}
            </p>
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

        <div
          data-ptrack
          className="-mx-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:-mx-6 sm:gap-6 sm:px-6 story:mx-0 story:snap-none story:gap-8 story:overflow-visible story:px-0 story:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {list.map((it) => (
            <div key={it.key} data-pitem className={CARD_W}>
              {it.node}
            </div>
          ))}

          {/* Closing card: jump to the full, filterable list */}
          <div data-pitem className={CARD_W}>
            <Link
              href={viewAll.href}
              className="group/all relative flex aspect-[4/3.3] flex-col justify-between overflow-hidden rounded-[28px] border border-[rgb(var(--accent)/0.3)] bg-[radial-gradient(120%_90%_at_0%_0%,rgb(var(--accent)/0.22),transparent_60%),radial-gradient(90%_90%_at_100%_100%,rgb(var(--accent-2)/0.25),transparent_60%)] p-7 transition-colors duration-500 hover:border-[rgb(var(--accent)/0.6)] sm:p-9"
            >
              <div className="grid-bg pointer-events-none absolute inset-0 opacity-50" />
              <span className="relative font-mono text-xs uppercase tracking-[0.2em] text-accent-ink">
                {end.kicker}
              </span>
              <div className="relative">
                <p className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">{end.title}</p>
                <p className="mt-2 text-sm text-soft">{end.sub}</p>
              </div>
              <span className="relative grid h-16 w-16 place-items-center self-end rounded-full bg-brand text-on-accent transition-transform duration-500 group-hover/all:scale-110 group-hover/all:rotate-[-45deg]">
                <ArrowRight className="h-6 w-6" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
