import { ArrowUpRight, Check, ChevronDown, MapPin } from "lucide-react";
import type { StoryStep } from "@/content/aboutStory";
import SmartImage from "@/components/ui/SmartImage";
import { TechIcon, iconLabel } from "@/lib/icons";

/**
 * Wraps the first number in `text` so the reveal can count it up.
 * `3+ years` → <span data-count="3">3</span>+ years; `GPA 3.48 / 4.00` → counts 3.48.
 */
function Counted({ text }: { text: string }) {
  const m = /(\d+(?:\.\d+)?)/.exec(text);
  if (!m) return <>{text}</>;
  const decimals = m[1].split(".")[1]?.length ?? 0;
  return (
    <>
      {text.slice(0, m.index)}
      <span data-count={m[1]} data-decimals={decimals} className="tabular-nums">
        {m[1]}
      </span>
      {text.slice(m.index + m[1].length)}
    </>
  );
}

const body = "text-pretty text-[15px] leading-[1.85] text-soft sm:text-base lg:text-[17px]";
const heading = "text-gradient text-balance text-2xl font-bold leading-[1.2] tracking-tight sm:text-[28px]";

/** Intro paragraphs: the "N+ years" figure is highlighted and counts up. */
function IntroText({ text }: { text: string }) {
  return (
    <div className="space-y-4">
      {text.split(/\n\s*\n/).map((p, i) => {
        const m = /\d+\+\s*years?/i.exec(p);
        return (
          <p key={i} data-reveal className={body}>
            {m ? (
              <>
                {p.slice(0, m.index)}
                <strong className="text-gradient font-bold">
                  <Counted text={m[0]} />
                </strong>
                {p.slice(m.index + m[0].length)}
              </>
            ) : (
              p
            )}
          </p>
        );
      })}
    </div>
  );
}

/** One About part as plain, airy text — gradient headings, no boxes. */
export default function StepPanel({ step }: { step: StoryStep }) {
  const e = step.experience;

  return (
    <div>
      {e ? (
        <div className="rounded-3xl border border-[rgb(var(--line)/0.1)] bg-[linear-gradient(160deg,rgb(var(--card)/0.9),rgb(var(--card)/0.5))] p-6 transition-colors duration-300 hover:border-[rgb(var(--accent)/0.35)] sm:p-8">
          <div data-reveal className="flex items-center gap-4">
            {e.logo && (
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-white">
                <SmartImage src={e.logo} alt="" fill sizes="44px" className="object-contain p-1.5" />
              </span>
            )}
            <div className="min-w-0">
              <h3 className={heading}>{e.role}</h3>
              <p className="mt-1 text-sm text-soft">
                {e.url ? (
                  <a href={e.url} target="_blank" rel="noopener noreferrer" className="font-medium text-fg underline-offset-4 hover:text-accent-ink hover:underline">
                    {e.company}
                  </a>
                ) : (
                  <span className="font-medium text-fg">{e.company}</span>
                )}
              </p>
            </div>
          </div>

          <p data-reveal className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tracking-wide text-muted">
            {e.current && <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-accent" aria-hidden />}
            {e.period && <span className="text-accent-ink">{e.period}</span>}
            {e.workType && <span>· {e.workType}</span>}
            {e.location && (
              <span className="inline-flex items-center gap-1">
                · <MapPin className="h-3 w-3" aria-hidden /> {e.location}
              </span>
            )}
          </p>

          {e.summary && <p data-reveal className={`mt-4 ${body}`}>{e.summary}</p>}

          {!!e.stack?.length && (
            <ul data-reveal className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-label="Tech used">
              {e.stack.map((k) => (
                <li key={k} className="inline-flex items-center gap-1.5 text-sm text-soft">
                  <TechIcon name={k} className="h-4 w-4" />
                  {iconLabel(k)}
                </li>
              ))}
            </ul>
          )}

          {(!!e.highlights?.length || !!e.links?.length) && (
            <details data-reveal className="group/hl mt-5">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold text-accent-ink hover:underline hover:underline-offset-4 [&::-webkit-details-marker]:hidden">
                Key contributions{e.links?.length ? " & work" : ""}
                <ChevronDown className="h-4 w-4 transition group-open/hl:rotate-180" aria-hidden />
              </summary>
              <div className="pt-4">
                {!!e.highlights?.length && (
                  <ul className="space-y-2.5">
                    {e.highlights.map((h) => (
                      <li key={h} className="flex gap-3 text-sm leading-relaxed text-soft">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
                {!!e.links?.length && (
                  <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                    {e.links.map((l) =>
                      l.url ? (
                        <a key={l.name} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-soft hover:text-accent-ink">
                          {l.name} <ArrowUpRight className="h-3 w-3" aria-hidden />
                        </a>
                      ) : (
                        <span key={l.name} className="text-soft">
                          {l.name}
                        </span>
                      ),
                    )}
                  </p>
                )}
              </div>
            </details>
          )}
        </div>
      ) : (
        <h3 data-reveal className={heading}>
          {step.title}
        </h3>
      )}

      {step.kind === "intro" && step.text && (
        <div className="mt-4">
          <IntroText text={step.text} />
        </div>
      )}

      {step.kind === "facts" && !!step.facts?.length && (
        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {step.facts.map((f) => (
            <li key={f.label} data-reveal>
              <div className="h-full rounded-2xl border border-[rgb(var(--line)/0.1)] bg-card/70 p-4 transition-colors duration-300 hover:border-[rgb(var(--accent)/0.35)] sm:p-5">
                <p className="text-gradient font-mono text-[11px] font-semibold uppercase tracking-[0.2em]">{f.label}</p>
                <p className="mt-1.5 text-base font-medium leading-snug text-fg">{f.value}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {step.kind === "education" && !!step.education?.length && (
        <ol className="mt-6 space-y-3">
          {step.education.map((ed) => (
            <li key={ed._id} data-reveal>
              <div className="rounded-2xl border border-[rgb(var(--line)/0.1)] bg-card/70 p-4 transition-colors duration-300 hover:border-[rgb(var(--accent)/0.35)] sm:p-5">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <span className="text-lg font-semibold leading-snug text-fg">{ed.degree}</span>
                  {ed.result && (
                    <span className="text-gradient font-mono text-sm font-bold">
                      <Counted text={ed.result} />
                    </span>
                  )}
                </p>
                {ed.subject && <p className="mt-0.5 text-sm text-soft">{ed.subject}</p>}
                <p className="mt-0.5 text-sm text-muted">
                  {ed.institution}
                  {ed.period && <span className="font-mono"> · {ed.period}</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
