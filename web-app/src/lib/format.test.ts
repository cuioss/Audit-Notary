import { describe, expect, it } from 'vitest';
import {
  dayParts,
  daysFrom,
  formatAgo,
  formatDate,
  formatDateTime,
  formatList,
  formatRelativeDay,
  formatStamp,
  formatTime,
  initials,
} from './format';

const NOW = new Date('2026-11-25T10:00:00');

describe('format', () => {
  it('formats days and instants in the language', () => {
    expect(formatDate('2026-12-04', 'en')).toBe('Dec 4, 2026');
    expect(formatDate('2026-12-04', 'de')).toBe('04.12.2026');
    expect(formatDate('not a date', 'en')).toBe('not a date');
    expect(formatDateTime('nope', 'en')).toBe('nope');
    expect(formatDateTime('2026-11-25T09:48:00', 'en')).toContain('Nov 25, 2026');
    expect(formatTime('2026-11-25T09:48:00', 'en')).toBe('9:48 AM');
  });

  it('counts calendar days and words them', () => {
    expect(daysFrom('2026-11-27', NOW)).toBe(2);
    expect(daysFrom('2026-11-22', NOW)).toBe(-3);
    expect(formatRelativeDay('2026-11-25', 'en', NOW)).toBe('today');
    expect(formatRelativeDay('2026-11-27', 'en', NOW)).toBe('in 2 days');
    expect(formatRelativeDay('2026-11-22', 'de', NOW)).toBe('vor 3 Tagen');
  });

  it('says how long ago in the largest unit', () => {
    expect(formatAgo('2026-11-25T09:59:40', 'en', NOW)).toBe('this minute');
    expect(formatAgo('2026-11-25T09:48:00', 'en', NOW)).toBe('12 minutes ago');
    expect(formatAgo('2026-11-25T07:00:00', 'en', NOW)).toBe('3 hours ago');
    expect(formatAgo('2026-11-24T09:00:00', 'en', NOW)).toBe('yesterday');
  });

  it('splits a day for the daybook and takes initials', () => {
    expect(dayParts('2026-11-27', 'en')).toEqual({ day: '27', month: 'Nov', weekday: 'Fri' });
    expect(initials('Jordan Weber')).toBe('JW');
    expect(initials('Alex Mary Example')).toBe('AE');
    expect(initials('Noor')).toBe('N');
  });

  it('stamps a save of today with its time and one of an earlier day with its date and time', () => {
    expect(formatStamp('2026-11-25T09:48:00', 'en', NOW)).toBe('9:48 AM');
    expect(formatStamp('2026-11-25T09:48:00', 'de', NOW)).toBe('09:48');
    expect(formatStamp(new Date('2026-11-25T00:05:00'), 'en', NOW)).toBe('12:05 AM');
    expect(formatStamp('2026-11-24T09:48:00', 'en', NOW)).toBe('Nov 24, 2026, 9:48 AM');
    expect(formatStamp('2026-11-24T09:48:00', 'de', NOW)).toBe('24.11.2026, 09:48');
    expect(formatStamp('2025-11-25T09:48:00', 'en', NOW)).toBe('Nov 25, 2025, 9:48 AM');
  });

  it('hands back a stamp that is no date instead of throwing', () => {
    expect(formatStamp('nope', 'en', NOW)).toBe('nope');
    expect(formatStamp(new Date('nope'), 'en', NOW)).toBe('');
  });

  it('joins a list in the words and punctuation of the language', () => {
    expect(formatList(['Lesen', 'Bearbeiten', 'Freigeben'], 'de')).toBe(
      'Lesen, Bearbeiten und Freigeben',
    );
    expect(formatList(['Lesen', 'Bearbeiten'], 'de')).toBe('Lesen und Bearbeiten');
    expect(formatList(['Lesen', 'Bearbeiten'], 'de', 'disjunction')).toBe('Lesen oder Bearbeiten');
    expect(formatList(['Read', 'Edit', 'Approve'], 'en')).toBe('Read, Edit, and Approve');
    expect(formatList(['Read', 'Edit'], 'en')).toBe('Read and Edit');
    expect(formatList(['Read'], 'en')).toBe('Read');
    expect(formatList([], 'de')).toBe('');
  });

  it('hands back what is no date instead of throwing', () => {
    expect(formatTime('nope', 'en')).toBe('nope');
    expect(formatTime(new Date('nope'), 'en')).toBe('');
    expect(dayParts('nope', 'en')).toEqual({ day: 'nope', month: '', weekday: '' });
  });
});
