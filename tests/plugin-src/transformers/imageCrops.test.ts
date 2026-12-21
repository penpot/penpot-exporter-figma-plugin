import { afterEach, expect, it, vi } from 'vitest';

import { cropGeometry } from '@common/imageCrop';

import { clearAllState, images } from '@plugin/libraries';
import { translateImageFill } from '@plugin/translators/fills/translateImageFill';

afterEach(() => {
  clearAllState();
  vi.unstubAllGlobals();
});

it('distinguishes crops of one source without fetching it twice', () => {
  vi.stubGlobal('figma', { getImageByHash: vi.fn() });
  const paint = {
    type: 'IMAGE',
    imageHash: 'source',
    scaleMode: 'CROP',
    visible: true,
    opacity: 1,
    imageTransform: [
      [0.5, 0, 0.2],
      [0, 0.25, 0.4]
    ]
  } as ImagePaint;
  const first = translateImageFill(paint);
  expect(first).not.toEqual(translateImageFill({ ...paint, scaleMode: 'FILL' }));
  expect(first).not.toEqual(
    translateImageFill({
      ...paint,
      imageTransform: [
        [0.5, 0, 0],
        [0, 0.25, 0]
      ]
    })
  );
  expect(first).toEqual(translateImageFill(paint));
  expect(images.size).toBe(1);
  expect(figma.getImageByHash).toHaveBeenCalledTimes(1);
});

it('maps the cropped rectangle into the entire output', () => {
  const g = cropGeometry(
    [
      [0.5, 0, 0.25],
      [0, 0.25, 0.5]
    ],
    400,
    400
  );
  expect([g.width, g.height]).toEqual([200, 100]);
  expect(g.matrix.map(n => n || 0)).toEqual([1, 0, 0, 1, -100, -200]);
});
it('handles a quarter turn on a non-square image', () => {
  const g = cropGeometry(
    [
      [0, 1, 0],
      [-1, 0, 1]
    ],
    400,
    200
  );
  expect([g.width, g.height]).toEqual([200, 400]);
  expect(g.matrix.map(n => n || 0)).toEqual([0, 1, -1, 0, 200, 0]);
});
it('limits the canvas when the image occupies a tiny part of the layer', () => {
  const g = cropGeometry(
    [
      [100, 0, -1],
      [0, 100, -1]
    ],
    4000,
    4000
  );
  expect(g.width * g.height).toBeLessThanOrEqual(16777216);
});

it('shares fitted images only when their destination proportions match', () => {
  vi.stubGlobal('figma', { getImageByHash: vi.fn() });
  const paint = {
    type: 'IMAGE',
    imageHash: 'source',
    scaleMode: 'FIT',
    visible: true,
    opacity: 1
  } as ImagePaint;
  const square = translateImageFill(paint, 1);
  expect(translateImageFill(paint, 1)).toEqual(square);
  expect(translateImageFill(paint, 2)).not.toEqual(square);
  expect(translateImageFill({ ...paint, scaleMode: 'FILL' }, 1)).not.toEqual(square);
  expect(images.size).toBe(1);
});
