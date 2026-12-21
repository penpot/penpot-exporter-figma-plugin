import { afterEach, expect, it, vi } from 'vitest';

import { clearAllState } from '@plugin/libraries';
import { transformDocumentNode } from '@plugin/transformers/transformDocumentNode';
import { translateImageFill } from '@plugin/translators/fills/translateImageFill';

vi.mock('@plugin/processors', () => ({
  processTokens: vi.fn(),
  registerPaintStyles: vi.fn(),
  registerTextStyles: vi.fn(),
  processPages: vi.fn().mockResolvedValue([]),
  processAssets: vi.fn().mockResolvedValue([{}, {}])
}));
vi.mock('@plugin/transformers', () => ({ isSharedLibrary: false }));
afterEach(() => {
  clearAllState();
  vi.unstubAllGlobals();
});

it('sends the crop referenced by a Figma design fill to the asset builder', async () => {
  vi.stubGlobal('figma', { getImageByHash: vi.fn() });
  const imageTransform = [
    [0.5, 0, 0.2],
    [0, 0.25, 0.4]
  ] as const;
  const fill = translateImageFill({
    type: 'IMAGE',
    scaleMode: 'CROP',
    imageHash: 'photo',
    imageTransform
  } as ImagePaint);
  const document = await transformDocumentNode({ name: 'Test' } as DocumentNode, 'current');
  const image = fill?.fillImage;
  if (!image || !('imageHash' in image)) throw Error('Missing image');
  expect(document.imageVariants?.photo[image.imageHash]).toEqual(imageTransform);
});
