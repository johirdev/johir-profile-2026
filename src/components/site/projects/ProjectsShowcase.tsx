import type { Project } from "@/content/schema";
import HorizontalShowcase from "../showcase/HorizontalShowcase";
import ProjectCard from "./ProjectCard";

const MAX = 8;

/** Home "Selected work": pinned left-to-right project row (see HorizontalShowcase). */
export default function ProjectsShowcase({ projects }: { projects: Project[] }) {
  const categories = new Set(projects.map((p) => p.category)).size;
  const meta = `${projects.length} projects · ${categories} categories`;

  return (
    <HorizontalShowcase
      id="work"
      words={[
        { text: "Products" },
        { text: "I've" },
        { text: "designed,", cls: "font-light italic text-soft" },
        { text: "built", cls: "font-light italic text-soft", br: true },
        { text: "and" },
        { text: "shipped.", cls: "text-gradient" },
      ]}
      meta={meta}
      viewAll={{ href: "/projects", label: "View all projects" }}
      items={projects.slice(0, MAX).map((p, i) => ({ key: p._id, node: <ProjectCard project={p} index={i} priority={i < 2} /> }))}
      end={{
        kicker: meta,
        title: (
          <>
            See every <span className="font-light italic">project</span>
          </>
        ),
        sub: "Filter by category, stack and status.",
      }}
    />
  );
}
