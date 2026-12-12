/**
 * The figures of an assessment's practices as the sheet shows them, formatted once: the table of the maturity view reads
 * its cells from here and the maturity seal its tooltips, so the two cannot state different figures.
 */
import type { SammComparison, SammModel, SammTarget } from '../api/types';
import { formatDate } from '../format';
import { formatDelta, formatScore, type AssessmentScore } from './scores';

type Translate = (key: string, params?: Record<string, string | number>) => string;

/** The figures of one practice, formatted for the language. */
export interface PracticeFigures {
  id: string;
  shortName: string;
  name: string;
  /** The scores of stream A and stream B. */
  streams: [string, string];
  /** The practice score. */
  score: string;
  /** The target, or `null` for a practice without one. */
  target: string | null;
  /** The due date of the target, or `null` for a target without one. */
  due: string | null;
  /** The change since the earlier assessment, or `null` when nothing is compared. */
  change: string | null;
  /** The tooltip: every figure above in sentences, one per line. */
  tip: string;
}

/** The figures of one business function and its practices. */
export interface FunctionFigures {
  id: string;
  name: string;
  /** The function's score. */
  score: string;
  /** The change since the earlier assessment, or `null` when nothing is compared. */
  change: string | null;
  practices: PracticeFigures[];
}

/**
 * @param figures the figures of a practice, without its tooltip
 * @param functionName the name of its business function
 * @param t the translation
 * @returns the tooltip: the practice and its function, the stream scores, the score, the target and the change, one
 *   sentence per line
 */
export function practiceTip(
  figures: Omit<PracticeFigures, 'tip'>,
  functionName: string,
  t: Translate,
): string {
  const lines = [
    t('samm.seal.tip.practice', { name: figures.name, function: functionName }),
    t('samm.seal.tip.streams', { a: figures.streams[0], b: figures.streams[1] }),
    t('samm.seal.tip.score', { score: figures.score }),
  ];
  if (figures.target === null) lines.push(t('samm.seal.tip.no-target'));
  else if (figures.due === null) lines.push(t('samm.seal.tip.target', { target: figures.target }));
  else lines.push(t('samm.seal.tip.target-due', { target: figures.target, due: figures.due }));
  if (figures.change !== null) lines.push(t('samm.seal.tip.change', { change: figures.change }));
  return lines.join('\n');
}

/**
 * @param model the model the assessment was taken with
 * @param score the assessment's scores
 * @param targets the targets of its scope, per practice id
 * @param comparison the comparison with the earlier assessment, or `null`
 * @param locale the language
 * @param t the translation
 * @returns the figures of every business function and practice, in model order
 */
export function practiceFigures(
  model: SammModel,
  score: AssessmentScore,
  targets: Record<string, SammTarget>,
  comparison: SammComparison | null,
  locale: string,
  t: Translate,
): FunctionFigures[] {
  return model.functions.map((fn, fnIndex) => {
    const own = score.functions[fnIndex];
    const compared = comparison?.functions.find((entry) => entry.id === fn.id) ?? null;
    return {
      id: fn.id,
      name: fn.name,
      score: formatScore(own.score, locale),
      change: compared ? formatDelta(compared.delta, locale) : null,
      practices: fn.practices.map((practice, index) => {
        const scores = own.practices[index];
        const target = targets[practice.id];
        const delta = compared?.practices.find((entry) => entry.id === practice.id)?.delta;
        const figures: Omit<PracticeFigures, 'tip'> = {
          id: practice.id,
          shortName: practice.shortName,
          name: practice.name,
          streams: [formatScore(scores.streams[0], locale), formatScore(scores.streams[1], locale)],
          score: formatScore(scores.score, locale),
          target: target ? formatScore(target.target, locale) : null,
          due: target?.due ? formatDate(target.due, locale) : null,
          change: delta === undefined ? null : formatDelta(delta, locale),
        };
        return { ...figures, tip: practiceTip(figures, fn.name, t) };
      }),
    };
  });
}

/**
 * @param overall the overall score, formatted
 * @param t the translation
 * @returns the tooltip of the seal's hub: the overall score and how to read the scale
 */
export function overallTip(overall: string, t: Translate): string {
  return [t('samm.seal.tip.overall', { score: overall }), t('samm.seal.tip.scale')].join('\n');
}

/**
 * @param name the name of a business function
 * @param t the translation
 * @returns the tooltip of its legend swatch: which lobes the colour marks
 */
export function functionTip(name: string, t: Translate): string {
  return t('samm.seal.tip.function', { name });
}
