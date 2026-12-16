import type { ThemeName } from './types';

export const DEFAULT_THEME: ThemeName = 'nebula';

const THEME_NAMES: readonly ThemeName[] = ['classic', 'city', 'arcane', 'signal', 'nebula'];

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && (THEME_NAMES as readonly string[]).includes(value);
}

/** Event choice first; empty or invalid values safely inherit the standard. */
export function resolveTheme(eventValue?: string | null, defaultValue?: string | null): ThemeName {
  const fallback = isThemeName(defaultValue) ? defaultValue : DEFAULT_THEME;
  return isThemeName(eventValue) ? eventValue : fallback;
}
