"use client";

import type { StoryImage } from "@/content/aboutStory";
import { type ShapeKey, shapePolygon } from "@/content/shapes";
import MediaPlaceholder from "./MediaPlaceholder";
import StoryPicture from "./StoryPicture";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The sticky image frame on the left. Each image has its own shape (box,
 * arch, circle, hexagon, triangle…); AboutStory morphs the frame's clip-path
 * from one shape to the next while the images swap inside it.
 */
export default function MediaFrame({ images, shapes, active }: { images: StoryImage[]; shapes: ShapeKey[]; active: number }) {
  const many = images.length > 1;
  return (
    <figure className="relative mx-auto w-full max-w-sm lg:w-[min(100%,58svh)] lg:max-w-none">
      <div
        data-frame
        style={{ clipPath: shapePolygon(shapes[0] ?? "box") }}
        className="relative aspect-[4/5] w-full overflow-hidden bg-card [transform:translateZ(0)]"
      >
        {images.length ? (
          <div className="absolute inset-0">
            {images.map((img, i) => (
              <div key={img.url + i} data-media={i} data-shape={shapePolygon(shapes[i])} className="story-media absolute inset-0 overflow-hidden" aria-hidden={i !== active}>
                <div data-media-img className="absolute inset-x-0 -inset-y-[6%]">
                  <StoryPicture image={img} sizes="(min-width: 1280px) 520px, (min-width: 1024px) 40vw, 384px" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <MediaPlaceholder label="About me" />
        )}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.3),transparent_35%)]" />
      </div>

      {many && (
        <figcaption className="relative mt-5 hidden items-center gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-muted lg:flex">
          <span className="tabular-nums" aria-live="polite" aria-atomic>
            <span className="text-accent-ink">{pad(active + 1)}</span> / {pad(images.length)}
          </span>
          <span aria-hidden className="flex flex-1 gap-1.5">
            {images.map((_, i) => (
              <span key={i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-[rgb(var(--line)/0.12)]">
                <span className={`bg-brand block h-full rounded-full transition-[width] duration-700 ease-out ${i <= active ? "w-full" : "w-0"}`} />
              </span>
            ))}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
