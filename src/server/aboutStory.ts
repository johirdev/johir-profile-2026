import "server-only";
import { cache } from "react";
import { z } from "zod";
import type { AboutStoryDoc, StoryImage, StoryStep } from "@/content/aboutStory";
import { STORY_MEDIA_URL, STORY_STEP_ID } from "@/content/aboutStory";
import { SHAPES } from "@/content/shapes";
import type { AboutSettings, Education, Experience, Milestone } from "@/content/schema";
import { connectDB, hasDatabase } from "./db";
import { SettingModel } from "./models";
import { looksMalicious } from "./security";
import { clean } from "./validation";

/** Stored in pf_settings, outside the generic SETTINGS registry (it has its own editor). */
export const ABOUT_STORY_KEY = "aboutStory";

const EMPTY: AboutStoryDoc = { gallery: [], steps: [], journey: {} };

/* ───────────────────────── Validation ───────────────────────── */

const imageSchema = z.object({
  url: z.string().regex(STORY_MEDIA_URL, "Images must be uploaded through the admin"),
  alt: z
    .string()
    .max(200, "Alt text is limited to 200 characters")
    .transform(clean)
    .refine((s) => !looksMalicious(s), "Alt text contains markup"),
  blur: z
    .string()
    .max(8000)
    .regex(/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/)
    .optional(),
  w: z.number().int().positive().max(20000).optional(),
  h: z.number().int().positive().max(20000).optional(),
  shape: z.enum(["auto", ...SHAPES]).optional(),
});

export const aboutStorySchema = z.object({
  gallery: z.array(imageSchema).max(8, "Up to 8 frame images").default([]),
  steps: z
    .array(z.object({ id: z.string().regex(STORY_STEP_ID), image: imageSchema.nullable().optional() }))
    .max(60),
  journey: z
    .record(z.string().regex(STORY_STEP_ID), imageSchema.nullable())
    .refine((r) => Object.keys(r).length <= 100, "Too many journey images"),
});

/* ───────────────────────── Reads ───────────────────────── */

export const getAboutStoryDoc = cache(async (): Promise<AboutStoryDoc> => {
  if (!hasDatabase()) return EMPTY;
  try {
    await connectDB();
    const doc = await SettingModel.findOne({ key: ABOUT_STORY_KEY }).lean();
    const parsed = aboutStorySchema.safeParse(doc?.value ?? EMPTY);
    return parsed.success ? (parsed.data as AboutStoryDoc) : EMPTY;
  } catch (err) {
    console.warn("[aboutStory] read failed — no images:", (err as Error).message);
    return EMPTY;
  }
});

export async function saveAboutStoryDoc(doc: AboutStoryDoc) {
  await connectDB();
  await SettingModel.updateOne({ key: ABOUT_STORY_KEY }, { $set: { value: doc } }, { upsert: true });
}

/* ───────────────────────── Step assembly ───────────────────────── */

type BaseStep = StoryStep;

/** The steps in their natural order, derived from the regular content. */
export function baseSteps(about: AboutSettings, experiences: Experience[], education: Education[]): BaseStep[] {
  const paragraphs = (about.bio ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const steps: BaseStep[] = [];

  if (paragraphs[0]) {
    steps.push({ id: "who", kind: "intro", label: "Who I am", eyebrow: "About", title: "Who I am", text: paragraphs[0] });
  }
  if (paragraphs.length > 1) {
    steps.push({ id: "how", kind: "intro", label: "How I work", eyebrow: "About", title: "How I work", text: paragraphs.slice(1).join("\n\n") });
  }
  if (about.facts?.length) {
    steps.push({ id: "facts", kind: "facts", label: "Quick facts", eyebrow: "At a glance", title: "Quick facts", facts: about.facts });
  }
  for (const e of experiences) {
    steps.push({ id: `exp-${e._id}`, kind: "experience", label: e.role, eyebrow: "Experience", title: e.role, experience: e });
  }
  if (education.length) {
    steps.push({ id: "education", kind: "education", label: "Education", eyebrow: "Education", title: "Education", education });
  }
  return steps;
}

/** Applies the saved order; new blocks go last, deleted ones disappear. */
export function assembleSteps(base: BaseStep[], doc: AboutStoryDoc): StoryStep[] {
  const pos = new Map(doc.steps.map((s, i) => [s.id, i]));
  return [...base].sort(
    (a, b) => (pos.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (pos.get(b.id) ?? Number.MAX_SAFE_INTEGER) || base.indexOf(a) - base.indexOf(b),
  );
}

export const PORTRAIT_ALT = "Portrait of Johirul Islam Rasel, software engineer from Bangladesh";

/** Frame images; falls back to the About portrait until a gallery is uploaded. */
export function frameImages(doc: AboutStoryDoc, portrait?: string): StoryImage[] {
  if (doc.gallery.length) return doc.gallery;
  return portrait ? [{ url: portrait, alt: PORTRAIT_ALT }] : [];
}

export function journeyImages(journey: Milestone[], doc: AboutStoryDoc): Record<string, StoryImage> {
  const out: Record<string, StoryImage> = {};
  for (const m of journey) {
    const img = doc.journey[m._id];
    if (img) out[m._id] = img;
  }
  return out;
}

/** Every /api/media URL the document references. */
export function referencedUrls(doc: AboutStoryDoc) {
  const urls = new Set<string>();
  for (const g of doc.gallery) urls.add(g.url);
  for (const s of doc.steps) if (s.image?.url) urls.add(s.image.url);
  for (const img of Object.values(doc.journey)) if (img?.url) urls.add(img.url);
  return urls;
}
