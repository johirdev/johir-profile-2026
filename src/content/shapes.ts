/**
 * Frame shapes for the About image frame. Every shape is a clip-path
 * polygon with the SAME number of points, sampled at the same angles from
 * the centre, so GSAP can morph any shape into any other smoothly.
 *
 * Geometry is worked out in "width units" on a 1 × 1.25 box (the 4:5 frame),
 * then converted to percentages, so circles stay round and polygons regular.
 */

export const SHAPES = ["box", "arch", "circle", "hexagon", "triangle", "diamond", "blob"] as const;
export type ShapeKey = (typeof SHAPES)[number];
export type ShapeChoice = ShapeKey | "auto";

export const SHAPE_LABELS: Record<ShapeChoice, string> = {
  auto: "Auto",
  box: "Box",
  arch: "Arch",
  circle: "Circle",
  hexagon: "Hexagon",
  triangle: "Triangle",
  diamond: "Diamond",
  blob: "Blob",
};

/** Order used when an image's shape is "auto". */
const AUTO_ORDER: ShapeKey[] = ["box", "arch", "circle", "hexagon", "triangle", "blob", "diamond"];

const N = 64; // points per shape
const H = 1.25; // frame height in width units (4:5)

/** Regular polygon radius at angle t (radius R, first vertex at angle phi). */
function polyR(t: number, sides: number, R: number, phi: number) {
  const seg = (2 * Math.PI) / sides;
  const a = ((((t - phi) % seg) + seg) % seg) - seg / 2;
  return (R * Math.cos(Math.PI / sides)) / Math.cos(a);
}

/** Point (x, y) in width units for `shape` at angle t (t = -π/2 is straight up, clockwise). */
function point(shape: ShapeKey, t: number): [number, number] {
  const c = Math.cos(t);
  const s = Math.sin(t);
  switch (shape) {
    case "box": {
      // Super-ellipse filling the frame: a softly rounded rectangle.
      const p = 9;
      const r = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), -1 / p);
      return [0.5 + 0.5 * r * c, H / 2 + (H / 2) * r * s];
    }
    case "arch": {
      // Semicircle on top, straight sides and floor below, all rays from (0.5, 0.5).
      if (s < 0) return [0.5 + 0.5 * c, 0.5 + 0.5 * s];
      const r = Math.min(0.5 / Math.max(Math.abs(c), 1e-6), (H - 0.5) / Math.max(s, 1e-6));
      return [0.5 + r * c, 0.5 + r * s];
    }
    case "circle":
      return [0.5 + 0.49 * c, H / 2 + 0.49 * s];
    case "hexagon": {
      const r = polyR(t, 6, 0.56, -Math.PI / 2);
      return [0.5 + r * c, H / 2 + r * s];
    }
    case "triangle": {
      const cy = 0.78;
      const r = polyR(t, 3, 0.6, -Math.PI / 2);
      return [0.5 + r * c, cy + r * s];
    }
    case "diamond": {
      const r = polyR(t, 4, 1, -Math.PI / 2);
      return [0.5 + 0.5 * r * c, H / 2 + 0.62 * r * s];
    }
    case "blob": {
      const r = 0.44 + 0.045 * Math.sin(3 * t + 0.6) + 0.03 * Math.cos(5 * t + 1.2);
      return [0.5 + r * c, H / 2 + r * 1.18 * s];
    }
  }
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/**
 * clip-path polygon for a shape. `scale` < 1 shrinks it toward the centre
 * (used for the opening reveal).
 */
export function shapePolygon(shape: ShapeKey, scale = 1): string {
  const pts: string[] = [];
  for (let k = 0; k < N; k++) {
    const t = -Math.PI / 2 + (2 * Math.PI * k) / N;
    const [x, y] = point(shape, t);
    const px = 50 + (x * 100 - 50) * scale;
    const py = 50 + ((y / H) * 100 - 50) * scale;
    pts.push(`${clamp(px).toFixed(2)}% ${clamp(py).toFixed(2)}%`);
  }
  return `polygon(${pts.join(", ")})`;
}

/** The shape an image actually uses: its own choice, or the auto sequence by position. */
export function resolveShape(choice: string | undefined, index: number): ShapeKey {
  return choice && choice !== "auto" && (SHAPES as readonly string[]).includes(choice) ? (choice as ShapeKey) : AUTO_ORDER[index % AUTO_ORDER.length];
}
