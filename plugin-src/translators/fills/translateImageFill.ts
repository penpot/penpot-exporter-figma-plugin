import { imageVariants, images } from '@plugin/libraries';

import type { Fill } from '@ui/lib/types/utils/fill';
import type { PartialImageColor } from '@ui/lib/types/utils/imageColor';

export const translateImageFill = (fill: ImagePaint): Fill | undefined => {
  const fillImage = translateImage(fill);
  if (!fillImage) return;

  return {
    fillOpacity: !fill.visible ? 0 : fill.opacity,
    fillImage
  };
};

const translateImage = ({
  imageHash,
  scaleMode,
  imageTransform
}: ImagePaint): PartialImageColor | undefined => {
  if (!imageHash) return;

  if (!images.has(imageHash)) {
    images.set(imageHash, figma.getImageByHash(imageHash));
  }

  const variants = imageVariants.get(imageHash) ?? {};
  imageVariants.set(imageHash, variants);
  let key = imageHash;
  if (scaleMode === 'CROP' && imageTransform) {
    const [[a, b], [c, d]] = imageTransform;
    if (imageTransform.every(row => row.every(Number.isFinite)) && a * d !== b * c) {
      key = imageHash + '-crop-' + imageTransform.map(row => row.join('_')).join('_');
      variants[key] = imageTransform;
      return { imageHash: key };
    }
  }
  variants[key] = null;
  return { imageHash: key };
};
