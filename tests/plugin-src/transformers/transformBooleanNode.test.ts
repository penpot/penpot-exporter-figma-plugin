import { describe, expect, it, vi } from 'vitest';

import { transformBooleanNode } from '@plugin/transformers/transformBooleanNode';

vi.mock('@plugin/transformers/partials', () => {
  const empty = (): object => ({});
  return {
    transformChildren: (node: BooleanOperationNode): object => ({ children: node.children }),
    transformBlend: empty,
    transformConstraints: empty,
    transformDimension: empty,
    transformEffects: empty,
    transformFills: (): object => ({ fills: [{ fillColor: '#000000' }] }),
    transformIds: empty,
    transformLayoutAttributes: empty,
    transformOverrides: empty,
    transformProportion: empty,
    transformRotation: empty,
    transformRotationAndPosition: empty,
    transformSceneNode: empty,
    transformStrokes: empty,
    transformVariableConsumptionMap: empty
  };
});

const line = { type: 'VECTOR', strokes: [{ type: 'SOLID' }], fillGeometry: [] };
const outline = { data: 'M0 0 L8 0 L8 5 L7 5 L7 1 L0 1 Z', windingRule: 'NONZERO' };
const union = (overrides: object = {}): BooleanOperationNode =>
  ({
    type: 'BOOLEAN_OPERATION',
    booleanOperation: 'UNION',
    absoluteTransform: [
      [1, 0, 2],
      [0, 1, 3]
    ],
    children: [line, line],
    fillGeometry: [outline],
    ...overrides
  }) as unknown as BooleanOperationNode;

describe('stroke-only unions', () => {
  it('exports the painted outline instead of filling the triangle between two lines', async () => {
    expect(await transformBooleanNode(union())).toMatchObject({
      type: 'path',
      fills: [{ fillColor: '#000000' }],
      content: 'M 2 3 L 10 3 L 10 8 L 9 8 L 9 4 L 2 4 Z'
    });
  });

  it('preserves even-odd holes for line and vector operands', async () => {
    const node = union({
      children: [{ ...line, type: 'LINE' }, line],
      fillGeometry: [
        { ...outline, windingRule: 'EVENODD', data: outline.data + ' M1 1 L2 1 L2 2 Z' }
      ]
    });
    expect(await transformBooleanNode(node)).toMatchObject({
      type: 'path',
      svgAttrs: { fillRule: 'evenodd' }
    });
  });

  it.each([
    { children: [line, { ...line, strokes: [] }] },
    { children: [line, { ...line, fillGeometry: [outline] }] },
    { booleanOperation: 'SUBTRACT' },
    { fillGeometry: [] },
    { fillGeometry: [outline, outline] },
    { fillGeometry: [{ ...outline, data: 'M0 0 L8 0 L8 5' }] }
  ])('keeps editable booleans for %j', async overrides => {
    expect(await transformBooleanNode(union(overrides))).toMatchObject({ type: 'bool' });
  });
});
