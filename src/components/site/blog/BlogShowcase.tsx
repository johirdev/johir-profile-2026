import type { BlogPost } from "@/content/schema";
import HorizontalShowcase from "../showcase/HorizontalShowcase";
import BlogShowcaseCard from "./BlogShowcaseCard";

const MAX = 8;

/** Home "Writing": pinned left-to-right article row (see HorizontalShowcase). */
export default function BlogShowcase({ posts, total }: { posts: BlogPost[]; total: number }) {
  const topics = new Set(posts.flatMap((p) => p.tags?.slice(0, 1) ?? [])).size;
  const meta = `${total} articles · ${topics} topics`;

  return (
    <HorizontalShowcase
      id="blog"
      words={[
        { text: "Notes" },
        { text: "from" },
        { text: "the" },
        { text: "engineering", cls: "font-light italic text-soft", br: true },
        { text: "desk.", cls: "text-gradient" },
      ]}
      meta={meta}
      viewAll={{ href: "/blog", label: "View all articles" }}
      items={posts.slice(0, MAX).map((p, i) => ({ key: p._id, node: <BlogShowcaseCard post={p} index={i} priority={i < 2} /> }))}
      end={{
        kicker: meta,
        title: (
          <>
            Read every <span className="font-light italic">article</span>
          </>
        ),
        sub: "AI, Next.js, Go and automation — practical notes.",
      }}
    />
  );
}
