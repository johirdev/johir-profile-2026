"use client";

import type { StoryImage } from "@/content/aboutStory";
import SmartImage from "@/components/ui/SmartImage";
import { scheduleRefresh } from "@/lib/gsap";

/** A cover-fitted story image with its blur placeholder; re-measures ScrollTrigger once loaded. */
export default function StoryPicture({ image, sizes, className = "" }: { image: StoryImage; sizes: string; className?: string }) {
  return (
    <SmartImage
      src={image.url}
      alt={image.alt}
      fill
      sizes={sizes}
      placeholder={image.blur ? "blur" : "empty"}
      blurDataURL={image.blur}
      onLoad={scheduleRefresh}
      className={`object-cover ${className}`}
    />
  );
}
