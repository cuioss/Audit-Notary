import { describe, expect, it } from 'vitest';
import { formatString } from './format';

describe('formatString', () => {
  it('returns the template without parameters', () => {
    expect(formatString('Hello {name}', undefined, 'en')).toBe('Hello {name}');
  });

  it('fills parameters and keeps unknown ones', () => {
    expect(formatString('{a} and {b}', { a: 'x' }, 'en')).toBe('x and {b}');
  });

  it('resolves select', () => {
    const template = '{kind, select, review{a review} other{something}}';
    expect(formatString(template, { kind: 'review' }, 'en')).toBe('a review');
    expect(formatString(template, { kind: 'x' }, 'en')).toBe('something');
  });

  it('resolves plural with exact, one and other branches', () => {
    const template = '{count, plural, =0{none} one{one item} other{# items}}';
    expect(formatString(template, { count: 0 }, 'en')).toBe('none');
    expect(formatString(template, { count: 1 }, 'en')).toBe('one item');
    expect(formatString(template, { count: 5 }, 'en')).toBe('5 items');
  });

  it('writes the count of a plural in the number format of the language', () => {
    const english = '{count, plural, one{# item} other{# items}}';
    const german = '{count, plural, one{# Eintrag} other{# Einträge}}';
    expect(formatString(english, { count: 1234 }, 'en')).toBe('1,234 items');
    expect(formatString(german, { count: 1234 }, 'de')).toBe('1.234 Einträge');
  });

  it('leaves a parameter passed as a number as it is, so a year gains no group separator', () => {
    expect(formatString('In {year}', { year: 2026 }, 'en')).toBe('In 2026');
    expect(formatString('Im Jahr {year}', { year: 2026 }, 'de')).toBe('Im Jahr 2026');
  });
});
