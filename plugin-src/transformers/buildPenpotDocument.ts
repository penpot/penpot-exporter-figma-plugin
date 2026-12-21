import { toObject } from '@common/map';

import {
  componentProperties,
  components,
  degradedLayers,
  externalLibraries,
  imageVariants,
  missingFonts,
  missingPageIds
} from '@plugin/libraries';
import { processAssets } from '@plugin/processors';
import { isSharedLibrary } from '@plugin/transformers';

import type { PenpotPage } from '@ui/lib/types/penpotPage';
import type { PenpotDocument } from '@ui/types';

export const buildPenpotDocument = async (
  name: string,
  children: PenpotPage[]
): Promise<PenpotDocument> => {
  const [paintStyles, textStyles] = await processAssets();

  return {
    name,
    children,
    imageVariants: toObject(imageVariants),
    paintStyles,
    textStyles,
    tokens: undefined,
    components: toObject(components),
    componentProperties: toObject(componentProperties),
    externalLibraries: toObject(externalLibraries),
    missingFonts: Array.from(missingFonts),
    missingPageIds: Array.from(missingPageIds),
    degradedLayers: Array.from(degradedLayers.values()),
    isShared: isSharedLibrary
  };
};
