import { imageKey } from '@common/imageSaturation';

import { imageVariants, images } from '@plugin/libraries';

import type { Fill } from '@ui/lib/types/utils/fill';
import type { PartialImageColor } from '@ui/lib/types/utils/imageColor';

export const translateImageFill = (fill: ImagePaint, aspect?: number): Fill | undefined => {
  const fillImage = translateImage(fill, aspect);
  if (!fillImage) return;

  return {
    fillOpacity: !fill.visible ? 0 : fill.opacity,
    fillImage
  };
};

const translateImage = (
  { imageHash, scaleMode, imageTransform, filters }: ImagePaint,
  aspect?: number
): PartialImageColor | undefined => {
  if (!imageHash) return;

  if (!images.has(imageHash)) {
    images.set(imageHash, figma.getImageByHash(imageHash));
  }

  const variants = imageVariants.get(imageHash) ?? {};
  imageVariants.set(imageHash, variants);
  let key = imageHash;
  if (scaleMode === 'FIT' && aspect) {
    key += '-fit-' + aspect;
    key = imageKey(key, filters?.saturation);
    variants[key] = { aspect };
    return { imageHash: key };
  }
  if (scaleMode === 'CROP' && imageTransform) {
    const [[a, b], [c, d]] = imageTransform;
    if (imageTransform.every(row => row.every(Number.isFinite)) && a * d !== b * c) {
      key = imageHash + '-crop-' + imageTransform.map(row => row.join('_')).join('_');
      if (aspect) key += '-aspect-' + aspect;
      key = imageKey(key, filters?.saturation);
      variants[key] = aspect ? { aspect, crop: imageTransform } : imageTransform;
      return { imageHash: key };
    }
  }
  key = imageKey(key, filters?.saturation);
  variants[key] = null;
  return { imageHash: key };
};
