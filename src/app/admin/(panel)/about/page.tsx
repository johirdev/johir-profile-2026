import type { Metadata } from "next";
import AboutMediaManager from "@/components/admin/about/AboutMediaManager";

export const metadata: Metadata = { title: "About story media" };

/** Auth is enforced by the (panel) layout and again by every /api/about-story handler. */
export default function AboutMediaPage() {
  return <AboutMediaManager />;
}
