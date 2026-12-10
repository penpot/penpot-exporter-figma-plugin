---
'penpot-exporter': patch
---

Stop writing the `strokePerSide` flag on strokes with a different width per side; the four side widths are still exported, and Penpot 2.19+ derives the per-side mode from them. On self-hosted Penpot 2.18.x, these strokes still import with their four side widths, but the canvas and Inspect show the uniform `strokeWidth` (the largest side) on every edge. Upgrading to 2.19 keeps the stored side widths, and from then on they are drawn per side.
