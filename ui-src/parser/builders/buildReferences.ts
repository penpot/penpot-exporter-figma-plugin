import { v4 } from 'uuid';

import type { PenpotContext } from '@ui/lib/types/penpotContext';
import type { FrameReference } from '@ui/types';

export const buildReferences = async (
  context: PenpotContext,
  references: FrameReference[]
): Promise<void> => {
  context.addPage({ name: 'Figma references' });
  let x = 0;
  for (const { name, width, height, png } of references) {
    // Keep Figma's original pixels instead of passing through lossy WebP compression.
    const media = await context.addFileMedia(
      { name, width: Math.round(width), height: Math.round(height) },
      new Blob([png], { type: 'image/png' })
    );
    context.addBoard({
      id: v4(),
      name,
      x,
      y: 0,
      width,
      height,
      fills: [
        { fillImage: { ...context.getMediaAsImage(media), keepAspectRatio: true }, fillOpacity: 1 }
      ]
    });
    context.closeBoard();
    x += width + 64;
  }
  context.closePage();
};
