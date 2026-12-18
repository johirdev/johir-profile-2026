"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Sends one page view to /api/track on every route change (sendBeacon, so it
 * never blocks navigation). The first view also carries where the visitor came
 * from: `utm_source` when present, otherwise the referring page.
 */
export default function PageViewTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  const last = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === last.current) return;
    last.current = pathname;

    let ref: string | undefined;
    if (first.current) {
      first.current = false;
      const utm = new URLSearchParams(location.search).get("utm_source");
      ref = utm ? `utm:${utm}` : document.referrer || undefined;
    }

    const body = JSON.stringify({ path: pathname.slice(0, 200), ref: ref?.slice(0, 300) });
    try {
      const blob = new Blob([body], { type: "application/json" });
      if (navigator.sendBeacon?.("/api/track", blob)) return;
    } catch {
      /* fall through to fetch */
    }
    fetch("/api/track", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }, [pathname]);

  return null;
}
