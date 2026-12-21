---
'penpot-exporter': patch
---

Fix text export failing with "Unknown list option" when a text node has paragraphs whose list formatting Figma's plugin API can't read (such as headings). Only those paragraphs lose list formatting and are exported as plain text; real lists in the same text node are kept.
