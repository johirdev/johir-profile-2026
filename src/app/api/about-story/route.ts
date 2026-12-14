import type { NextRequest } from "next/server";
import type { AboutStoryDoc } from "@/content/aboutStory";
import type { Education, Experience, Milestone } from "@/content/schema";
import { requireAdmin } from "@/server/auth";
import { aboutStorySchema, baseSteps, getAboutStoryDoc, referencedUrls, saveAboutStoryDoc } from "@/server/aboutStory";
import { connectDB } from "@/server/db";
import { mediaIdFromUrl } from "@/server/media";
import { MediaModel } from "@/server/models";
import { getSetting, listAll } from "@/server/repo";
import { refreshSite } from "@/server/revalidate";
import { fail, handle, isSameOrigin, ok, readJson } from "@/server/security";
import { formatZodError } from "@/server/validation";

/** Everything the admin needs to manage About-story images, in one call. */
export const GET = handle(async (req: NextRequest) => {
  await requireAdmin(req);
  await connectDB();
  const [about, experiences, education, journey, doc] = await Promise.all([
    getSetting("about"),
    listAll("experiences") as Promise<Experience[]>,
    listAll("education") as Promise<Education[]>,
    listAll("journey") as Promise<Milestone[]>,
    getAboutStoryDoc(),
  ]);
  const steps = baseSteps(about, experiences, education).map(({ id, label, eyebrow, kind }) => ({ id, label, eyebrow, kind }));
  return ok({
    steps,
    journey: journey.map((m) => ({ id: m._id, year: m.year, title: m.title })),
    portrait: about.portrait ?? null,
    doc,
  });
});

export const PUT = handle(async (req: NextRequest) => {
  if (!isSameOrigin(req)) return fail("Cross-site request blocked", 403);
  await requireAdmin(req);
  const parsed = aboutStorySchema.safeParse(await readJson(req, 300_000));
  if (!parsed.success) return fail(formatZodError(parsed.error));
  const next = parsed.data as AboutStoryDoc;

  const previous = await getAboutStoryDoc();
  await saveAboutStoryDoc(next);

  // Drop images this tool uploaded that nothing references any more.
  const keep = referencedUrls(next);
  const orphans = [...referencedUrls(previous)]
    .filter((u) => !keep.has(u))
    .map(mediaIdFromUrl)
    .filter((id): id is string => Boolean(id));
  if (orphans.length) {
    await MediaModel.deleteMany({ _id: { $in: orphans }, name: /^about-story-/ }).catch(() => undefined);
  }

  refreshSite();
  return ok(next);
});
