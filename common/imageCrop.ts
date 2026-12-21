// Figma maps normalized layer coordinates to normalized source coordinates.
export type ImageCrop = readonly [
  readonly [number, number, number],
  readonly [number, number, number]
];
export type ImagePlacement = ImageCrop | { aspect: number; crop?: ImageCrop };
export type ImageVariants = Record<string, ImagePlacement | null>;

// Pad a fitted image with transparent pixels so a covering renderer keeps its full extent.
function fitCrop(aspect: number, sourceAspect: number): ImageCrop {
  const x = Math.max(1, aspect / sourceAspect);
  const y = Math.max(1, sourceAspect / aspect);
  return [
    [x, 0, (1 - x) / 2],
    [0, y, (1 - y) / 2]
  ];
}

export function cropGeometry(
  placement: ImagePlacement,
  sourceWidth: number,
  sourceHeight: number
): { width: number; height: number; matrix: [number, number, number, number, number, number] } {
  const aspect = 'aspect' in placement ? placement.aspect : undefined;
  const [[a, b, x], [c, d, y]] =
    'aspect' in placement
      ? (placement.crop ?? fitCrop(placement.aspect, sourceWidth / sourceHeight))
      : placement;
  const det = a * d - b * c;
  let w = Math.hypot(a * sourceWidth, c * sourceHeight);
  let h = Math.hypot(b * sourceWidth, d * sourceHeight);
  // Match the destination aspect before Penpot applies its own image scaling.
  if (aspect) {
    w = Math.max(w, h * aspect);
    h = w / aspect;
  }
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
