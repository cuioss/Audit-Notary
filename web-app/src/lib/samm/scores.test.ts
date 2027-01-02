import { describe, expect, it } from 'vitest';
import type { SammAssessment, SammComparison, SammModel, SammTarget } from '../api/types';
import table from '../../test/score-cases.json';
import { readData } from '../test/scenarioFetch';
import {
  type Answers,
  assessmentScore,
  findPractice,
  formatDelta,
  formatScore,
  gapsOf,
  practiceScore,
  practicesInOrder,
} from './scores';

/**
 * The scores of AUN-SAMM-5 against the model of the mock (OWASP SAMM v2.2.0) and the fixtures the mock serves.
 */
const model = readData<SammModel>('samm-model-v2.2.0.json');

const sm = findPractice(model, 'sm')!.practice;

describe('practiceScore', () => {
  it('sums each stream and averages the two streams, an unanswered question counting 0', () => {
    const [a1, a2, a3] = sm.streams[0].questions;
    const [b1] = sm.streams[1].questions;
    const score = practiceScore(
      {
        sm: {
          [a1.id]: { answer: 1 },
          [a2.id]: { answer: 0.5 },
          [a3.id]: { answer: 0.25 },
          [b1.id]: { answer: 0.25 },
        },
      },
      sm,
    );
    expect(score.streams).toEqual([1.75, 0.25]);
    expect(score.score).toBe(1);
    expect(score.answered).toBe(4);
    expect(score.questions).toBe(6);
  });

  it('keeps stream A first whatever the order of the model', () => {
    const reversed = { ...sm, streams: [sm.streams[1], sm.streams[0]] };
    const [a1] = sm.streams[0].questions;
    const score = practiceScore({ sm: { [a1.id]: { answer: 1 } } }, reversed);
    expect(score.streams).toEqual([1, 0]);
  });

  it('scores a practice without answers 0', () => {
    expect(practiceScore({}, sm)).toMatchObject({ score: 0, answered: 0, streams: [0, 0] });
  });
});

describe('assessmentScore', () => {
  it('averages practices into functions and functions into the overall score, unrounded', () => {
    const answers: Record<string, Record<string, { answer: number }>> = {};
    for (const { practice } of practicesInOrder(model)) {
      answers[practice.id] = Object.fromEntries(
        practice.streams.flatMap((stream) =>
          stream.questions.map((question) => [question.id, { answer: 1 }]),
        ),
      );
    }
    // One practice of Governance at stream score 1 + 1 instead of 3 + 3.
    for (const question of sm.streams.flatMap((stream) => stream.questions).slice(0, 2)) {
      answers.sm[question.id] = { answer: 0 };
    }
    answers.sm[sm.streams[1].questions[0].id] = { answer: 0 };
    answers.sm[sm.streams[1].questions[1].id] = { answer: 0 };
    const score = assessmentScore(model, answers);
    expect(score.questions).toBe(90);
    expect(score.answered).toBe(90);
    expect(score.functions[0].practices[0].score).toBe(1);
    expect(score.functions[0].score).toBeCloseTo((1 + 3 + 3) / 3, 12);
    expect(score.overall).toBeCloseTo(((1 + 3 + 3) / 3 + 3 * 4) / 5, 12);
  });

  it.each([
    ['samm-compare-payments.json', 'samm-assessment-payments-2026-q4-in-review.json'],
    ['samm-compare-payments-workshop.json', 'samm-assessment-payments-2026-q4.json'],
  ])('%s holds the scores the model gives the compared answers', (file, later) => {
    const comparison = readData<SammComparison>(file);
    const from = assessmentScore(
      model,
      readData<SammAssessment>('samm-assessment-payments-2026-q2.json').answers,
    );
    const to = assessmentScore(model, readData<SammAssessment>(later).answers);
    expect(from.overall).toBeCloseTo(comparison.overall.from, 12);
    expect(to.overall).toBeCloseTo(comparison.overall.to, 12);
    // The same business functions, practices and streams, in model order, with the same scores.
    expect(comparison.functions.map((fn: { id: string }) => fn.id)).toEqual(
      model.functions.map((fn) => fn.id),
    );
    model.functions.forEach((fn, f) => {
      const compared = comparison.functions[f];
      expect(compared.from).toBeCloseTo(from.functions[f].score, 12);
      expect(compared.to).toBeCloseTo(to.functions[f].score, 12);
      fn.practices.forEach((practice, p) => {
        expect(compared.practices[p].id).toBe(practice.id);
        expect(compared.practices[p].to).toBeCloseTo(to.functions[f].practices[p].score, 12);
        expect(compared.practices[p].streams.map((s: { to: number }) => s.to)).toEqual(
          to.functions[f].practices[p].streams,
        );
      });
    });
  });
});

/** A case of `src/test/score-cases.json`, whose description states the members. */
interface ScoreCase {
  name: string;
  because: string;
  tailoring?: string[];
  every?: number;
  answers: Record<string, Record<string, number>>;
  targets?: Record<string, number>;
  expected: {
    overall: number;
    functions: Record<string, { score: number }>;
    practices: Record<string, { score: number; A: number; B: number }>;
    gaps?: Record<string, number>;
  };
}

/** The answers of a case, with `every` for each question it does not name. */
function answersOf(entry: ScoreCase): Answers {
  return Object.fromEntries(
    practicesInOrder(model).map(({ practice }) => [
      practice.id,
      Object.fromEntries(
        practice.streams
          .flatMap((stream) => stream.questions)
          .map(({ id }) => [
            id,
            { answer: entry.answers[practice.id]?.[id] ?? entry.every ?? null },
          ]),
      ),
    ]),
  );
}

/**
 * The one table of cases this module shares with `ScoreCalculator` of the server (`src/test/score-cases.json`). This
 * module knows no tailoring, so a case with one is read by the server only.
 */
describe('the shared table of cases', () => {
  // The type inferred from the JSON has every member any case has, as optional; ScoreCase states what each one holds.
  const all = table.cases as unknown as ScoreCase[];
  const cases = all.filter((entry) => !entry.tailoring);

  it('is for the model of the mock and holds cases with and without a tailoring and with targets', () => {
    expect(table.modelVersion).toBe(model.version);
    expect(cases.length).toBeGreaterThan(3);
    expect(all.length).toBeGreaterThan(cases.length);
    expect(cases.some((entry) => entry.targets)).toBe(true);
  });

  it.each(cases)('$name: $because', (entry) => {
    const score = assessmentScore(model, answersOf(entry));
    const practices = score.functions.flatMap((fn) => fn.practices);
    const targets: Record<string, SammTarget> = Object.fromEntries(
      Object.entries(entry.targets ?? {}).map(([id, target]) => [id, { target }]),
    );

    expect(score.overall).toBe(entry.expected.overall);
    expect(Object.fromEntries(score.functions.map((fn) => [fn.id, fn.score]))).toEqual(
      Object.fromEntries(
        Object.entries(entry.expected.functions).map(([id, figures]) => [id, figures.score]),
      ),
    );
    expect(
      Object.fromEntries(
        practices.map(({ id, score: own, streams: [A, B] }) => [id, { score: own, A, B }]),
      ),
    ).toEqual(entry.expected.practices);
    expect(
      Object.fromEntries(gapsOf(score, targets).map((gap) => [gap.practice, gap.missing])),
    ).toEqual(entry.expected.gaps ?? {});
  });
});

describe('gapsOf', () => {
  it('lists the practices below target, the widest first', () => {
    const score = assessmentScore(model, {});
    const gaps = gapsOf(score, { sm: { target: 2 }, ta: { target: 2.5, due: '2027-03-31' } });
    expect(gaps.map((gap) => gap.practice)).toEqual(['ta', 'sm']);
    expect(gaps[0]).toMatchObject({ missing: 2.5, due: '2027-03-31' });
  });
});

describe('findPractice', () => {
  it('finds a practice with its function and position', () => {
    expect(findPractice(model, 'ta')).toMatchObject({ fn: { id: 'design' }, index: 3 });
    expect(findPractice(model, 'nope')).toBeNull();
  });
});

describe('formatting', () => {
  it('shows at most two decimals in the locale and signs a difference', () => {
    expect(formatScore(1.375, 'en')).toBe('1.38');
    expect(formatScore(2, 'de')).toBe('2');
    expect(formatScore(1.5, 'de')).toBe('1,5');
    expect(formatDelta(0.25, 'en')).toBe('+0.25');
    expect(formatDelta(-0.5, 'en')).toBe('-0.5');
    expect(formatDelta(0, 'en')).toBe('±0');
  });
});
