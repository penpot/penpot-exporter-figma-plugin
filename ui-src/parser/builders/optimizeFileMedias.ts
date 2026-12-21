import { type ImagePlacement, type ImageVariants, cropGeometry } from '@common/imageCrop';
import { saturationFilter } from '@common/imageSaturation';
import { yieldByTime } from '@common/sleep';

import { flushMessageQueue, sendMessage } from '@ui/context';
import type { PenpotContext } from '@ui/lib/types/penpotContext';
import { images, skippedImages } from '@ui/parser';

const IMAGE_FORMAT = 'image/webp';
const IMAGE_QUALITY = 0.8;

export const optimizeFileMedias = async (
  context: PenpotContext,
  imagesToOptimize: [string, Uint8Array<ArrayBuffer>][],
  currentAsset: number,
  variants: Record<string, ImageVariants> = {}
): Promise<void> => {
  if (imagesToOptimize.length === 0) return;

  let imagesOptimized = currentAsset;

  for (const [key, bytes] of imagesToOptimize) {
    if (bytes) {
      for (const [variant, crop] of Object.entries(variants[key] ?? { [key]: null })) {
        await registerFileMedia(context, variant, bytes, crop);
        await yieldByTime();
      }
    }

    sendMessage({
      type: 'PROGRESS_PROCESSED_ITEMS',
      data: imagesOptimized++
    });

    await yieldByTime();
  }

  flushMessageQueue();

  await yieldByTime(undefined, true);
};

const registerFileMedia = async (
  context: PenpotContext,
  key: string,
  bytes: Uint8Array<ArrayBuffer>,
  crop: ImagePlacement | null
): Promise<void> => {
  let image: Awaited<ReturnType<typeof optimizeImage>>;

  try {
    image = await optimizeImage(bytes, crop, saturationFilter(key));
  } catch (error) {
    console.warn(`Penpot Exporter: could not process image "${key}"`, error);
    skippedImages.add(key);
    return;
  }

  images.set(
    key,
    await context.addFileMedia({ name: key, width: image.width, height: image.height }, image.blob)
  );
};

async function optimizeImage(
  bytes: Uint8Array<ArrayBuffer>,
  crop: ImagePlacement | null,
  filter?: string
): Promise<{
  blob: Blob;
  width: number;
  height: number;
}> {
  // createImageBitmap decodes straight from the bytes (no object URL / <img>
  // intermediaries), and bitmap.close() lets us free the decoded pixels
  // deterministically instead of waiting for the GC to collect a detached image.
  const bitmap = await createImageBitmap(new Blob([bytes]));

  try {
    const geometry = crop ? cropGeometry(crop, bitmap.width, bitmap.height) : undefined;
    const { width, height } = geometry ?? bitmap;
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Could not create canvas context');
    }

    if (geometry) context.setTransform(...geometry.matrix);
    if (filter) context.filter = filter;
    context.drawImage(bitmap, 0, 0);

    const blob = await canvas.convertToBlob({ type: IMAGE_FORMAT, quality: IMAGE_QUALITY });

    return {
      blob,
      width,
      height
    };
  } finally {
    bitmap.close();
  }
}
