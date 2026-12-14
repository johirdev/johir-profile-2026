"use client";

import { useEffect, useRef } from "react";
import { MOTION_MQ, gsap } from "@/lib/gsap";

const INTERACTIVE = "a, button, [role='button'], summary, input, select, textarea, label, [data-cursor='hover']";
const MAX_RIPPLES = 6;

/**
 * Site-wide cursor effect in the banner's current accent colour
 * (`--cursor-accent`, set by the Hero and faded via @property):
 *  - a soft gradient glow that trails the mouse,
 *  - a small gradient ring at the pointer that swells over clickable things,
 *  - a round gradient ripple that grows out of every click.
 * Mouse only (no effect on touch); the ripple is skipped for reduced motion.
 */
export default function CursorGlow() {
  const layer = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const reduce = !matchMedia(MOTION_MQ).matches;
    const root = layer.current;
    const g = glow.current;
    const r = ring.current;
    if (!root || !g || !r) return;

    const ctx = gsap.context(() => {
      gsap.set([g, r], { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    });
    const gx = gsap.quickTo(g, "x", { duration: 0.7, ease: "power3" });
    const gy = gsap.quickTo(g, "y", { duration: 0.7, ease: "power3" });
    const rx = gsap.quickTo(r, "x", { duration: 0.18, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: 0.18, ease: "power3" });

    let visible = false;
    let hovering = false;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!visible) {
        visible = true;
        gsap.set([g, r], { x: e.clientX, y: e.clientY });
        gsap.to([g, r], { autoAlpha: 1, duration: 0.3, overwrite: "auto" });
      }
      gx(e.clientX);
      gy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);

      const over = !!(e.target as Element | null)?.closest?.(INTERACTIVE);
      if (over !== hovering) {
        hovering = over;
        gsap.to(r, { scale: over ? 1.8 : 1, duration: 0.35, ease: "power3.out", overwrite: "auto" });
      }
    };

    const hide = () => {
      visible = false;
      gsap.to([g, r], { autoAlpha: 0, duration: 0.3, overwrite: "auto" });
    };

    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      // The ring "presses" in…
      gsap.fromTo(r, { scale: (hovering ? 1.8 : 1) * 0.7 }, { scale: hovering ? 1.8 : 1, duration: 0.45, ease: "back.out(3)", overwrite: "auto" });
      if (reduce) return;
      // …and a round gradient ripple grows out of the click point.
      while (root.querySelectorAll(".cursor-ripple").length >= MAX_RIPPLES) root.querySelector(".cursor-ripple")?.remove();
      const ripple = document.createElement("span");
      ripple.className = "cursor-ripple";
      root.appendChild(ripple);
      gsap.set(ripple, { x: e.clientX, y: e.clientY, xPercent: -50, yPercent: -50 });
      gsap.fromTo(
        ripple,
        { scale: 0, autoAlpha: 1 },
        { scale: 1, autoAlpha: 0, duration: 1.1, ease: "power2.out", onComplete: () => ripple.remove() },
      );
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    document.documentElement.addEventListener("mouseleave", hide);
    window.addEventListener("blur", hide);

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      document.documentElement.removeEventListener("mouseleave", hide);
      window.removeEventListener("blur", hide);
      gsap.killTweensOf([g, r]);
      root.querySelectorAll(".cursor-ripple").forEach((el) => el.remove());
      ctx.revert();
    };
  }, []);

  return (
    <div ref={layer} aria-hidden className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      <div ref={glow} className="cursor-glow" style={{ opacity: 0 }} />
      <div ref={ring} className="cursor-ring" style={{ opacity: 0 }}>
        <span className="cursor-ring-spin" />
      </div>
    </div>
  );
}
