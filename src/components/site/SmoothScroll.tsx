"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";
import { MOTION_MQ, ScrollTrigger, gsap, setLenis } from "@/lib/gsap";

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and Lenis
 * read the same frame. Skipped entirely for prefers-reduced-motion.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (!matchMedia(MOTION_MQ).matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      autoRaf: false,
      // Same offset as `scroll-padding-top` so in-page #links clear the navbar.
      anchors: { offset: -88 },
    });
    setLenis(lenis);
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Fonts change text metrics → re-measure every trigger once they settle.
    document.fonts?.ready.then(() => ScrollTrigger.refresh()).catch(() => undefined);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  return null;
}
