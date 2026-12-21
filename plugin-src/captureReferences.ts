import { ExpectedUserError } from '@plugin/utils/expectedUserError';

import type { FrameReference } from '@ui/types';

// Bound the decoded size of the extra images sent to the plugin UI.
const MAX_PIXELS = 16_000_000;

export const captureReferences = async (
  selection: readonly SceneNode[]
): Promise<FrameReference[]> => {
  if (!selection.length || selection.some(node => node.type !== 'FRAME' || !node.visible)) {
    throw new ExpectedUserError(
      'Select visible frames for the reference page or turn off PNG references.'
    );
  }

  const frames = selection.map(node => {
    const bounds = node.absoluteBoundingBox;
    if (
      !bounds ||
      bounds.width < 1 ||
      bounds.height < 1 ||
      bounds.width > 4096 ||
      bounds.height > 4096
    ) {
      throw new ExpectedUserError('Select frames between 1 and 4096 pixels on each side.');
    }
    return { node, width: bounds.width, height: bounds.height };
  });

  const pixels = frames.reduce(
    (total, frame) => total + Math.ceil(frame.width) * Math.ceil(frame.height),
    0
  );
  if (pixels > MAX_PIXELS)
    throw new ExpectedUserError('Select fewer frames for the reference page.');

  const references: FrameReference[] = [];
  for (const { node, width, height } of frames) {
    const png = await node.exportAsync({ format: 'PNG', useAbsoluteBounds: true });
    references.push({ name: node.name, width, height, png: new Uint8Array(png) });
  }
  return references;
};
