import {
  translateBackgroundBlur,
  translateBlurEffects,
  translateShadowEffects
} from '@plugin/translators';

import type { ShapeAttributes } from '@ui/lib/types/shapes/shape';

export const transformEffects = ({
  effects
}: Pick<BlendMixin, 'effects'>): Pick<ShapeAttributes, 'shadow' | 'blur' | 'backgroundBlur'> => {
  const backgroundBlur = translateBackgroundBlur(effects);
  return {
    ...(backgroundBlur && { backgroundBlur }),
    shadow: translateShadowEffects(effects),
    blur: translateBlurEffects(effects)
  };
};
