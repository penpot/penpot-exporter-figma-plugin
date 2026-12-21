import { expect, it, vi } from 'vitest';

import { imageKey, saturationFilter } from '@common/imageSaturation';

import { imageVariants, images } from '@plugin/libraries';
import { translateImageFill } from '@plugin/translators/fills/translateImageFill';

vi.mock('@plugin/libraries', () => ({ imageVariants: new Map(), images: new Map() }));

it('keeps a separate asset for each saturation and reads the original image hash', () => {
  const getImageByHash = vi.fn();
  vi.stubGlobal('figma', { getImageByHash });
  try {
    const fill = {
      type: 'IMAGE',
      imageHash: 'photo',
      visible: true,
      opacity: 0.8,
      scaleMode: 'FILL'
    } as ImagePaint;
    for (const saturation of [0, -0.28, -0.28, 0.25]) {
      expect(translateImageFill({ ...fill, filters: { saturation } })).toEqual({
        fillImage: { imageHash: imageKey('photo', saturation) },
        fillOpacity: 0.8
      });
    }
    expect(images.size).toBe(1);
    expect(Object.keys(imageVariants.get('photo') ?? {})).toHaveLength(3);
    expect(getImageByHash.mock.calls).toEqual([['photo']]);
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each([0, NaN, Infinity, undefined, 1.1, -2])(
  'ignores neutral or invalid saturation %s',
  value => {
    expect(imageKey('photo', value)).toBe('photo');
    expect(saturationFilter('photo')).toBeUndefined();
  }
);

it.each([
  [-1, 'saturate(0)'],
  [-0.28, 'saturate(0.72)'],
  [1, 'saturate(2)']
])('converts saturation %s to a canvas filter', (value, expected) => {
  expect(saturationFilter(imageKey('photo', value))).toBe(expected);
});
