"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ExternalLink, ImageIcon, ImagePlus, Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { AboutStoryDoc, StoryImage } from "@/content/aboutStory";
import SmartImage from "@/components/ui/SmartImage";
import { SHAPES, SHAPE_LABELS, type ShapeChoice, resolveShape, shapePolygon } from "@/content/shapes";
import { api } from "../api";
import CropDialog, { type FrameShape, type UploadedImage } from "./CropDialog";

interface Meta {
  steps: { id: string; label: string; eyebrow: string; kind: string }[];
  journey: { id: string; year: string; title: string }[];
  portrait: string | null;
  doc: AboutStoryDoc;
}

/** What an upload is for: a frame image (new or replacing index), or a timeline card. */
type Target = { type: "gallery"; index: number | null; label: string } | { type: "journey"; id: string; label: string };

const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,image/avif";
const MAX_BYTES = 15 * 1024 * 1024;
const MAX_GALLERY = 8;

/* ───────────────────────── Slot card ───────────────────────── */

function Slot({
  title,
  subtitle,
  shape,
  image,
  note,
  busy,
  onPick,
  onRemove,
  onAlt,
  extra,
  shapeChoice,
  clip,
  onShape,
}: {
  title: string;
  subtitle: string;
  shape: FrameShape;
  image: StoryImage | null;
  note?: string;
  busy: boolean;
  onPick: (file: File) => void;
  onRemove?: () => void;
  onAlt?: (alt: string) => void;
  extra?: React.ReactNode;
  /** Frame images only: chosen shape, its resolved polygon, and the setter. */
  shapeChoice?: ShapeChoice;
  clip?: string;
  onShape?: (shape: ShapeChoice) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState(image?.alt ?? "");
  const [prevAlt, setPrevAlt] = useState(image?.alt ?? "");
  // Re-sync the field when the saved alt changes (e.g. after a replace).
  if ((image?.alt ?? "") !== prevAlt) {
    setPrevAlt(image?.alt ?? "");
    setAlt(image?.alt ?? "");
  }

  return (
    <li className="panel flex flex-col overflow-hidden">
      <div className={`relative overflow-hidden border-b bg-elev ${shape === "story" ? "aspect-[4/5]" : "aspect-video"}`}>
        {image ? (
          <div className="absolute inset-0 transition-[clip-path] duration-700" style={clip ? { clipPath: clip } : undefined}>
            <SmartImage src={image.url} alt={image.alt} fill sizes="320px" className="object-cover" placeholder={image.blur ? "blur" : "empty"} blurDataURL={image.blur} />
          </div>
        ) : (
          <div className="media-ph relative grid h-full w-full place-items-center">
            <div className="absolute inset-3 rounded-xl border border-dashed border-[rgb(var(--line)/0.18)]" />
            <span className="relative flex flex-col items-center gap-2 text-xs text-muted">
              <ImageIcon className="h-5 w-5 text-accent" aria-hidden /> Empty
            </span>
          </div>
        )}
        {note && <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-medium text-white">{note}</span>}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate font-semibold">{title}</p>
            <p className="truncate text-xs text-muted">{subtitle}</p>
          </div>
          {extra}
        </div>

        {image && onShape && (
          <label className="block">
            <span className="label">Shape</span>
            <select className="field !py-2" value={shapeChoice ?? "auto"} disabled={busy} onChange={(e) => onShape(e.target.value as ShapeChoice)}>
              {(["auto", ...SHAPES] as ShapeChoice[]).map((k) => (
                <option key={k} value={k}>
                  {SHAPE_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
        )}

        {image && onAlt && (
          <label className="block">
            <span className="label">Alt text</span>
            <input
              className="field !py-2"
              value={alt}
              maxLength={200}
              disabled={busy}
              onChange={(e) => setAlt(e.target.value)}
              onBlur={() => alt.trim() !== image.alt && onAlt(alt.trim())}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
              placeholder="Describe the image for screen readers"
            />
          </label>
        )}

        <div className="mt-auto flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) onPick(f);
            }}
          />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-ghost flex-1 !px-3 !py-2 text-xs">
            {image ? <RefreshCw className="h-3.5 w-3.5" /> : <ImagePlus className="h-3.5 w-3.5" />}
            {image ? "Replace" : "Upload"}
          </button>
          {onRemove && (
            <button type="button" disabled={busy} onClick={onRemove} className="btn-ghost !px-3 !py-2 text-xs hover:!border-red-500/50 hover:text-red-400">
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/* ───────────────────────── Manager ───────────────────────── */

export default function AboutMediaManager() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [doc, setDoc] = useState<AboutStoryDoc>({ gallery: [], steps: [], journey: {} });
  const [busy, setBusy] = useState(false);
  const [crop, setCrop] = useState<{ file: File; target: Target } | null>(null);
  const addInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api<Meta>("/api/about-story")
      .then((m) => {
        setMeta(m);
        setDoc({ ...m.doc, gallery: m.doc.gallery ?? [], steps: m.doc.steps ?? [], journey: m.doc.journey ?? {} });
      })
      .catch((e) => toast.error(e.message));
  }, []);

  /** Content blocks in saved order; new ones keep their natural order at the end. */
  const steps = useMemo(() => {
    if (!meta) return [];
    const pos = new Map(doc.steps.map((s, i) => [s.id, i]));
    return [...meta.steps].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9) || meta.steps.indexOf(a) - meta.steps.indexOf(b));
  }, [meta, doc]);

  /** Persist; the server validates, cleans up orphaned uploads and revalidates the site. */
  const persist = async (patch: Partial<AboutStoryDoc>, message: string) => {
    setBusy(true);
    try {
      const next: AboutStoryDoc = { ...doc, steps: doc.steps.map(({ id }) => ({ id })), ...patch };
      setDoc(await api<AboutStoryDoc>("/api/about-story", { method: "PUT", body: next }));
      toast.success(message);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const pick = (file: File, target: Target) => {
    if (!ACCEPT.split(",").includes(file.type)) return toast.error("Use a PNG, JPG, WEBP, GIF or AVIF image");
    if (file.size > MAX_BYTES) return toast.error("That file is over 15 MB");
    setCrop({ file, target });
  };

  const onUploaded = async (up: UploadedImage) => {
    if (!crop) return;
    const { target } = crop;
    if (target.type === "gallery") {
      const gallery = [...doc.gallery];
      if (target.index === null) gallery.push({ ...up, alt: "Johirul Islam Rasel — software engineer" });
      else gallery[target.index] = { ...up, alt: gallery[target.index]?.alt || "Johirul Islam Rasel — software engineer" };
      await persist({ gallery }, "Frame image saved — the About section is updated");
    } else {
      const prev = doc.journey[target.id];
      await persist({ journey: { ...doc.journey, [target.id]: { ...up, alt: prev?.alt || target.label } } }, "Timeline image saved");
    }
  };

  const moveGallery = (i: number, dir: -1 | 1) => {
    const g = [...doc.gallery];
    const j = i + dir;
    if (j < 0 || j >= g.length) return;
    [g[i], g[j]] = [g[j], g[i]];
    persist({ gallery: g }, "Image order saved");
  };

  const moveStep = (i: number, dir: -1 | 1) => {
    const order = steps.map((s) => s.id);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    persist({ steps: order.map((id) => ({ id })) }, "Content order saved");
  };

  if (!meta) return <Loader2 className="mx-auto mt-24 h-6 w-6 animate-spin text-muted" />;

  const usingPortrait = !doc.gallery.length && !!meta.portrait;

  return (
    <div className="mx-auto max-w-6xl">
      <div className="sticky top-16 z-20 -mx-4 mb-6 flex items-center gap-3 border-b bg-bg/85 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight">About story media</h1>
          <p className="truncate text-xs text-muted">Frame images, timeline images and content order. Text is edited under About me, Experience and Education.</p>
        </div>
        {busy && <Loader2 className="h-4 w-4 animate-spin text-muted" aria-label="Saving" />}
        <a href="/#about" target="_blank" rel="noopener" className="btn-ghost !px-3 !py-2" aria-label="Preview the About section">
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>

      <p className="mb-6 rounded-xl border bg-card px-4 py-3 text-sm text-soft">
        The left frame stays in place while the content scrolls; its images swap evenly over the section — 2 or 3 works best. With no images the frame shows
        your About portrait. Need photos? Free sources like{" "}
        <a href="https://unsplash.com" target="_blank" rel="noopener noreferrer" className="font-medium text-accent-ink underline underline-offset-4">
          Unsplash
        </a>{" "}
        work well: download and upload here (images are never hot-linked).
      </p>

      {/* ── Frame gallery ── */}
      <section aria-labelledby="gallery-h">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="gallery-h" className="font-mono text-xs uppercase tracking-[0.2em] text-muted">
            Frame images · {doc.gallery.length}/{MAX_GALLERY}
          </h2>
          <input
            ref={addInput}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) pick(f, { type: "gallery", index: null, label: `Frame image ${doc.gallery.length + 1}` });
            }}
          />
          <button type="button" disabled={busy || doc.gallery.length >= MAX_GALLERY} onClick={() => addInput.current?.click()} className="btn-accent !px-4 !py-2 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add image
          </button>
        </div>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {usingPortrait && (
            <Slot
              title="About portrait"
              subtitle="Shown until you add frame images"
              shape="story"
              image={{ url: meta.portrait!, alt: "Portrait" }}
              note="Fallback"
              busy={busy}
              onPick={(f) => pick(f, { type: "gallery", index: null, label: "Frame image 1" })}
            />
          )}
          {doc.gallery.map((img, i) => (
            <Slot
              key={img.url}
              title={`Image ${String(i + 1).padStart(2, "0")}`}
              subtitle={i === 0 ? "Shown first" : `Appears at ~${Math.round((i / doc.gallery.length) * 100)}% of the section`}
              shape="story"
              image={img}
              busy={busy}
              onPick={(f) => pick(f, { type: "gallery", index: i, label: `Frame image ${i + 1}` })}
              onRemove={() => persist({ gallery: doc.gallery.filter((_, k) => k !== i) }, "Image removed")}
              onAlt={(alt) => persist({ gallery: doc.gallery.map((g, k) => (k === i ? { ...g, alt } : g)) }, "Alt text saved")}
              shapeChoice={img.shape ?? "auto"}
              clip={shapePolygon(resolveShape(img.shape, i))}
              onShape={(shape) => persist({ gallery: doc.gallery.map((g, k) => (k === i ? { ...g, shape } : g)) }, `Shape set to ${SHAPE_LABELS[shape]}`)}
              extra={
                <div className="flex shrink-0 gap-1">
                  <button type="button" disabled={busy || i === 0} onClick={() => moveGallery(i, -1)} className="btn-ghost !p-1.5" aria-label={`Move image ${i + 1} earlier`}>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" disabled={busy || i === doc.gallery.length - 1} onClick={() => moveGallery(i, 1)} className="btn-ghost !p-1.5" aria-label={`Move image ${i + 1} later`}>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              }
            />
          ))}
        </ol>
      </section>

      {/* ── Content order ── */}
      <section aria-labelledby="order-h" className="mt-12">
        <h2 id="order-h" className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Content order (right column)
        </h2>
        <ol className="panel divide-y">
          {steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 px-4 py-3">
              <span className="font-mono text-xs text-accent-ink">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {s.label} <span className="text-muted">· {s.eyebrow}</span>
              </span>
              <button type="button" disabled={busy || i === 0} onClick={() => moveStep(i, -1)} className="btn-ghost !p-1.5" aria-label={`Move ${s.label} up`}>
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button type="button" disabled={busy || i === steps.length - 1} onClick={() => moveStep(i, 1)} className="btn-ghost !p-1.5" aria-label={`Move ${s.label} down`}>
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Timeline images ── */}
      <section aria-labelledby="journey-h" className="mt-12">
        <h2 id="journey-h" className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          Year-by-year timeline · card images (optional)
        </h2>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {meta.journey.map((m) => {
            const image = doc.journey[m.id] ?? null;
            return (
              <Slot
                key={m.id}
                title={m.year}
                subtitle={m.title}
                shape="card"
                image={image}
                busy={busy}
                onPick={(f) => pick(f, { type: "journey", id: m.id, label: `${m.year} · ${m.title}` })}
                onRemove={image ? () => persist({ journey: { ...doc.journey, [m.id]: null } }, "Image removed") : undefined}
                onAlt={(alt) => image && persist({ journey: { ...doc.journey, [m.id]: { ...image, alt } } }, "Alt text saved")}
              />
            );
          })}
        </ol>
      </section>

      {crop && (
        <CropDialog
          file={crop.file}
          shape={crop.target.type === "gallery" ? "story" : "card"}
          title={crop.target.label}
          onClose={() => setCrop(null)}
          onUploaded={onUploaded}
        />
      )}
    </div>
  );
}
