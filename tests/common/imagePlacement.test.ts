import { expect, it } from 'vitest';

import { cropGeometry } from '@common/imageCrop';

it('centers the full bitmap in a taller layer', () => {
  expect(cropGeometry({ aspect: 1 }, 200, 100)).toEqual({
    width: 200,
    height: 200,
    matrix: [1, -0, -0, 1, expect.closeTo(0), 50]
  });
});

it('centers the full bitmap in a wider layer', () => {
  expect(cropGeometry({ aspect: 2 }, 100, 100)).toEqual({
    width: 200,
    height: 100,
    matrix: [1, -0, -0, 1, 50, expect.closeTo(0)]
  });
});

it('keeps a nonuniform crop from being cropped a second time', () => {
  const g = cropGeometry(
    {
      aspect: 2,
      crop: [
        [1, 0, 0],
        [0, 0.25, 0.5]
      ]
    },
    400,
    400
  );
  expect([g.width, g.height]).toEqual([400, 200]);
  expect(g.matrix).toEqual([1, -0, -0, 2, 0, -400]);
});
