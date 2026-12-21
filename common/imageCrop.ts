// Figma maps normalized layer coordinates to normalized source coordinates.
export type ImageCrop = readonly [
  readonly [number, number, number],
  readonly [number, number, number]
];
export type ImageVariants = Record<string, ImageCrop | null>;

export function cropGeometry(
  [[a, b, x], [c, d, y]]: ImageCrop,
  sourceWidth: number,
  sourceHeight: number
): { width: number; height: number; matrix: [number, number, number, number, number, number] } {
  const det = a * d - b * c;
  const w = Math.hypot(a * sourceWidth, c * sourceHeight);
  const h = Math.hypot(b * sourceWidth, d * sourceHeight);
  // Crops can extend far outside the source. Bound the decoded canvas allocation.
  const scale = Math.min(1, 8192 / Math.max(w, h), Math.sqrt(16777216 / (w * h)));
  const width = Math.max(1, Math.round(w * scale)),
    height = Math.max(1, Math.round(h * scale));
  const sx = width / det,
    sy = height / det;
  return {
    width,
    height,
    matrix: [
      (sx * d) / sourceWidth,
      (-sy * c) / sourceWidth,
      (-sx * b) / sourceHeight,
      (sy * a) / sourceHeight,
      sx * (b * y - d * x),
      sy * (c * x - a * y)
    ]
  };
}
