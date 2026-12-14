import type { Metadata } from "next";
import type { Project } from "@/content/schema";
import ProjectsGallery from "@/components/site/projects/ProjectsGallery";
import { pageMetadata } from "@/lib/seo";
import { listPublic } from "@/server/repo";

export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Projects — products designed, built and shipped",
  description: "Web apps, SaaS and e-commerce products built by Johirul Islam Rasel with Next.js, React, Node.js, Go and Laravel.",
  path: "/projects",
});

type Props = { searchParams: Promise<{ category?: string }> };

export default async function ProjectsIndex({ searchParams }: Props) {
  const [projects, { category }] = await Promise.all([listPublic<Project>("projects", 200), searchParams]);

  return (
    <div className="relative pb-24 pt-32 sm:pt-40">
      <div className="grid-bg pointer-events-none absolute inset-x-0 top-0 -z-10 h-[500px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div className="shell">
        <header className="mb-10 flex flex-col items-center gap-4 text-center sm:mb-12">
          <span className="eyebrow">Selected work</span>
          <h1 className="max-w-3xl text-balance text-[clamp(2rem,4vw,3rem)] font-bold leading-[1.08] tracking-tight">
            Products I&apos;ve <span className="font-light italic text-soft">designed,</span> <span className="font-light italic text-soft">built</span> and{" "}
            <span className="text-gradient">shipped.</span>
          </h1>
          <p className="max-w-2xl text-pretty text-base text-soft sm:text-lg">
            Real products for real users — each with the problem, the approach and the stack behind it.
          </p>
        </header>
        <ProjectsGallery projects={projects} initial={category} />
      </div>
    </div>
  );
}
