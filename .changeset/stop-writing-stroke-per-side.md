---
'penpot-exporter': patch
---

Stop writing the `strokePerSide` flag on strokes with a different width per side; the four side widths are still exported, and Penpot 2.19+ derives the per-side mode from them
