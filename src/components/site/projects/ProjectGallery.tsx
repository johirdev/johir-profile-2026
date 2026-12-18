"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import SmartImage from "@/components/ui/SmartImage";
import { MOTION_MQ, gsap, useGSAP } from "@/lib/gsap";

type Shot = { image: string; caption?: string };

const AUTOPLAY_MS = 4500;

/**
 * Sticky screenshot viewer for the project page: one large glass frame that
 * cross-fades (GSAP) between screens, with thumbnails underneath. Every
 * screenshot is shown whole (object-contain over a blurred copy).
 */
export default function ProjectGallery({ shots, title }: { shots: Shot[]; title: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const prev = useRef(0);
  const pausedUntil = useRef(0);
  const n = shots.length;

  // Cross-fade + slight zoom from the previous screen to the new one.
  useGSAP(
    () => {
      const slides = gsap.utils.toArray<HTMLElement>("[data-slide]", root.current);
      if (!slides.length) return;
      const reduce = !matchMedia(MOTION_MQ).matches;
      const from = prev.current;
      slides.forEach((s, i) => {
        if (i !== active && i !== from) gsap.set(s, { autoAlpha: 0 });
      });
      if (from === active || reduce) {
        gsap.set(slides[active], { autoAlpha: 1, scale: 1, xPercent: 0 });
        prev.current = active;
        return;
      }
      const dir = active > from ? 1 : -1;
      gsap.to(slides[from], { autoAlpha: 0, xPercent: -6 * dir, scale: 0.97, duration: 0.7, ease: "power3.inOut" });
      gsap.fromTo(slides[active], { autoAlpha: 0, xPercent: 6 * dir, scale: 1.03 }, { autoAlpha: 1, xPercent: 0, scale: 1, duration: 0.9, ease: "expo.out" });
      prev.current = active;
    },
    { scope: root, dependencies: [active] },
  );

  const go = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);
  const user = (i: number) => {
    pausedUntil.current = Date.now() + 8000;
    go(i);
  };

  useEffect(() => {
    if (n < 2 || !matchMedia(MOTION_MQ).matches) return;
    const t = setInterval(() => {
      if (document.hidden || Date.now() < pausedUntil.current) return;
      setActive((a) => (a + 1) % n);
    }, AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n]);

  if (!n) return null;

  return (
    <div ref={root}>
      <div className="pd-hero rounded-[24px] p-2">
        <div className="relative aspect-[2/1] overflow-hidden rounded-[16px] border border-white/10 bg-elev">
          {shots.map((s, i) => (
            <div key={i} data-slide className="absolute inset-0" style={i === 0 ? undefined : { opacity: 0, visibility: "hidden" }}>
              <SmartImage src={s.image} alt="" aria-hidden fill sizes="10vw" className="scale-125 object-cover opacity-60 blur-2xl" />
              <SmartImage
                src={s.image}
                alt={s.caption || `${title} screenshot ${i + 1}`}
                fill
                sizes="(max-width: 1024px) 100vw, 700px"
                className="object-contain"
              />
            </div>
          ))}
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.12),transparent_30%)]" />

          {n > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous screen"
                onClick={() => user(active - 1)}
                className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next screen"
                onClick={() => user(active + 1)}
                className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="absolute bottom-3 right-3 rounded-full border border-white/25 bg-black/40 px-3 py-1 font-mono text-[11px] text-white backdrop-blur-md">
                {active + 1} / {n}
              </span>
            </>
          )}
        </div>
      </div>

      {shots[active]?.caption && <p className="mt-3 px-1 text-sm text-muted">{shots[active].caption}</p>}

      {n > 1 && (
        <div className="mt-4 grid grid-cols-4 gap-3">
          {shots.map((s, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show screen ${i + 1}`}
              aria-current={i === active}
              onClick={() => user(i)}
              className={`relative aspect-[2/1] overflow-hidden rounded-xl border bg-elev transition-all duration-500 ${
                i === active
                  ? "border-[color:var(--card-accent)] opacity-100"
                  : "border-[rgb(var(--line)/0.1)] opacity-55 hover:opacity-90"
              }`}
            >
              <SmartImage src={s.image} alt="" fill sizes="160px" className="object-cover object-top" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
