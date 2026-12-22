import { beforeEach, describe, expect, it } from 'vitest';
import { currentLocale, messagesStore, translate } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import { fieldLabels } from '../choices/choices';
import { formatList } from '../format';
import { plainValue } from './display';

/** A value of a document as one plain line: a moment and a day are told as the person reads them. */
beforeEach(() => {
  currentLocale.set('en');
  messagesStore.set(loadMessages('en'));
});

const line = (value: unknown) =>
  plainValue(
    { messages: loadMessages('en'), category: 'incident-reports', kind: 'incident.notifications' },
    '/x',
    value,
    (key, params) => translate(key, params),
  );

describe('the plain line of a value', () => {
  it('tells a moment in the language and the time zone of the person, not as the ISO text', () => {
    const text = line('2026-11-26T09:45:00Z');
    expect(text).not.toContain('T09:45');
    expect(text).toMatch(/Nov 26, 2026/);
  });

  it('tells a day as a date', () => {
    expect(line('2026-12-15')).toBe('Dec 15, 2026');
  });

  it('tells a moment inside a section too', () => {
    expect(line({ 'sent-at': '2026-11-26T09:45:00Z' })).not.toContain('2026-11-26T');
  });

  it('keeps any other text as it is', () => {
    expect(line('plain text')).toBe('plain text');
  });
});

describe('the content of a list and a section', () => {
  const german = (value: unknown) => {
    currentLocale.set('de');
    messagesStore.set(loadMessages('de'));
    return plainValue(
      {
        messages: loadMessages('de'),
        category: 'incident-reports',
        kind: 'incident.notifications',
      },
      '/x',
      value,
      (key, params) => translate(key, params),
    );
  };

  it('reads a list as the language joins it, never with a hand-built glue', () => {
    const text = line(['alpha', 'beta', 'gamma']);
    expect(text).toContain(formatList(['alpha', 'beta', 'gamma'], 'en'));
    expect(text).toContain('alpha, beta, and gamma');
    expect(text).not.toContain(';');
  });

  it('reads a list in German with the German "und"', () => {
    const text = german(['alpha', 'beta', 'gamma']);
    expect(text).toContain('alpha, beta und gamma');
    expect(text).not.toContain(';');
  });

  it('keeps the two sides of a conflict apart when an entry holds the word the list is joined with', () => {
    const own = line(['a and b', 'c']);
    const other = line(['a', 'b and c']);
    expect(own).not.toBe(other);
    expect(own).toBe('2 entries: “a and b” and c');
    expect(other).toBe('2 entries: a and “b and c”');
    // An entry that holds the comma of a longer list is set off too.
    expect(line(['a, b', 'c', 'd'])).toBe('3 entries: “a, b”, c, and d');
  });

  it('keeps an ordinary list as the language joins it, without quotes', () => {
    expect(line(['A', 'B'])).toBe('2 entries: A and B');
  });

  it('keeps the two sides apart in German, with the German quotes', () => {
    expect(german(['a und b', 'c'])).toBe('2 Einträge: „a und b“ und c');
    expect(german(['a', 'b und c'])).toBe('2 Einträge: a und „b und c“');
  });

  it('joins the members of a section as the language joins a list too', () => {
    const text = german({ a: 'eins', b: 'zwei', c: 'drei' });
    expect(text).toMatch(/: zwei und .*: drei/);
  });
});

describe('a value of a kept enum as one line', () => {
  const SERVED = fieldLabels(
    {
      labels: {
        'risk.rating': [
          { id: 'high', name: { en: 'High (served)', de: 'Hoch (serviert)' } },
          { id: 'low', name: { de: 'Niedrig (serviert)' } },
        ],
        'risk.findings.severity': [{ id: 'major', name: { en: 'Major (served)' } }],
      },
    },
    'risk',
  );
  const words = { messages: loadMessages('en'), category: 'isms', kind: 'risk', labels: SERVED };
  const t = (key: string, params?: Record<string, string | number>) => translate(key, params);

  it('reads the served label of the value, in the user language and else in the other one', () => {
    expect(plainValue(words, '/rating', 'high', t)).toBe('High (served)');
    expect(plainValue(words, '/rating', 'low', t)).toBe('Niedrig (serviert)');
    currentLocale.set('de');
    expect(plainValue(words, '/rating', 'high', t)).toBe('Hoch (serviert)');
  });

  it('reads the text of the catalogue for a value the server serves no label for, and else the value', () => {
    expect(plainValue(words, '/rating', 'medium', t)).toBe('Medium');
    expect(plainValue(words, '/rating', 'unheard-of', t)).toBe('unheard-of');
    expect(plainValue({ ...words, labels: undefined }, '/rating', 'high', t)).toBe('High');
  });

  it('reads the served label inside a row of a list, whatever the number of the row', () => {
    expect(plainValue(words, '/findings/3/severity', 'major', t)).toBe('Major (served)');
    expect(plainValue(words, '/findings', [{ severity: 'major' }], t)).toContain('Major (served)');
  });
});
