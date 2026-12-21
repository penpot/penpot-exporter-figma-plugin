import {
  transformBlend,
  transformChildren,
  transformDimension,
  transformEffects,
  transformFills,
  transformIds,
  transformLayoutAttributes,
  transformOverrides,
  transformProportion,
  transformRotationAndPosition,
  transformSceneNode,
  transformStrokes,
  transformVariableConsumptionMap
} from '@plugin/transformers/partials';
import { transformPathNode } from '@plugin/transformers/transformPathNode';
import { translateBoolType } from '@plugin/translators';

import type { BoolShape } from '@ui/lib/types/shapes/boolShape';
import type { PathShape } from '@ui/lib/types/shapes/pathShape';

const isStrokedLine = (child: SceneNode): boolean =>
  (child.type === 'LINE' || (child.type === 'VECTOR' && child.fillGeometry.length === 0)) &&
  child.strokes.some(stroke => stroke.visible !== false);

export const transformBooleanNode = async (
  node: BooleanOperationNode
): Promise<BoolShape | PathShape | undefined> => {
  // Penpot unions the centerlines, which can close into a filled triangle.
  // Use Figma's painted outline only when we can preserve the entire union.
  if (
    node.booleanOperation === 'UNION' &&
    node.children.length >= 2 &&
    node.children.every(isStrokedLine) &&
    node.fillGeometry.length === 1 &&
    /[zZ]\s*$/.test(node.fillGeometry[0].data)
  ) {
    const path = transformPathNode(node);
    if (path) return path;
  }

  const children = await transformChildren(node);

  if (!children.children || children.children.length === 0) {
    // In Penpot, boolean groups without children are not supported.
    // In Figma, they are supported, but they do not make a lot of sense
    // so we just ignore them.
    return;
  }

  return {
    type: 'bool',
    name: node.name,
    boolType: translateBoolType(node.booleanOperation),
    ...transformIds(node),
    ...transformFills(node),
    ...transformEffects(node),
    ...transformStrokes(node),
    ...transformDimension(node),
    ...transformRotationAndPosition(node),
    ...transformSceneNode(node),
    ...transformBlend(node),
    ...transformProportion(node),
    ...transformLayoutAttributes(node),
    ...transformVariableConsumptionMap(node),
    ...children,
    ...transformOverrides(node)
  };
};
