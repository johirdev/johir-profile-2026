import type { AboutSettings, Education, Experience, Milestone } from "@/content/schema";
import { assembleSteps, baseSteps, frameImages, getAboutStoryDoc, journeyImages } from "@/server/aboutStory";
import AboutStory from "./AboutStory";
import StackTimeline from "./StackTimeline";

/** Server entry: merges the regular About content with admin-managed images and order. */
export default async function AboutSection({
  about,
  experiences,
  education,
  journey,
}: {
  about: AboutSettings;
  experiences: Experience[];
  education: Education[];
  journey: Milestone[];
}) {
  const doc = await getAboutStoryDoc();
  const steps = assembleSteps(baseSteps(about, experiences, education), doc);

  return (
    <>
      <AboutStory steps={steps} images={frameImages(doc, about.portrait)} />
      <StackTimeline journey={journey} images={journeyImages(journey, doc)} />
    </>
  );
}
