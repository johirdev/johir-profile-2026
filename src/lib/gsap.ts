"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Pinned / scrubbed storytelling only runs on large, tall-enough screens for
 * people who haven't asked for less motion. Keep in sync with the `story`
 * screen in tailwind.config.js, which drives the matching CSS layout.
 */
export const STORY_MQ = "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
export const MOTION_MQ = "(prefers-reduced-motion: no-preference)";

/* ── Shared Lenis instance (set by <SmoothScroll />) ───────────── */
let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => {
  lenis = l;
};
export const getLenis = () => lenis;

/** Smooth-scrolls to an absolute Y position, with or without Lenis. */
export function scrollToY(y: number, onComplete?: () => void) {
  if (lenis) return lenis.scrollTo(y, { duration: 1.2, onComplete });
  window.scrollTo({ top: y, behavior: matchMedia(MOTION_MQ).matches ? "smooth" : "auto" });
  if (onComplete) setTimeout(onComplete, 900);
}

/** Coalesces many image `load` events into one ScrollTrigger.refresh(). */
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
export function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
}

export { gsap, ScrollTrigger, useGSAP };
