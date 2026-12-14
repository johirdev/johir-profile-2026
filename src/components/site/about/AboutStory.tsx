"use client";

import { Fragment, useRef, useState } from "react";
import type { StoryImage, StoryStep } from "@/content/aboutStory";
import { resolveShape, shapePolygon } from "@/content/shapes";
import { MOTION_MQ, ScrollTrigger, gsap, useGSAP } from "@/lib/gsap";
import MediaFrame from "./MediaFrame";
import StepPanel from "./StepPanel";
import StoryPicture from "./StoryPicture";

const DESKTOP_MQ = "(min-width: 1024px)";

/** Adds count-up tweens for every [data-count] inside `scope` to `tl` at `at`. */
function addCounts(tl: gsap.core.Timeline, scope: Element, at: number | string, duration: number) {
  scope.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
    const target = parseFloat(el.dataset.count ?? "0");
    const decimals = Number(el.dataset.decimals ?? 0);
    const o = { v: 0 };
    tl.to(o, { v: target, duration, ease: "power2.out", onUpdate: () => void (el.textContent = o.v.toFixed(decimals)) }, at);
  });
}

/** On mobile, extra frame images are spread evenly between the content blocks. */
function mobileImageSlots(blocks: number, images: number) {
  const slots = new Map<number, number[]>();
  for (let k = 1; k < images; k++) {
    const after = Math.min(blocks - 1, Math.max(0, Math.round((k * blocks) / images) - 1));
    slots.set(after, [...(slots.get(after) ?? []), k]);
  }
  return slots;
}

export default function AboutStory({ steps, images }: { steps: StoryStep[]; images: StoryImage[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const n = images.length;
  const shapes = images.map((img, i) => resolveShape(img.shape, i));

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add({ desktop: DESKTOP_MQ, motion: MOTION_MQ }, (ctx) => {
        const { desktop, motion } = ctx.conditions as Record<string, boolean>;
        const q = gsap.utils.selector(root);

        /* ── Content blocks reveal one by one as they enter ── */
        q<HTMLElement>("[data-block]").forEach((block) => {
          const tl = gsap.timeline({ scrollTrigger: { trigger: block, start: "top 85%", toggleActions: "play none none none" } });
          if (motion) tl.from(block.querySelectorAll("[data-reveal]"), { y: 30, autoAlpha: 0, filter: "blur(6px)", duration: 0.8, stagger: 0.08, ease: "power3.out" });
          else tl.from(block, { autoAlpha: 0, duration: 0.5 });
          addCounts(tl, block, 0.2, 1.1);
        });

        /* ── Mobile: inline images open with a clip-path reveal ── */
        if (!desktop) {
          if (motion) {
            q<HTMLElement>("[data-mimg]").forEach((el) =>
              gsap.fromTo(
                el,
                { clipPath: el.dataset.shapeFrom, autoAlpha: 0 },
                { clipPath: el.dataset.shape, autoAlpha: 1, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none none" } },
              ),
            );
          }
          return;
        }

        /* ── Desktop: sticky frame, image swaps as the content scrolls ── */
        const medias = q<HTMLElement>("[data-media]");
        const frame = q("[data-frame]")[0];
        const content = q("[data-content]")[0];

        if (motion && medias[0]) {
          // The frame grows out of its own shape while the first image settles.
          const intro = gsap.timeline({ scrollTrigger: { trigger: frame, start: "top 80%", toggleActions: "play none none none" } });
          intro.fromTo(frame, { clipPath: shapePolygon(shapes[0], 0.2) }, { clipPath: shapePolygon(shapes[0]), duration: 1.3, ease: "power3.out" });
          intro.fromTo(medias[0], { scale: 1.15 }, { scale: 1, duration: 1.3, ease: "power3.out" }, 0);
          // Gentle parallax drift inside the frame for the whole section.
          const imgs = q("[data-media-img]");
          if (imgs.length) gsap.fromTo(imgs, { yPercent: -4 }, { yPercent: 4, ease: "none", scrollTrigger: { trigger: content, start: "top bottom", end: "bottom top", scrub: true } });
        }
        if (medias.length < 2) return;

        gsap.set(medias.slice(1), { autoAlpha: 0 });
        let current = 0;
        let swap: gsap.core.Timeline | null = null;

        const show = (next: number) => {
          if (next === current) return;
          swap?.progress(1).kill();
          const prev = medias[current];
          const inc = medias[next];
          medias.forEach((m, i) => i !== current && i !== next && gsap.set(m, { autoAlpha: 0 }));
          current = next;
          setActive(next);

          swap = gsap.timeline();
          if (!motion) {
            swap.set(frame, { clipPath: inc.dataset.shape });
            swap.to(prev, { autoAlpha: 0, duration: 0.4 }, 0).fromTo(inc, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0);
            return;
          }
          // The frame morphs into the next image's shape; outgoing swells and dissolves, incoming settles in.
          swap.fromTo(prev, { scale: 1, filter: "blur(0px)" }, { scale: 1.08, autoAlpha: 0, filter: "blur(10px)", duration: 0.9, ease: "power1.in" }, 0);
          swap.fromTo(
            inc,
            { autoAlpha: 0, scale: 1.18, filter: "blur(8px)" },
            { autoAlpha: 1, scale: 1, filter: "blur(0px)", duration: 1.1, ease: "power3.out" },
            0,
          );
          swap.to(frame, { clipPath: inc.dataset.shape, duration: 1.2, ease: "power3.inOut" }, 0);
        };

        // The content column is split into equal parts, one per image.
        ScrollTrigger.create({
          trigger: content,
          start: "top 55%",
          end: "bottom 55%",
          onUpdate: (self) => show(Math.min(medias.length - 1, Math.floor(self.progress * medias.length))),
        });

        return () => {
          swap?.kill();
          setActive(0);
        };
      });

      return () => mm.revert();
    },
    { scope: root, dependencies: [n, steps.length, shapes.join()] },
  );

  const slots = mobileImageSlots(steps.length, n);

  return (
    <section id="about" ref={root} aria-labelledby="about-title" className="relative pt-12 sm:pt-16">
      <div className="shell">
        <h2 id="about-title" className="sr-only">
          About me
        </h2>

        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 xl:gap-20">
          {/* Left: sticky frame (on mobile it simply leads the section) */}
          <div className="lg:sticky lg:top-28">
            <MediaFrame images={images} shapes={shapes} active={active} />
          </div>

          {/* Right: all content, in natural reading flow */}
          <div data-content className="min-w-0">
            {steps.map((s, i) => (
              <Fragment key={s.id}>
                <article
                  id={`about-step-${s.id}`}
                  data-block
                  className="relative pb-12 last:pb-0 sm:pb-16"
                >
                  <StepPanel step={s} />
                </article>
                {slots.get(i)?.map((k) => (
                  <div
                    key={k}
                    data-mimg
                    data-shape={shapePolygon(shapes[k])}
                    data-shape-from={shapePolygon(shapes[k], 0.2)}
                    style={{ clipPath: shapePolygon(shapes[k]) }}
                    className="relative mx-auto mb-10 aspect-[4/5] w-full max-w-sm overflow-hidden bg-card lg:hidden"
                  >
                    <StoryPicture image={images[k]} sizes="384px" />
                  </div>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
