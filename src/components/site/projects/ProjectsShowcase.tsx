import type { Project } from "@/content/schema";
import ProjectsCoverflow from "./ProjectsCoverflow";

const MAX = 8;

/** Home "Selected work": 3D glass coverflow slider (see ProjectsCoverflow). */
export default function ProjectsShowcase({ projects }: { projects: Project[] }) {
  return (
    <ProjectsCoverflow
      words={[
        { text: "Products" },
        { text: "I've" },
        { text: "designed,", cls: "font-light italic text-soft" },
        { text: "built", cls: "font-light italic text-soft", br: true },
        { text: "and" },
        { text: "shipped.", cls: "text-gradient" },
      ]}
      meta=""
      controls={false}
      viewAll={{ href: "/projects", label: "View all projects" }}
      projects={projects.slice(0, MAX)}
    />
  );
}
