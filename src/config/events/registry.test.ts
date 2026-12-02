import { describe, it, expect } from 'vitest';
import { EVENTS, getEvent } from './registry';

describe('event registry', () => {
  it('has unique slugs', () => {
    const slugs = EVENTS.map(e => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
  it('gives every event its own admin dashboard route', () => {
    const admins = EVENTS.map(e => e.routes.admin);
    expect(new Set(admins).size).toBe(admins.length);
  });
  it('gives every event its own text scope, so copy is never shared', () => {
    const scopes = EVENTS.map(e => e.textScope);
    expect(new Set(scopes).size).toBe(scopes.length);
  });
  it('resolves wedium with its own presentation', () => {
    expect(getEvent('wedium')?.presentation).toBe('wedium');
  });
});
