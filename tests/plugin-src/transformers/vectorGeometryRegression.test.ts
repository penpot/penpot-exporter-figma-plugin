import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { clearAllState, overrides } from '@plugin/libraries';
import {
  clearParsedCache,
  transformVectorPaths
} from '@plugin/transformers/partials/transformVectorPaths';
import { transformPathNode } from '@plugin/transformers/transformPathNode';

vi.mock('@plugin/transformers/partials', async () => ({
  ...(await vi.importActual('@plugin/transformers/partials/transformOverrides')),
  transformBlend: (): Record<string, never> => ({}),
  transformConstraints: (): Record<string, never> => ({}),
  transformEffects: (): Record<string, never> => ({}),
  transformFills: (): { fills: never[] } => ({ fills: [] }),
  transformIds: (): { id: string; shapeRef: undefined } => ({
    id: 'shape-id',
    shapeRef: undefined
  }),
  transformLayoutAttributes: (): Record<string, never> => ({}),
  transformProportion: (): Record<string, never> => ({}),
  transformRotation: (): Record<string, never> => ({}),
  transformSceneNode: (): Record<string, never> => ({}),
  transformStrokes: (): { strokes: never[] } => ({ strokes: [] }),
  transformStrokesFromVector: (): { strokes: never[] } => ({ strokes: [] }),
  transformVariableConsumptionMap: (): Record<string, never> => ({}),
  transformVectorFills: (): { fills: never[] } => ({ fills: [] }),
  transformVectorIds: (_node: unknown, index: number): { id: string; shapeRef: undefined } => ({
    id: `vector-${index}`,
    shapeRef: undefined
  })
}));

const createVectorNode = (overrides: Partial<VectorNode> = {}): VectorNode => {
  return {
    id: '1:1',
    name: 'Vector',
    type: 'VECTOR',
    absoluteTransform: [
      [1, 0, 0],
      [0, 1, 0]
    ],
    strokes: [],
    fills: [],
    fillGeometry: [],
    vectorPaths: [],
    vectorNetwork: {
      regions: [],
      vertices: []
    },
    ...overrides
  } as unknown as VectorNode;
};

const createPathNode = (overrides: Partial<StarNode> = {}): StarNode => {
  return {
    id: '2:1',
    name: 'Path',
    type: 'STAR',
    fillGeometry: [{ data: 'M 0 0 L 10 0 Z', windingRule: 'NONZERO' }],
    ...overrides
  } as unknown as StarNode;
};

describe('vector geometry regression', () => {
  beforeEach(() => {
    clearParsedCache();
    clearAllState();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const roundedNode = (overrides: Partial<VectorNode> = {}): VectorNode =>
    createVectorNode({
      vectorNetwork: {
        vertices: [
          { x: 0, y: 0, cornerRadius: 2 },
          { x: 10, y: 0 },
          { x: 0, y: 10 }
        ],
        segments: [],
        regions: [{ windingRule: 'NONZERO', loops: [[0, 1, 2]] }]
      },
      vectorPaths: [{ data: 'M0 0 L10 0 L0 10 Z', windingRule: 'NONZERO' }],
      fillGeometry: [{ data: 'M0 2 C0 1 1 0 2 0 L10 0 L0 10 Z', windingRule: 'NONZERO' }],
      ...overrides
    });

  it('exports the visible rounded contour once for a single filled region', () => {
    const paths = transformVectorPaths(roundedNode());
    expect(paths).toHaveLength(1);
    expect(paths[0].content).toContain('C 0 1, 1 0, 2 0');
  });

  it('keeps the original path for stroked vectors', () => {
    const node = roundedNode({ strokes: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }] });
    expect(transformVectorPaths(node)[0].content).toBe('M 0 0 L 10 0 L 0 10 Z');
  });

  it('keeps the original path if the rounded contour is invalid', () => {
    const node = roundedNode({ fillGeometry: [{ data: 'M nan 0', windingRule: 'NONZERO' }] });
    expect(transformVectorPaths(node)[0].content).toBe('M 0 0 L 10 0 L 0 10 Z');
  });

  it('skips invalid fillGeometry path data without crashing export', () => {
    const node = createVectorNode({
      fillGeometry: [{ data: 'M 0 0 L nan 10 Z', windingRule: 'NONZERO' }],
      vectorPaths: [{ data: 'M 0 0 L 10 10 Z', windingRule: 'NONZERO' }]
    });

    let result: ReturnType<typeof transformVectorPaths> = [];

    expect(() => {
      result = transformVectorPaths(node);
    }).not.toThrow();
    expect(result).toHaveLength(1);
  });

  it('handles vectorPaths getter throwing a Figma internal error', () => {
    const node = createVectorNode();

    Object.defineProperty(node, 'vectorPaths', {
      get: () => {
        throw new Error('in get_vectorPaths: Figma Internal Error: vector is missing data');
      }
    });

    let result: ReturnType<typeof transformVectorPaths> = [];

    expect(() => {
      result = transformVectorPaths(node);
    }).not.toThrow();
    expect(result).toHaveLength(0);
  });

  it('reads vectorNetwork only once per vector', () => {
    const node = createVectorNode({
      vectorPaths: [
        { data: 'M 0 0 L 10 10 Z', windingRule: 'NONZERO' },
        { data: 'M 20 20 L 30 30 Z', windingRule: 'NONZERO' }
      ]
    });

    let readCount = 0;
    Object.defineProperty(node, 'vectorNetwork', {
      get: () => {
        readCount++;
        return { regions: [], vertices: [] };
      }
    });

    transformVectorPaths(node);

    expect(readCount).toBe(1);
  });

  it('returns undefined for star/polygon nodes with invalid fillGeometry path data', () => {
    const node = createPathNode({
      fillGeometry: [{ data: 'M 0 0 L nan 10 Z', windingRule: 'NONZERO' }]
    });

    let result: ReturnType<typeof transformPathNode> = undefined;

    expect(() => {
      result = transformPathNode(node);
    }).not.toThrow();
    expect(result).toBeUndefined();
  });

  it('marks the overrides of the vector as touched on each of its paths', () => {
    overrides.set('1:1', ['fills', 'strokeWeight']);

    const node = createVectorNode({
      vectorPaths: [
        { data: 'M 0 0 L 10 10 Z', windingRule: 'NONZERO' },
        { data: 'M 20 20 L 30 30 Z', windingRule: 'NONZERO' }
      ]
    });

    const paths = transformVectorPaths(node);

    expect(paths).toHaveLength(2);
    paths.forEach(path => expect(path.touched).toEqual(['fill-group', 'stroke-group']));
  });
});
