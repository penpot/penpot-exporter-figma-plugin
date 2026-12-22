import type { Uuid } from './uuid';

export type Blur = {
  id?: Uuid;
  type: 'layer-blur';
  value: number;
  hidden: boolean;
};

export type BackgroundBlur = Omit<Blur, 'type'> & {
  type: 'background-blur';
};
