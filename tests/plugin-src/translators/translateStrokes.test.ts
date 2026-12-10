import { describe, expect, it } from 'vitest';

import { translateStrokes } from '@plugin/translators/translateStrokes';

const mixed = Symbol('mixed');
// @ts-expect-error - Mocking global figma object
global.figma = { mixed };

const SIDE_KEYS = ['strokeWidthTop', 'strokeWidthRight', 'strokeWidthBottom', 'strokeWidthLeft'];

const solidStroke = { type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 1, visible: true };

const createNode = (
  overrides: Record<string, unknown> = {}
): MinimalStrokesMixin & IndividualStrokesMixin =>
  ({
    strokes: [solidStroke],
    strokeWeight: 2,
    strokeTopWeight: 2,
    strokeRightWeight: 2,
    strokeBottomWeight: 2,
    strokeLeftWeight: 2,
    strokeAlign: 'INSIDE',
    dashPattern: [],
    ...overrides
  }) as unknown as MinimalStrokesMixin & IndividualStrokesMixin;

const createNodeWithoutSides = (overrides: Record<string, unknown> = {}): MinimalStrokesMixin =>
  ({
    strokes: [solidStroke],
    strokeWeight: 2,
    strokeAlign: 'INSIDE',
    dashPattern: [],
    ...overrides
  }) as unknown as MinimalStrokesMixin;

describe('translateStrokes', () => {
  it('should use a single width when every side is the same', () => {
    const [stroke] = translateStrokes(createNode());

    expect(stroke.strokeWidth).toBe(2);
    for (const key of SIDE_KEYS) {
      expect(stroke).not.toHaveProperty(key);
    }
    expect(stroke).not.toHaveProperty('strokePerSide');
  });

  it('should fall back to a uniform width when a mixed-weight node has no per-side properties', () => {
    const [stroke] = translateStrokes(createNodeWithoutSides({ strokeWeight: mixed }));

    expect(stroke.strokeWidth).toBe(1);
    for (const key of SIDE_KEYS) {
      expect(stroke).not.toHaveProperty(key);
    }
    expect(stroke).not.toHaveProperty('strokePerSide');
  });

  it.each([
    ['INSIDE', 'inner'],
    ['OUTSIDE', 'outer'],
    ['CENTER', 'center']
  ])(
    'should export the width of each side when they differ (%s stroke)',
    (strokeAlign, strokeAlignment) => {
      const [stroke] = translateStrokes(
        createNode({
          strokeAlign,
          strokeWeight: mixed,
          strokeTopWeight: 0,
          strokeRightWeight: 1,
          strokeBottomWeight: 4,
          strokeLeftWeight: 2
        })
      );

      expect(stroke).toMatchObject({
        strokeAlignment,
        strokeWidth: 4,
        strokeWidthTop: 0,
        strokeWidthRight: 1,
        strokeWidthBottom: 4,
        strokeWidthLeft: 2
      });
      expect(stroke).not.toHaveProperty('strokePerSide');
    }
  );

  it('should keep the side widths without the flag on every stroke paint of the node', () => {
    const strokes = translateStrokes(
      createNode({
        strokes: [solidStroke, { ...solidStroke, color: { r: 1, g: 0, b: 0 } }],
        strokeWeight: mixed,
        strokeTopWeight: 0,
        strokeRightWeight: 1,
        strokeBottomWeight: 4,
        strokeLeftWeight: 2
      })
    );

    expect(strokes).toHaveLength(2);
    expect(strokes.map(stroke => stroke.strokeColor)).toEqual(['#ff0000', '#000000']);
    for (const stroke of strokes) {
      expect(stroke).toMatchObject({
        strokeWidth: 4,
        strokeWidthTop: 0,
        strokeWidthRight: 1,
        strokeWidthBottom: 4,
        strokeWidthLeft: 2
      });
      expect(stroke).not.toHaveProperty('strokePerSide');
    }
  });

  it.each([
    [
      'top',
      { strokeTopWeight: 6, strokeRightWeight: 1, strokeBottomWeight: 3, strokeLeftWeight: 2 }
    ],
    [
      'right',
      { strokeTopWeight: 1, strokeRightWeight: 6, strokeBottomWeight: 3, strokeLeftWeight: 2 }
    ],
    [
      'left',
      { strokeTopWeight: 1, strokeRightWeight: 2, strokeBottomWeight: 3, strokeLeftWeight: 6 }
    ]
  ])(
    'should use the largest side as the uniform width when the %s side is the widest',
    (_, sides) => {
      const [stroke] = translateStrokes(createNode({ strokeWeight: mixed, ...sides }));

      expect(stroke.strokeWidth).toBe(6);
      expect(stroke).toMatchObject({
        strokeWidthTop: sides.strokeTopWeight,
        strokeWidthRight: sides.strokeRightWeight,
        strokeWidthBottom: sides.strokeBottomWeight,
        strokeWidthLeft: sides.strokeLeftWeight
      });
    }
  );
});
