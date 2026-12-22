import { generateUuid } from '@plugin/utils';

import type { BackgroundBlur, Blur } from '@ui/lib/types/utils/blur';

export const translateBlurEffects = (effect: readonly Effect[]): Blur | undefined => {
  const blur = effect.find(effect => effect.type === 'LAYER_BLUR') as BlurEffectBase;

  if (!blur) {
    return;
  }

  return {
    id: generateUuid(),
    type: 'layer-blur',
    value: blur.radius,
    hidden: !blur.visible
  };
};

export const translateBackgroundBlur = (effects: readonly Effect[]): BackgroundBlur | undefined => {
  const blur = effects.find(effect => effect.type === 'BACKGROUND_BLUR');
  if (blur?.type !== 'BACKGROUND_BLUR' || blur.blurType === 'PROGRESSIVE') return;

  return {
    id: generateUuid(),
    type: 'background-blur',
    value: blur.radius,
    hidden: !blur.visible
  };
};
