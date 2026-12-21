import { STYLED_TEXT_SEGMENT_FIELDS, buildTextContent } from '@plugin/translators/text';
import {
  translateGrowType,
  translateHorizontalAlign,
  translateVerticalAlign
} from '@plugin/translators/text/properties';

import type { TextAttributes, TextShape } from '@ui/lib/types/shapes/textShape';

export const transformText = (node: TextNode): TextAttributes & Pick<TextShape, 'growType'> => {
  let styledTextSegments = node.getStyledTextSegments(STYLED_TEXT_SEGMENT_FIELDS);

  const growType = translateGrowType(node);
  const first = styledTextSegments[0];

  // An unwrapped, untrimmed line exposes its actual line height in the node bounds.
  if (
    styledTextSegments.length === 1 &&
    growType === 'auto-width' &&
    first.lineHeight?.unit === 'AUTO' &&
    !first.textStyleId &&
    first.fontSize > 0 &&
    first.characters.length > 0 &&
    !/[\r\n\u2028\u2029]/.test(first.characters) &&
    Number.isFinite(node.height) &&
    node.height > 0
  ) {
    styledTextSegments = [{ ...first, lineHeight: { unit: 'PIXELS', value: node.height } }];
  }

  return {
    characters: node.characters,
    content: buildTextContent(
      node,
      styledTextSegments,
      translateHorizontalAlign(node.textAlignHorizontal),
      translateVerticalAlign(node.textAlignVertical)
    ),
    growType
  };
};
