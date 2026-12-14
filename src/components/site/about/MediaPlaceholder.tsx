import { ImageIcon } from "lucide-react";

/** Shown wherever a step has no image: same size and radius, never a broken <img>. */
export default function MediaPlaceholder({ label, index, className = "" }: { label: string; index?: number; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`${label} — image coming soon`}
      className={`media-ph relative grid h-full w-full place-items-center overflow-hidden rounded-[inherit] bg-[radial-gradient(120%_80%_at_50%_0%,rgb(var(--accent)/0.10),transparent_60%)] bg-card ${className}`}
    >
      <div className="pointer-events-none absolute inset-3 rounded-2xl border border-dashed border-[rgb(var(--line)/0.16)]" />
      <div className="grid-bg pointer-events-none absolute inset-0 opacity-40 mask-fade-b" />
      <div className="relative flex flex-col items-center gap-3 px-6 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-2xl border bg-elev text-accent">
          <ImageIcon className="h-5 w-5" aria-hidden />
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
          {index !== undefined && <span className="text-accent-ink">{String(index + 1).padStart(2, "0")} · </span>}
          {label}
        </span>
      </div>
    </div>
  );
}
