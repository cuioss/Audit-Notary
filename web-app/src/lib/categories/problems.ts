/**
 * The problems the check of a draft reports (rest-api.adoc, The Draft and the Check): a code with a place, in words.
 * The text of a code is the catalogue key `category.problem.<code in lower case, with hyphens>`, with the members of `detail`
 * as its values.
 */
import type { DefinitionProblem } from '../api/types';
import type { Translate } from '../documents/saveLabel';

/** One problem of a file, worded, as the list of problems draws it. */
export interface ProblemLine {
  /** A key that is unique in the list. */
  key: string;
  /** `error` blocks an activation, `warning` does not. */
  severity: 'error' | 'warning';
  /** The words of the problem. */
  text: string;
  /** Where it is: the line and the column in words, empty for a problem of the file as a whole. */
  place: string;
  /** The line, counted from 1; `null` for a problem of the file as a whole: only a problem at a line can be shown. */
  line: number | null;
  /** The column, counted from 1. */
  column: number | null;
}

/** Every code of the check, so that a test holds the catalogue to it (rest-api.adoc, The Draft and the Check). */
export const PROBLEM_CODES = [
  'SYNTAX',
  'META_SCHEMA',
  'ID_PATTERN',
  'ID_CLASH',
  'REPOSITORY_NOT_CONFIGURED',
  'CATALOG_UNKNOWN',
  'REQUIRES_UNKNOWN',
  'REQUIRES_CYCLE',
  'MESSAGES_MISSING',
  'TEMPLATE_SYNTAX',
  'WORKFLOW_FORMAT',
  'FILE_MISSING',
  'KIND_REMOVED',
  'UNUSED_MESSAGE',
] as const;

/**
 * @param code the code of a problem
 * @returns the catalogue key of its text
 */
export function problemKey(code: string): string {
  return `category.problem.${code.toLowerCase().replaceAll('_', '-')}`;
}

/**
 * @param problem a problem
 * @param t the translation function
 * @param has whether the catalogue has a key
 * @param language the name of a language, for the problems that name one
 * @returns the text of the problem; a code the catalogue does not know reads as the general one
 */
export function problemText(
  problem: DefinitionProblem,
  t: Translate,
  has: (key: string) => boolean,
  language: (code: string) => string,
): string {
  const key = problemKey(problem.code);
  const detail = { ...problem.detail };
  if (detail.language !== undefined) detail.language = language(detail.language);
  // The rule a file breaks is named in the words of its place in a review ("Required fields"), not by the name of a keyword.
  const keyword = detail.keyword;
  if (keyword !== undefined && has(`definition.place.${keyword}`)) {
    detail.keyword = t(`definition.place.${keyword}`);
  }
  return t(has(key) ? key : 'category.problem.unknown', detail);
}

/**
 * @param problems the problems of the check
 * @param path a path of the layout
 * @returns the problems of that file, those at a line first in the order of the file
 */
export function problemsOf(
  problems: readonly DefinitionProblem[],
  path: string,
): DefinitionProblem[] {
  return problems
    .filter((problem) => problem.file === path)
    .sort(
      (a, b) =>
        (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER) ||
        (a.column ?? 0) - (b.column ?? 0),
    );
}

/** The counts of a list of problems. */
export interface ProblemCounts {
  errors: number;
  warnings: number;
}

/**
 * @param problems the problems
 * @returns how many are errors, which block an activation, and how many are warnings
 */
export function countProblems(problems: readonly DefinitionProblem[]): ProblemCounts {
  const errors = problems.filter((problem) => problem.severity === 'error').length;
  return { errors, warnings: problems.length - errors };
}

/**
 * @param text the text of a file
 * @param line a line counted from 1
 * @param column a column counted from 1
 * @returns the offsets of the line's start and end in the text, and of the column; `null` for a line the text does not have
 */
export function lineRange(
  text: string,
  line: number,
  column: number | null,
): { start: number; end: number; at: number } | null {
  let start = 0;
  for (let current = 1; current < line; current += 1) {
    const next = text.indexOf('\n', start);
    if (next < 0) return null;
    start = next + 1;
  }
  const newline = text.indexOf('\n', start);
  const end = newline < 0 ? text.length : newline;
  const at = Math.min(start + Math.max((column ?? 1) - 1, 0), end);
  return { start, end, at };
}

/**
 * @param problem a problem
 * @param t the translation function
 * @returns where the problem is in words ("Line 14, column 9"); empty for a problem of a file as a whole
 */
export function placeText(problem: DefinitionProblem, t: Translate): string {
  if (problem.line === null) return '';
  return problem.column === null
    ? t('definition.problem.line', { line: problem.line })
    : t('definition.problem.place', { line: problem.line, column: problem.column });
}

/**
 * @param problems the problems of one file
 * @param t the translation function
 * @param has whether the catalogue has a key
 * @returns the lines the list of problems draws
 */
export function problemLines(
  problems: readonly DefinitionProblem[],
  t: Translate,
  has: (key: string) => boolean,
): ProblemLine[] {
  const language = (code: string) =>
    has(`definition.language.${code}`) ? t(`definition.language.${code}`) : code;
  return problems.map((problem, index) => ({
    key: `${problem.file}:${problem.code}:${problem.line ?? ''}:${problem.column ?? ''}:${index}`,
    severity: problem.severity,
    text: problemText(problem, t, has, language),
    place: placeText(problem, t),
    line: problem.line,
    column: problem.column,
  }));
}
