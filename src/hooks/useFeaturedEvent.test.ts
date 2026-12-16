import { describe, expect, it } from 'vitest';
import { eventQuestion } from './useFeaturedEvent';
import { getEvent } from '@/config/events/registry';

describe('archive question', () => {
  it('uses the actual Berlin archive topic instead of later social-media event copy', () => {
    const berlin = getEvent('berlin')!;
    expect(eventQuestion(berlin, { berlin_question_de: 'Welche Gesetze wünschst du dir für soziale Medien?' }, 'de', {
      archive_topic_short_code: 'Welche Partei wählst du -  und warum?',
    })).toBe('Welche Partei wählst du -  und warum?');
  });
  it('keeps the labelled current question event-local', () => {
    expect(eventQuestion(getEvent('wedium')!, { wedium_question_de: 'Welches Gesetz wünschst du dir für Social Media?' }, 'de')).toBe('Welches Gesetz wünschst du dir für Social Media?');
  });
});