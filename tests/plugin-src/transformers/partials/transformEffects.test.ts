import { describe, expect, it } from 'vitest';

import { transformEffects } from '@plugin/transformers/partials/transformEffects';

const backdrop: BlurEffectNormal = {
  type: 'BACKGROUND_BLUR',
  blurType: 'NORMAL',
  radius: 12,
  visible: true
};

const effectsOf = (...effects: Effect[]): ReturnType<typeof transformEffects> =>
  transformEffects({ effects });

describe('background blur', () => {
  it('preserves a background blur alongside a layer blur', () => {
    const result = effectsOf({ ...backdrop, type: 'LAYER_BLUR', radius: 4 }, backdrop);
    expect(result.blur).toMatchObject({ type: 'layer-blur', value: 4 });
    expect(result.backgroundBlur).toEqual({
      id: expect.any(String),
      type: 'background-blur',
      value: 12,
      hidden: false
    });
    expect(result.backgroundBlur?.id).not.toBe(result.blur?.id);
  });

  it('keeps disabled background blur editable', () => {
    expect(effectsOf({ ...backdrop, visible: false }).backgroundBlur).toMatchObject({
      hidden: true,
      value: 12
    });
  });

  it('omits the background blur field when absent', () => {
    expect(effectsOf()).not.toHaveProperty('backgroundBlur');
  });

  it('does not turn a progressive blur into a uniform blur', () => {
    const result = effectsOf({
      ...backdrop,
      blurType: 'PROGRESSIVE',
      startRadius: 0,
      startOffset: { x: 0, y: 0 },
      endOffset: { x: 1, y: 1 }
    });
    expect(result).not.toHaveProperty('backgroundBlur');
  });
});
