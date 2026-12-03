import { describe, expect, it } from 'vitest';
import type { DefinitionProblem } from '../api/types';
import { loadMessages } from '../../test/catalogue-fixture';
import { formatString } from '../i18n/format';
import {
  countProblems,
  lineRange,
  PROBLEM_CODES,
  placeText,
  problemKey,
  problemLines,
  problemsOf,
  problemText,
} from './problems';

/** The problems the check of a draft reports (rest-api.adoc, The Draft and the Check). */
const en = loadMessages('en');
const de = loadMessages('de');

const t =
  (messages: Record<string, string>) => (key: string, params?: Record<string, string | number>) =>
    formatString(messages[key] ?? key, params, messages === de ? 'de' : 'en');
const has = (messages: Record<string, string>) => (key: string) => Object.hasOwn(messages, key);

function problem(extra: Partial<DefinitionProblem> = {}): DefinitionProblem {
  return {
    file: 'note/schema.json',
    line: 14,
    column: 9,
    severity: 'error',
    code: 'SYNTAX',
    ...extra,
  };
}

describe('the texts of the codes', () => {
  it('hold a text in both languages for every code of the check, and one for an unknown code', () => {
    for (const code of PROBLEM_CODES) {
      expect(Object.hasOwn(en, problemKey(code)), problemKey(code)).toBe(true);
      expect(Object.hasOwn(de, problemKey(code)), problemKey(code)).toBe(true);
    }
    expect(problemKey('REPOSITORY_NOT_CONFIGURED')).toBe(
      'category.problem.repository-not-configured',
    );
    expect(Object.hasOwn(en, 'category.problem.unknown')).toBe(true);
    expect(Object.hasOwn(de, 'category.problem.unknown')).toBe(true);
  });

  it('name the rule a file breaks in words, and keep a keyword that has none', () => {
    const language = (code: string) => code;
    const broken = (keyword: string) =>
      problemText(problem({ code: 'META_SCHEMA', detail: { keyword } }), t(en), has(en), language);
    expect(broken('required')).toBe(
      'This file breaks a rule of its kind of file: Required fields.',
    );
    expect(broken('oneOf')).toContain('oneOf');
    expect(
      problemText(
        problem({ code: 'META_SCHEMA', detail: { keyword: 'enum' } }),
        t(de),
        has(de),
        language,
      ),
    ).toContain('Angebotene Werte');
  });

  it('use the members of the detail, with a language named in words', () => {
    const language = (code: string) => (code === 'de' ? 'German' : code);
    expect(
      problemText(
        problem({ code: 'REPOSITORY_NOT_CONFIGURED', detail: { repository: 'test-note-archive' } }),
        t(en),
        has(en),
        language,
      ),
    ).toContain('test-note-archive');
    expect(
      problemText(
        problem({
          code: 'MESSAGES_MISSING',
          line: null,
          column: null,
          detail: { language: 'de', key: 'category.test-note.note.field.priority' },
        }),
        t(en),
        has(en),
        language,
      ),
    ).toBe(
      'The text category.test-note.note.field.priority is missing in German. Both languages need the same texts.',
    );
    expect(problemText(problem({ code: 'FROM_THE_FUTURE' }), t(en), has(en), language)).toBe(
      en['category.problem.unknown'],
    );
  });
});

describe('where a problem is', () => {
  it('says the line and the column, the line alone, or nothing for a file as a whole', () => {
    expect(placeText(problem(), t(en))).toBe('Line 14, column 9');
    expect(placeText(problem({ column: null }), t(en))).toBe('Line 14');
    expect(placeText(problem({ line: null, column: null }), t(en))).toBe('');
    expect(placeText(problem(), t(de))).toBe('Zeile 14, Spalte 9');
  });

  it('orders the problems of a file by line, a problem of the whole file last', () => {
    const all = [
      problem({ file: 'a', line: null, column: null, code: 'UNUSED_MESSAGE', severity: 'warning' }),
      problem({ file: 'a', line: 7, column: 2 }),
      problem({ file: 'b', line: 1 }),
      problem({ file: 'a', line: 7, column: 1 }),
      problem({ file: 'a', line: 3, column: null }),
    ];
    expect(problemsOf(all, 'a').map((entry) => [entry.line, entry.column])).toEqual([
      [3, null],
      [7, 1],
      [7, 2],
      [null, null],
    ]);
    expect(problemsOf(all, 'nope')).toEqual([]);
  });

  it('counts what blocks an activation apart from what does not', () => {
    expect(
      countProblems([
        problem(),
        problem({ severity: 'warning' }),
        problem({ severity: 'warning' }),
      ]),
    ).toEqual({ errors: 1, warnings: 2 });
    expect(countProblems([])).toEqual({ errors: 0, warnings: 0 });
  });

  it('words every problem of a file as a line of the list', () => {
    const lines = problemLines(
      [problem(), problem({ line: null, column: null, code: 'FILE_MISSING' })],
      t(en),
      has(en),
    );
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({
      severity: 'error',
      place: 'Line 14, column 9',
      line: 14,
      column: 9,
    });
    expect(lines[1]).toMatchObject({ place: '', line: null });
    expect(new Set(lines.map((line) => line.key)).size).toBe(2);
  });

  it('names a language with a text of the catalogue, or as it is', () => {
    const [line] = problemLines(
      [problem({ code: 'MESSAGES_MISSING', detail: { language: 'de', key: 'k' } })],
      t(en),
      has(en),
    );
    expect(line.text).toContain('German');
    const [other] = problemLines(
      [problem({ code: 'MESSAGES_MISSING', detail: { language: 'fr', key: 'k' } })],
      t(en),
      has(en),
    );
    expect(other.text).toContain('fr');
  });
});

describe('the line of a file', () => {
  const text = 'one\ntwo words\n\nfour';

  it('finds where a line starts and ends and where its column is', () => {
    expect(lineRange(text, 1, 1)).toEqual({ start: 0, end: 3, at: 0 });
    expect(lineRange(text, 2, 5)).toEqual({ start: 4, end: 13, at: 8 });
    expect(lineRange(text, 3, null)).toEqual({ start: 14, end: 14, at: 14 });
    expect(lineRange(text, 4, 99)).toEqual({ start: 15, end: 19, at: 19 });
  });

  it('knows no line the text does not have', () => {
    expect(lineRange(text, 9, 1)).toBeNull();
  });
});
