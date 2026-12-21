// A source bitmap may be used by several fills with different saturation settings.
const separator = '-saturation-';

export const imageKey = (hash: string, saturation?: number): string =>
  saturation && Number.isFinite(saturation) && Math.abs(saturation) <= 1
    ? hash + separator + saturation
    : hash;

export const saturationFilter = (key: string): string | undefined => {
  const index = key.lastIndexOf(separator);
  if (index < 0) return;
  const value = Number(key.slice(index + separator.length));
  if (value && Math.abs(value) <= 1) return `saturate(${1 + value})`;
};
