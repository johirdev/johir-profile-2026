import type { Education, Experience } from "./schema";
import type { ShapeChoice } from "./shapes";

/**
 * Images and ordering for the scroll-story About section. Text still lives in
 * the regular "about", "experiences", "education" and "journey" content; this
 * document only adds media, alt text and step order on top of it.
 */
export interface StoryImage {
  url: string;
  alt: string;
  /** Tiny base64 WebP used as next/image blur placeholder */
  blur?: string;
  w?: number;
  h?: number;
  /** Frame shape for this image (frame gallery only). */
  shape?: ShapeChoice;
}

export interface AboutStoryDoc {
  /** Images that swap inside the sticky frame as the visitor scrolls (any count; 2–3 works best). */
  gallery: StoryImage[];
  /** Array order = content block order on the site. (`image` is legacy and unused.) */
  steps: { id: string; image?: StoryImage | null }[];
  /** Keyed by learning-journey milestone _id */
  journey: Record<string, StoryImage | null>;
}

export type StepKind = "intro" | "facts" | "experience" | "education";

export interface StoryStep {
  id: string;
  kind: StepKind;
  /** Short label used by the side nav and placeholders */
  label: string;
  /** Small category line above the heading */
  eyebrow: string;
  title: string;
  text?: string;
  facts?: { label: string; value: string }[];
  experience?: Experience;
  education?: Education[];
}

export const STORY_MEDIA_URL = /^\/api\/media\/[0-9a-f]{24}$/i;
export const STORY_STEP_ID = /^[\w-]{1,64}$/;
