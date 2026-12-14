"use client";

import { useRef } from "react";
import type { StoryImage } from "@/content/aboutStory";
import type { Milestone } from "@/content/schema";
import { MOTION_MQ, STORY_MQ, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import { TechIcon, iconLabel } from "@/lib/icons";
import StoryPicture from "./StoryPicture";

/** Flips a 4-digit year in on the X axis, rolling over from the year before. */
function addYear(tl: gsap.core.Timeline, card: Element, at: number, duration: number) {
  const el = card.querySelector<HTMLElement>("[data-year]");
  if (!el) return;
  tl.fromTo(el, { rotateX: -90, autoAlpha: 0 }, { rotateX: 0, autoAlpha: 1, duration: duration * 0.6, ease: "back.out(2)", immediateRender: false }, at);
  if (!/^\d{4}$/.test(el.dataset.year ?? "")) return;
  const year = Number(el.dataset.year);
  const o = { v: year - 1 };
  tl.to(o, { v: year, duration: duration * 0.6, ease: "steps(1)", immediateRender: false, onUpdate: () => void (el.textContent = String(Math.round(o.v))) }, at);
}

const ONCE = { toggleActions: "play none none none" } as const;

export default function StackTimeline({
  journey,
  images,
}: {
  journey: Milestone[];
  images: Record<string, StoryImage>;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add({ story: STORY_MQ, motion: MOTION_MQ }, (ctx) => {
        const { story, motion } = ctx.conditions as Record<string, boolean>;
        const q = gsap.utils.selector(root);
        const track = q<HTMLElement>("[data-track]")[0];
        const cards = q<HTMLElement>(".tl-card");
        if (!track || !cards.length) return;

        if (!motion) {
          cards.forEach((c) => gsap.from(c, { autoAlpha: 0, duration: 0.6, scrollTrigger: { trigger: c, start: "top 90%", ...ONCE } }));
          return;
        }

        /* ── Mobile / tablet: vertical line draws down, cards reveal one by one ── */
        if (!story) {
          gsap.fromTo(q("[data-vline]"), { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: track, start: "top 75%", end: "bottom 65%", scrub: true } });
          cards.forEach((card) => {
            const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 88%", ...ONCE } });
            tl.from(card, { y: 32, autoAlpha: 0, duration: 0.7, ease: "power3.out" });
            addYear(tl, card, 0.1, 0.7);
            tl.from(card.querySelectorAll("[data-icon]"), { scale: 0.5, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: "back.out(2)" }, 0.3);
          });
          return;
        }

        /* ── Desktop: pinned horizontal timeline (centred, natural height), rebuilt on width change ── */
        const wrap = q("[data-hwrap]")[0];
        const line = q("[data-hline]")[0];
        let inner: gsap.Context | null = null;

        const build = () => {
          inner?.revert();
          inner = gsap.context(() => {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const W = track.scrollWidth;
            const D = Math.max(0, W - vw); // horizontal travel while pinned
            const P1 = vh * 0.35; // short lead-in while the row scrolls up to the centre
            const head = Math.min(0.6 * vw, W) / W; // line reaches 60% of the screen at pin start
            const pop = vh * 0.3;
            const S = P1 + D;

            // Scroll distance (from the lead-in start) at which the line front reaches each card.
            const reach = cards.map((c) => {
              const left = c.offsetLeft + 24;
              if (left <= head * W) return (left / (head * W)) * P1 * 0.8;
              return P1 + ((left - head * W) / Math.max(1, W - head * W)) * D;
            });

            let current = -1;
            const setActiveCard = (t: number) => {
              let i = -1;
              reach.forEach((r, k) => {
                if (t >= r + pop * 0.3) i = k;
              });
              if (i === current) return;
              current = i;
              cards.forEach((c, k) => c.classList.toggle("is-active", k === i));
              if (i >= 0) track.dataset.active = "";
              else delete track.dataset.active;
            };

            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: wrap,
                start: `center center+=${P1}`,
                end: `+=${S}`,
                scrub: 1,
                onUpdate: (self) => setActiveCard(self.progress * S),
              },
            });
            if (D > 0) ScrollTrigger.create({ trigger: wrap, start: "center center", end: `+=${D}`, pin: true, anticipatePin: 1 });

            tl.fromTo(line, { scaleX: 0 }, { scaleX: head, duration: P1 }, 0);
            tl.to(line, { scaleX: 1, duration: Math.max(D, 1) }, P1);
            if (D > 0) tl.to(track, { x: -D, duration: D }, P1);
            tl.set({}, {}, S);

            cards.forEach((card, k) => {
              const at = Math.min(reach[k], S - pop);
              tl.fromTo(
                card,
                { y: 70, rotateX: -32, autoAlpha: 0, transformPerspective: 900, transformOrigin: "50% 0%" },
                { y: 0, rotateX: 0, autoAlpha: 1, duration: pop, ease: "power3.out" },
                at,
              );
              addYear(tl, card, at + pop * 0.15, pop);
              const icons = card.querySelectorAll("[data-icon]");
              if (icons.length) {
                tl.fromTo(icons, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: pop * 0.4, stagger: pop * 0.08, ease: "back.out(2)" }, at + pop * 0.35);
              }
            });
          }, root.current ?? undefined);
        };

        build();
        let lastW = window.innerWidth;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const onResize = () => {
          if (Math.abs(window.innerWidth - lastW) < 2) return;
          lastW = window.innerWidth;
          clearTimeout(timer);
          timer = setTimeout(() => {
            build();
            ScrollTrigger.refresh();
          }, 250);
        };
        window.addEventListener("resize", onResize);

        return () => {
          window.removeEventListener("resize", onResize);
          clearTimeout(timer);
          inner?.revert();
          cards.forEach((c) => c.classList.remove("is-active"));
          delete track.dataset.active;
          q<HTMLElement>("[data-year]").forEach((el) => (el.textContent = el.dataset.year ?? el.textContent));
        };
      });

      return () => mm.revert();
    },
    { scope: root, dependencies: [journey.length] },
  );

  if (!journey.length) return null;

  return (
    <section ref={root} aria-label="How I learned my stack, year by year" className="relative pb-12 pt-10 sm:pb-16 sm:pt-14">
      <div data-hwrap className="story:overflow-hidden story:py-6">
        <div className="shell story:max-w-none story:px-0">
          <ol
            data-track
            className="tl-track relative grid gap-5 story:flex story:w-max story:gap-8 story:pl-[max(2rem,calc((100vw-1240px)/2+2rem))] story:pr-[14vw]"
          >
            {/* Mobile rail + drawn line */}
            <span aria-hidden className="absolute bottom-3 left-[11px] top-3 w-px bg-[rgb(var(--line)/0.12)] story:hidden" />
            <span aria-hidden data-vline className="bg-brand absolute bottom-3 left-[11px] top-3 w-px origin-top shadow-[0_0_10px_rgb(var(--accent)/0.8)] story:hidden" />
            {/* Desktop rail + drawn line */}
            <span aria-hidden className="absolute inset-x-0 top-[27px] hidden h-px bg-[rgb(var(--line)/0.12)] story:block" />
            <span aria-hidden data-hline className="bg-brand absolute inset-x-0 top-[27px] hidden h-px origin-left shadow-[0_0_14px_rgb(var(--accent)/0.9)] story:block" />

            {journey.map((m) => {
              const img = images[m._id];
              return (
                <li key={m._id} className="tl-card relative pl-10 story:w-[min(340px,30vw)] story:shrink-0 story:pl-0 story:pt-14">
                  <span
                    aria-hidden
                    className="absolute left-[5px] top-6 h-3 w-3 rounded-full border-2 border-accent bg-bg shadow-[0_0_0_4px_rgb(var(--accent)/0.15)] story:left-6 story:top-[21px]"
                  />
                  <article className="tl-card-inner glass-card flex h-full flex-col p-5">
                    {img && (
                      <div className="relative mb-4 aspect-video overflow-hidden rounded-xl border bg-elev">
                        <StoryPicture image={img} sizes="(min-width: 1024px) 340px, 90vw" />
                      </div>
                    )}
                    <span data-year={m.year} className="text-brand inline-block origin-bottom font-mono text-2xl font-bold tabular-nums [backface-visibility:hidden]">
                      {m.year}
                    </span>
                    <h3 className="mt-1 text-lg font-semibold leading-snug">{m.title}</h3>
                    {m.description && <p className="mt-2 text-sm leading-relaxed text-soft">{m.description}</p>}
                    {!!m.icons?.length && (
                      <ul className="mt-auto flex flex-wrap gap-1.5 pt-4" aria-label="Technologies">
                        {m.icons.map((k) => (
                          <li key={k} data-icon title={iconLabel(k)} className="grid h-8 w-8 place-items-center rounded-lg border bg-elev">
                            <TechIcon name={k} className="h-4 w-4" />
                            <span className="sr-only">{iconLabel(k)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
