import Reveal from "./Reveal";

export default function SectionHeading({
  eyebrow,
  title,
  accent,
  intro,
  align = "center",
  index,
}: {
  /** Small label above the title (optional; the landing page omits it). */
  eyebrow?: string;
  title: string;
  /** Trailing words rendered in the accent gradient */
  accent?: string;
  intro?: string;
  align?: "center" | "left";
  index?: string;
}) {
  const center = align === "center";
  return (
    <Reveal className={`mb-8 flex flex-col gap-3 sm:mb-12 ${center ? "items-center text-center" : "items-start"}`}>
      {eyebrow && (
        <span className="eyebrow">
          {index && <span className="text-accent-ink">{index}</span>}
          {eyebrow}
        </span>
      )}
      <h2 className="max-w-3xl text-balance text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-tight">
        {title} {accent && <span className="text-gradient">{accent}</span>}
      </h2>
      {intro && <p className={`max-w-2xl text-pretty text-[15px] text-soft sm:text-base lg:text-[17px] ${center ? "" : ""}`}>{intro}</p>}
    </Reveal>
  );
}
