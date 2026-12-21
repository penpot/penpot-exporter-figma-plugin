import { translateFillStyleId, translateFills } from '@plugin/translators/fills';
import type { TextSegment } from '@plugin/translators/text/paragraph';
import { editorSupportsStylesApi } from '@plugin/utils';

import type { ShapeAttributes } from '@ui/lib/types/shapes/shape';
import type { TextStyle } from '@ui/lib/types/shapes/textShape';

export type FillsLike = Pick<MinimalFillsMixin, 'fills' | 'fillStyleId'>;

const imageAspect = (node: object): number | undefined => {
  if (!('width' in node && 'height' in node)) return;
  const { width, height } = node;
  if (typeof width !== 'number' || typeof height !== 'number' || width <= 0 || height <= 0) return;
  const aspect = width / height;
  return Number.isFinite(aspect) && aspect > 0 ? aspect : undefined;
};

export const transformFills = (
  node: FillsLike | VectorRegion | VectorNode | TextSegment
): Pick<ShapeAttributes, 'fills' | 'fillStyleId'> | Pick<TextStyle, 'fills' | 'fillStyleId'> => {
  if (hasFillStyle(node)) {
    return {
      fills: [],
      fillStyleId: translateFillStyleId(node.fillStyleId)
    };
  }

  return {
    fills: translateFills(node.fills, imageAspect(node))
  };
};

export const transformVectorFills = (
  node: VectorNode,
  vectorPath: VectorPath,
  vectorRegion: VectorRegion | undefined
): Pick<ShapeAttributes, 'fills' | 'fillStyleId'> => {
  if (vectorPath.windingRule === 'NONE') {
    return {
      fills: []
    };
  }

  const fillsNode = vectorRegion?.fills ? vectorRegion : node;
  return transformFills(fillsNode);
};

const hasFillStyle = (node: FillsLike | VectorRegion | VectorNode | TextSegment): boolean => {
  if (!editorSupportsStylesApi()) return false;

  return (
    node.fillStyleId !== figma.mixed &&
    node.fillStyleId !== undefined &&
    node.fillStyleId.length > 0
  );
};
