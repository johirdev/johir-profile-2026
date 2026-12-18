import type {
  AiTool, BlogPost, Education, Experience, Faq as FaqItem, Milestone, Project, Resume, Review, Service, StackGroup, Reason,
} from "@/content/schema";
import AboutSection from "@/components/site/about/AboutSection";
import BlogShowcase from "@/components/site/blog/BlogShowcase";
import Contact from "@/components/site/Contact";
import Faq from "@/components/site/Faq";
import Hero from "@/components/site/Hero";
import ProjectsShowcase from "@/components/site/projects/ProjectsShowcase";
import ResumeSection from "@/components/site/ResumeSection";
import Reviews from "@/components/site/Reviews";
import StackPipeline from "@/components/site/StackPipeline";
import WhyChooseMe from "@/components/site/WhyChooseMe";
import SectionHeading from "@/components/ui/SectionHeading";
import { getSetting, listPublic } from "@/server/repo";

// Static, refreshed every 5 minutes and instantly whenever the admin saves.
export const revalidate = 300;

export default async function HomePage() {
  const [site, hero, about, experiences, education, journey, stack, projects, tools, services, reasons, resumes, reviews, blogs, faqs] =
    await Promise.all([
      getSetting("site"),
      getSetting("hero"),
      getSetting("about"),
      listPublic<Experience>("experiences"),
      listPublic<Education>("education"),
      listPublic<Milestone>("journey"),
      listPublic<StackGroup>("stack"),
      listPublic<Project>("projects"),
      listPublic<AiTool>("aitools"),
      listPublic<Service>("services"),
      listPublic<Reason>("reasons"),
      listPublic<Resume>("resumes"),
      listPublic<Review>("reviews", 40),
      listPublic<BlogPost>("blogs", 20),
      listPublic<FaqItem>("faqs"),
    ]);

  const resume = resumes.find((r) => r.active) ?? resumes[0];
  // Featured first, then newest.
  const latest = [...blogs].sort((a, b) => Number(b.featured) - Number(a.featured) || String(b.createdAt).localeCompare(String(a.createdAt)));

  return (
    <>
      <Hero hero={hero} site={site} resumeUrl={resume?.file} />
      <AboutSection about={about} experiences={experiences} education={education} journey={journey} />
      <ProjectsShowcase projects={projects} />

      <StackPipeline stack={stack} tools={tools} services={services} />
      <WhyChooseMe reasons={reasons} stack={stack} tools={tools} services={services} stats={hero.stats} />

      <ResumeSection resume={resume} experiences={experiences} />

      <section id="feedback" className="py-12 sm:py-16">
        <div className="shell">
          <SectionHeading title="What people say" accent="after we ship." />
          <Reviews reviews={reviews} />
        </div>
      </section>

      <BlogShowcase posts={latest} total={blogs.length} />

      {faqs.length > 0 && (
        <section id="faq" className="py-12 sm:py-16">
          <div className="shell">
            <SectionHeading title="Questions," accent="answered." />
            <Faq faqs={faqs} />
          </div>
        </section>
      )}

      <section id="contact" className="py-12 sm:py-16">
        <div className="shell">
          <SectionHeading title="Let's build" accent="something great." />
          <Contact site={site} />
        </div>
      </section>
    </>
  );
}
