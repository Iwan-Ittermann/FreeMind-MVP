import { describe, expect, it } from 'vitest';
import { resolveBackground } from '@/lib/graph-background';
import { resolveTheme } from './resolve';
import { eventSlugForThemePath } from './theme-path';

describe('event appearance resolution', () => {
  it('prefers a valid event theme over the standard', () => {
    expect(resolveTheme('gradient', 'nebula')).toBe('gradient');
  });

  it('inherits the standard for an empty event theme', () => {
    expect(resolveTheme('', 'signal')).toBe('signal');
  });

  it('inherits the standard for an invalid event theme', () => {
    expect(resolveTheme('city', 'signal')).toBe('signal');
  });

  it('uses Nebula when neither value is a valid theme', () => {
    expect(resolveTheme(undefined, 'unknown')).toBe('nebula');
  });

  it('prefers the visitor choice to event and default', () => {
    expect(resolveTheme('gradient', 'nebula', 'signal')).toBe('signal');
    expect(resolveTheme('gradient', 'nebula', 'city')).toBe('gradient');
  });

  it('resolves background with the same event-first fallback rules', () => {
    expect(resolveBackground('eye', 'cosmos')).toBe('eye');
    expect(resolveBackground('', 'eye')).toBe('eye');
    expect(resolveBackground('invalid', 'cosmos')).toBe('cosmos');
    expect(resolveBackground(undefined, 'invalid')).toBe('cosmos');
  });

  it('uses an event only for explicit event and event-admin paths', () => {
    const events = [{ slug: 'berlin' }, { slug: 'klima' }];
    expect(eventSlugForThemePath('/klima/go', events)).toBe('klima');
    expect(eventSlugForThemePath('/admin/klima', events)).toBe('klima');
    expect(eventSlugForThemePath('/', events)).toBeUndefined();
    expect(eventSlugForThemePath('/legal', events)).toBeUndefined();
    expect(eventSlugForThemePath('/admin', events)).toBeUndefined();
    expect(eventSlugForThemePath('/unknown/go', events)).toBeUndefined();
  });
});
