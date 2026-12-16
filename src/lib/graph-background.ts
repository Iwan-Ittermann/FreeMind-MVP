export type TTBackgroundStyle = 'eye' | 'cosmos';

export const DEFAULT_BACKGROUND: TTBackgroundStyle = 'cosmos';

export function isBackgroundStyle(value: unknown): value is TTBackgroundStyle {
  return value === 'eye' || value === 'cosmos';
}

/** Event choice first; empty or invalid values safely inherit the standard. */
export function resolveBackground(eventValue?: string | null, defaultValue?: string | null): TTBackgroundStyle {
  const fallback = isBackgroundStyle(defaultValue) ? defaultValue : DEFAULT_BACKGROUND;
  return isBackgroundStyle(eventValue) ? eventValue : fallback;
}
