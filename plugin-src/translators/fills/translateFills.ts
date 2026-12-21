import { paintStyles } from '@plugin/libraries';
import { translateImageFill, translateSolidFill } from '@plugin/translators/fills';
import {
  translateGradientLinearFill,
  translateGradientRadialFill
} from '@plugin/translators/fills/gradients';
import { rgbToHex } from '@plugin/utils';

import type { Fill } from '@ui/lib/types/utils/fill';

export const translateFill = (fill: Paint, aspect?: number): Fill | undefined => {
  switch (fill.type) {
    case 'SOLID':
      return translateSolidFill(fill);
    case 'GRADIENT_LINEAR':
      return translateGradientLinearFill(fill);
    case 'GRADIENT_RADIAL':
      return translateGradientRadialFill(fill);
    case 'IMAGE':
      return translateImageFill(fill, aspect);
  }

  console.warn(`Unsupported fill type: ${fill.type}`);
};

export const translateFills = (
  fills: readonly Paint[] | typeof figma.mixed | undefined,
  aspect?: number
): Fill[] => {
  if (fills === undefined || fills === figma.mixed) return [];

  const penpotFills: Fill[] = [];

  for (const fill of fills) {
    const penpotFill = translateFill(fill, aspect);

    if (penpotFill) {
      penpotFills.push(penpotFill);
    }
  }

  // fills are applied in reverse order in Figma
  return penpotFills.reverse();
};

export const translateFillStyleId = (
  fillStyleId: string | typeof figma.mixed | undefined
): string | undefined => {
  if (fillStyleId === figma.mixed || fillStyleId === undefined) return;

  if (!paintStyles.has(fillStyleId)) {
    paintStyles.set(fillStyleId, undefined);
  }

  return fillStyleId;
};

export const translatePageFill = (fill: Paint): string | undefined => {
  switch (fill.type) {
    case 'SOLID':
      return rgbToHex(fill.color);
  }

  console.warn(`Unsupported page fill type: ${fill.type}`);
};
