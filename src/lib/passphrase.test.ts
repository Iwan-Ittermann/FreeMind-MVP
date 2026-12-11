import { describe, it, expect } from 'vitest';
import {
  scopeForEvent,
  passphraseToEmail,
  emailToPassphrase,
} from './passphrase';
import {
  eventSlugForPath,
  registerEventSlugs,
  isKnownEventSlug,
} from '@/config/events/db-events';

const PHRASE = 'brave-ocean-dance-42';

describe('event account spaces', () => {
  it('keeps the historic space for the events that predate the events table', () => {
    expect(scopeForEvent('berlin')).toBe('freemind');
    expect(scopeForEvent('main')).toBe(scopeForEvent('berlin'));
    expect(scopeForEvent('gutefrage')).toBe('freemind');
    expect(scopeForEvent('wedium')).toBe('wedium');
    expect(scopeForEvent('freemind')).toBe('freemind');
  });

  it('gives a new event its own space', () => {
    expect(scopeForEvent('herbst2026')).toBe('herbst2026');
  });

  it('derives the same e-mail as before for existing passphrases', () => {
    expect(passphraseToEmail(PHRASE, 'berlin')).toBe('brave.ocean.dance.42@freemind.local');
    expect(passphraseToEmail(PHRASE, 'freemind')).toBe('brave.ocean.dance.42@freemind.local');
    expect(passphraseToEmail(PHRASE, 'wedium')).toBe('brave.ocean.dance.42@wedium.local');
  });

  it('keeps one passphrase isolated per event', () => {
    const emails = new Set([
      passphraseToEmail(PHRASE, 'berlin'),
      passphraseToEmail(PHRASE, 'wedium'),
      passphraseToEmail(PHRASE, 'herbst2026'),
    ]);
    expect(emails.size).toBe(3);
    expect(passphraseToEmail(PHRASE, 'herbst2026')).toBe('brave.ocean.dance.42@herbst2026.local');
  });

  it('reads the passphrase back out of an event e-mail', () => {
    expect(emailToPassphrase('brave.ocean.dance.42@herbst2026.local')).toBe(PHRASE);
    expect(emailToPassphrase('brave.ocean.dance.42@wedium.local')).toBe(PHRASE);
    expect(emailToPassphrase('someone@example.com')).toBeNull();
  });
});

describe('which event a page belongs to', () => {
  it('treats the old pages as the main event', () => {
    expect(eventSlugForPath('/')).toBe('berlin');
    expect(eventSlugForPath('/go')).toBe('berlin');
    expect(eventSlugForPath('/aug-test')).toBe('berlin');
    expect(eventSlugForPath('/aug-test/admin')).toBe('berlin');
    expect(eventSlugForPath('/legal')).toBe('berlin');
    expect(eventSlugForPath('/admin/wedium')).toBe('berlin');
  });

  it('keeps wedium pages in the wedium event', () => {
    expect(eventSlugForPath('/wedium')).toBe('wedium');
    expect(eventSlugForPath('/wedium/go')).toBe('wedium');
    expect(eventSlugForPath('/wedium/confirm')).toBe('wedium');
  });

  it('resolves an event created in the master dashboard', () => {
    registerEventSlugs(['herbst2026']);
    expect(isKnownEventSlug('herbst2026')).toBe(true);
    expect(eventSlugForPath('/herbst2026')).toBe('herbst2026');
    expect(eventSlugForPath('/herbst2026/go')).toBe('herbst2026');
    expect(eventSlugForPath('/irgendwas')).toBe('berlin');
  });
});
