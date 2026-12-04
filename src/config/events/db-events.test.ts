import { describe, it, expect } from 'vitest';
import { mergeEvents, validateSlug } from './db-events';

describe('dashboard-created events', () => {
  it('rejects slugs of existing events', () => {
    expect(validateSlug('wedium', [])).toBe('slugTaken');
    expect(validateSlug('neu-event', ['neu-event'])).toBe('slugTaken');
  });
  it('rejects malformed slugs', () => {
    expect(validateSlug('Mit Leer', [])).toBe('slugInvalid');
  });
  it('accepts a fresh slug', () => {
    expect(validateSlug('berlin-2027', [])).toBeNull();
  });
  it('gives new events their own routes and text scope, registry wins on clash', () => {
    const all = mergeEvents([
      { slug: 'berlin', title: 'Berlin', phase: 'draft', starts_at: null, ends_at: null },
      { slug: 'wedium', title: 'Fake', phase: 'draft', starts_at: null, ends_at: null },
    ]);
    const b = all.find((e) => e.slug === 'berlin')!;
    expect(b.textScope).toBe('berlin');
    expect(b.routes.admin).toBe('/admin/berlin');
    expect(all.filter((e) => e.slug === 'wedium')[0].title).toBe('Wedium');
  });
});
