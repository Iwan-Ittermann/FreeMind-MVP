import { describe, it, expect } from 'vitest';
import { mergeEvents, rowToEvent, validateSlug } from './db-events';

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


describe('native topic binding', () => {
  const row = { slug: 'klima', title: 'Klimaabend', phase: 'draft', starts_at: null, ends_at: null };
  it('keeps event name separate from the discussion question', () => {
    const event = rowToEvent({ ...row, config: { topic_short_code: 'ab12', question: 'Wie schützen wir das Klima?' } });
    expect(event.title).toBe('Klimaabend');
    expect(event.question).toBe('Wie schützen wir das Klima?');
    expect(event.topicShortCode).toBe('ab12');
    expect(event.topicSettingKey).toBeUndefined();
  });
  it('does not inherit another event topic when the binding is absent', () => {
    const event = rowToEvent(row);
    expect(event.topicSettingKey).toBeUndefined();
    expect(event.topicShortCode).toBeUndefined();
    expect(event.simulation).toBeUndefined();
  });
  it('keeps two events on distinct questions', () => {
    const events = mergeEvents([{ ...row, config: { topic_short_code: 'ab12' } }, { ...row, slug: 'welt', config: { topic_short_code: 'cd34' } }]);
    expect(events.find(e => e.slug === 'klima')?.topicShortCode).toBe('ab12');
    expect(events.find(e => e.slug === 'welt')?.topicShortCode).toBe('cd34');
  });
});
