import { expect, it } from 'vitest';
import { resolveTutorialRows } from './tutorial-scope';
const rows = [
  { event_slug: '', key: 'welcome:de', text: 'Standard', muted: false },
  { event_slug: 'play', key: 'welcome:de', text: 'Play', muted: true },
  { event_slug: 'berlin', key: 'welcome:de', text: 'Berlin', muted: false },
  { event_slug: '', key: 'welcome:en', text: 'Welcome', muted: false },
];
it('uses only the current event override and preserves the other language default', () => {
  expect(resolveTutorialRows(rows, 'play', row => row.key).map(row => row.text)).toEqual(['Play','Welcome']);
  expect(resolveTutorialRows(rows, 'berlin', row => row.key).map(row => row.text)).toEqual(['Berlin','Welcome']);
});
it('keeps a disabled event override rather than reviving the shared step', () => {
  expect(resolveTutorialRows(rows, 'play', row => row.key)[0].muted).toBe(true);
});
it('new events and unscoped pages use shared defaults, never another event', () => {
  expect(resolveTutorialRows(rows, 'new', row => row.key).map(row => row.text)).toEqual(['Standard','Welcome']);
  expect(resolveTutorialRows(rows, '', row => row.key).map(row => row.text)).toEqual(['Standard','Welcome']);
});
