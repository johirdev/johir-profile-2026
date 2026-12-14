"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Flip } from "gsap/Flip";
import type { Project } from "@/content/schema";
import { MOTION_MQ, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import ProjectCard from "./ProjectCard";

gsap.registerPlugin(Flip);

const ALL = "All";

/**
 * After a filter, cards that slid into view may never have had their
 * scroll reveal (they started below the fold): show those, then let the
 * batch triggers re-measure for the rest.
 */
function revealOnScreen() {
  const hidden = gsap.utils
    .toArray<HTMLElement>("[data-gitem]")
    .filter((el) => el.style.display !== "none" && Number(gsap.getProperty(el, "opacity")) < 1 && el.getBoundingClientRect().top < innerHeight * 0.95);
  if (hidden.length) gsap.to(hidden, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: "expo.out", overwrite: true });
  ScrollTrigger.refresh();
}

/**
 * Full project list with category filters. Changing the filter re-flows the
 * grid with GSAP Flip: remaining cards glide to their new places, leaving
 * ones shrink away and new ones scale in. The choice is kept in ?category=.
 */
export default function ProjectsGallery({ projects, initial }: { projects: Project[]; initial?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach((p) => counts.set(p.category, (counts.get(p.category) ?? 0) + 1));
    return [[ALL, projects.length] as const, ...counts.entries()];
  }, [projects]);
  const [cat, setCat] = useState(() => (initial && categories.some(([c]) => c === initial) ? initial : ALL));
  const shown = projects.filter((p) => cat === ALL || p.category === cat);

  const choose = (c: string) => {
    if (c === cat) return;
    const cards = root.current?.querySelectorAll("[data-gitem]");
    if (cards && matchMedia(MOTION_MQ).matches) flipState.current = Flip.getState(cards);
    setCat(c);
    const url = new URL(location.href);
    if (c === ALL) url.searchParams.delete("category");
    else url.searchParams.set("category", c);
    history.replaceState(history.state, "", url);
  };

  // Play the Flip once React has applied the new filter.
  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state) return;
    flipState.current = null;
    Flip.from(state, {
      targets: root.current?.querySelectorAll("[data-gitem]"),
      duration: 0.75,
      ease: "power3.inOut",
      absolute: true,
      stagger: 0.03,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.85, y: 30 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.6, delay: 0.25, stagger: 0.05, ease: "power3.out" }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.85, duration: 0.4, ease: "power2.in" }),
      onComplete: revealOnScreen,
    });
  }, [cat]);

  // First paint: cards rise in as the grid scrolls into view.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_MQ, () => {
        gsap.from("[data-gpill]", { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: "power3.out" });
        gsap.set("[data-gitem]", { autoAlpha: 0, y: 60 });
        ScrollTrigger.batch("[data-gitem]", {
          start: "top 92%",
          onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: "expo.out", overwrite: true }),
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      <div role="tablist" aria-label="Filter projects by category" className="mb-10 flex flex-wrap justify-center gap-2 sm:mb-14">
        {categories.map(([c, n]) => {
          const active = c === cat;
          return (
            <button
              key={c}
              data-gpill
              role="tab"
              aria-selected={active}
              onClick={() => choose(c)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-300 ${
                active ? "border-transparent bg-brand text-on-accent" : "border-[rgb(var(--line)/0.12)] bg-card/60 text-soft hover:border-[rgb(var(--accent)/0.4)] hover:text-fg"
              }`}
            >
              {c}
              <span className={`rounded-full px-1.5 font-mono text-[10px] ${active ? "bg-black/15" : "bg-[rgb(var(--line)/0.08)]"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, i) => {
          const visible = cat === ALL || p.category === cat;
          return (
            <div key={p._id} data-gitem style={visible ? undefined : { display: "none" }} aria-hidden={!visible}>
              <ProjectCard project={p} index={i} priority={i < 3} showSummary sizes="(min-width: 1024px) 400px, (min-width: 640px) 46vw, 92vw" />
            </div>
          );
        })}
      </div>

      {!shown.length && <p className="py-20 text-center text-soft">No projects in this category yet.</p>}
    </div>
  );
}

