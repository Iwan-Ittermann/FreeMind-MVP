import { describe, expect, it } from 'vitest';
import de from './locales/de.json';
import en from './locales/en.json';

const keys = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object'
    ? Object.entries(o).flatMap(([k, v]) => keys(v, `${prefix}${k}.`))
    : [prefix.slice(0, -1)];

describe('public subpage texts', () => {
  it.each(['howto', 'recall', 'faq', 'dailyReport', 'unsubscribe', 'legalPage', 'start'])('%s has the same keys in German and English', (section) => {
    expect(keys((en as Record<string, unknown>)[section]).sort()).toEqual(keys((de as Record<string, unknown>)[section]).sort());
  });
});
