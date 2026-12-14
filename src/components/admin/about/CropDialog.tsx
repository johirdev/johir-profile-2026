"use client";

import { Loader2, RotateCcw, RotateCw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import Cropper, { type Area, type MediaSize } from "react-easy-crop";

export interface UploadedImage {
  url: string;
  blur?: string;
  w?: number;
  h?: number;
}

export type FrameShape = "story" | "card";

const PRESETS = [
  { key: "4:5", label: "4:5", value: 4 / 5 },
  { key: "1:1", label: "1:1", value: 1 },
  { key: "16:9", label: "16:9", value: 16 / 9 },
  { key: "free", label: "Original", value: null },
] as const;
type PresetKey = (typeof PRESETS)[number]["key"];

/** Renders the cropped (and rotated) area into a small data URL for the live preview. */
function renderPreview(img: HTMLImageElement, area: Area, rotation: number, maxW = 420) {
  const rad = (rotation * Math.PI) / 180;
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const bW = Math.abs(Math.cos(rad) * w) + Math.abs(Math.sin(rad) * h);
  const bH = Math.abs(Math.sin(rad) * w) + Math.abs(Math.cos(rad) * h);
  const scale = Math.min(1, maxW / area.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.scale(scale, scale);
  ctx.translate(-area.x, -area.y);
  ctx.translate(bW / 2, bH / 2);
  ctx.rotate(rad);
  ctx.drawImage(img, -w / 2, -h / 2);
  return canvas.toDataURL("image/jpeg", 0.82);
}

export default function CropDialog({
  file,
  shape,
  title,
  onClose,
  onUploaded,
}: {
  file: File;
  shape: FrameShape;
  title: string;
  onClose: () => void;
  onUploaded: (img: UploadedImage) => Promise<void> | void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const imgEl = useRef<HTMLImageElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [preset, setPreset] = useState<PresetKey>(shape === "story" ? "4:5" : "16:9");
  const [natural, setNatural] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgEl.current = img;
      setSrc(url);
    };
    img.onerror = () => setError("This file can't be read as an image.");
    img.src = url;
    dialog.current?.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const aspect = PRESETS.find((p) => p.key === preset)?.value ?? natural;

  const onComplete = useCallback(
    (_: Area, px: Area) => {
      setArea(px);
      if (imgEl.current) setPreview(renderPreview(imgEl.current, px, rotation));
    },
    [rotation],
  );

  const save = async () => {
    if (!area) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("crop", JSON.stringify({ x: area.x, y: area.y, width: area.width, height: area.height, rotation }));
      const res = await fetch("/api/about-story/upload", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; data?: UploadedImage; message?: string };
      if (res.status === 401) window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
      if (!res.ok || !json.ok || !json.data) throw new Error(json.message || "Upload failed");
      await onUploaded(json.data);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      aria-labelledby="crop-title"
      className="m-auto w-[min(100vw-1.5rem,980px)] max-w-none rounded-3xl border bg-card p-0 text-fg backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <h2 id="crop-title" className="truncate text-base font-semibold">
            Crop image · {title}
          </h2>
          <p className="text-xs text-muted">Saved as WebP, max 1600px wide, with a blur placeholder.</p>
        </div>
        <button type="button" onClick={onClose} disabled={busy} className="btn-ghost !p-2" aria-label="Close">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative h-[52vh] min-h-[280px] overflow-hidden rounded-2xl bg-black">
          {src ? (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={aspect}
              minZoom={1}
              maxZoom={5}
              zoomSpeed={0.15}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onRotationChange={setRotation}
              onCropComplete={onComplete}
              onMediaLoaded={(m: MediaSize) => setNatural(m.naturalWidth / m.naturalHeight)}
              showGrid
            />
          ) : (
            !error && <Loader2 className="absolute inset-0 m-auto h-6 w-6 animate-spin text-muted" />
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <span className="label">Live preview</span>
            <div
              className={`relative w-full overflow-hidden border bg-elev ${shape === "story" ? "mx-auto aspect-[4/5] max-w-[200px] rounded-[24px]" : "aspect-video rounded-xl"}`}
            >
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element -- local data-URL preview
                <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <span className="absolute inset-0 grid place-items-center text-xs text-muted">Move the image to preview</span>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-muted">{shape === "story" ? "As shown in the About frame (4:5)" : "As shown on the timeline card (16:9)"}</p>
          </div>

          <fieldset>
            <legend className="label">Aspect</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  aria-pressed={preset === p.key}
                  onClick={() => setPreset(p.key)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${preset === p.key ? "border-accent bg-accent/15 text-accent-ink" : "text-soft hover:border-accent/40"}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="block">
            <span className="label">Zoom · {zoom.toFixed(2)}×</span>
            <input type="range" min={1} max={5} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-[rgb(var(--accent))]" />
          </label>

          <div>
            <label htmlFor="crop-rotation" className="label">
              Rotate · {Math.round(rotation)}°
            </label>
            <div className="flex items-center gap-2">
              <button type="button" className="btn-ghost !p-2" aria-label="Rotate 90° left" onClick={() => setRotation((r) => (r - 90 < -180 ? r + 270 : r - 90))}>
                <RotateCcw className="h-4 w-4" />
              </button>
              <input
                id="crop-rotation"
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full accent-[rgb(var(--accent))]"
              />
              <button type="button" className="btn-ghost !p-2" aria-label="Rotate 90° right" onClick={() => setRotation((r) => (r + 90 > 180 ? r - 270 : r + 90))}>
                <RotateCw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="mt-auto flex gap-2">
            <button type="button" onClick={onClose} disabled={busy} className="btn-ghost flex-1 !py-2">
              Cancel
            </button>
            <button type="button" onClick={save} disabled={busy || !area} className="btn-accent flex-1 !py-2">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
