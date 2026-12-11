import { afterEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { get } from 'svelte/store';
import type { SammComparison, SammModel } from '../api/types';
import { currentLocale, messagesStore, t } from '../i18n';
import { SCENARIO_DIR } from '../test/scenarioFetch';
import { loadMessages } from '../../test/catalogue-fixture';
import { functionTip, overallTip, practiceFigures } from './figures';
import { assessmentScore, findPractice, formatDelta, formatScore } from './scores';

/**
 * The figures of a practice, formatted once for the table of the assessment sheet and the tooltips of the maturity
 * seal, against the model of the mock (OWASP SAMM v2.2.0) and the fixtures it serves.
 */
const read = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(SCENARIO_DIR, 'data', name), 'utf8'));
const model = read('samm-model-v2.2.0.json') as SammModel;
const comparison = read('samm-compare-payments.json') as SammComparison;
const score = assessmentScore(model, read('samm-assessment-payments-2026-q4-in-review.json').answers);
const targets = { sm: { target: 2, due: '2027-03-31' }, pc: { target: 1.5 } };

function translator(locale: 'en' | 'de') {
  currentLocale.set(locale);
  messagesStore.set(loadMessages(locale));
  return get(t);
}

function practice(figures: ReturnType<typeof practiceFigures>, id: string) {
  const found = figures.flatMap((fn) => fn.practices).find((entry) => entry.id === id);
  if (!found) throw new Error(`no practice ${id}`);
  return found;
}

afterEach(() => {
  currentLocale.set('en');
  messagesStore.set({});
});

describe('practiceFigures', () => {
  it('lists every business function and practice of the model, in model order', () => {
    const figures = practiceFigures(model, score, {}, null, 'en', translator('en'));
    expect(figures.map((fn) => fn.id)).toEqual(model.functions.map((fn) => fn.id));
    figures.forEach((fn, f) => {
      expect(fn.practices.map((entry) => entry.id)).toEqual(
        model.functions[f].practices.map((entry) => entry.id),
      );
      expect(fn.score).toBe(formatScore(score.functions[f].score, 'en'));
    });
  });

  it('formats the stream scores and the practice score as the table shows them', () => {
    const figures = practiceFigures(model, score, {}, null, 'en', translator('en'));
    const { fn, index } = findPractice(model, 'sm')!;
    const own = score.functions[model.functions.indexOf(fn)].practices[index];
    expect(practice(figures, 'sm')).toMatchObject({
      shortName: 'SM',
      streams: [formatScore(own.streams[0], 'en'), formatScore(own.streams[1], 'en')],
      score: formatScore(own.score, 'en'),
    });
  });

  it('states the target and its due date, and says when a practice has no target', () => {
    const figures = practiceFigures(model, score, targets, null, 'en', translator('en'));
    const sm = practice(figures, 'sm');
    expect(sm).toMatchObject({ target: '2', due: 'Mar 31, 2027' });
    expect(sm.tip).toContain('Target 2, due by Mar 31, 2027.');
    const pc = practice(figures, 'pc');
    expect(pc).toMatchObject({ target: '1.5', due: null });
    expect(pc.tip).toContain('Target 1.5.');
    const ta = practice(figures, 'ta');
    expect(ta).toMatchObject({ target: null, due: null });
    expect(ta.tip).toContain('No target set.');
  });

  it('states the change since the earlier assessment only when one is compared', () => {
    const without = practiceFigures(model, score, {}, null, 'en', translator('en'));
    expect(practice(without, 'sm').change).toBeNull();
    expect(without[0].change).toBeNull();
    expect(practice(without, 'sm').tip).not.toContain('Change since');

    const withComparison = practiceFigures(model, score, {}, comparison, 'en', translator('en'));
    const delta = comparison.functions[0].practices.find((entry) => entry.id === 'sm')!.delta;
    expect(practice(withComparison, 'sm').change).toBe(formatDelta(delta, 'en'));
    expect(withComparison[0].change).toBe(formatDelta(comparison.functions[0].delta, 'en'));
    expect(practice(withComparison, 'sm').tip).toContain(
      `Change since the earlier assessment: ${formatDelta(delta, 'en')}.`,
    );
  });

  it('writes the tooltip as one sentence per line: practice, streams, score, target, change', () => {
    const figures = practiceFigures(model, score, targets, comparison, 'en', translator('en'));
    const sm = practice(figures, 'sm');
    expect(sm.tip.split('\n')).toEqual([
      'Strategy and Metrics, business function Governance.',
      `Stream A ${sm.streams[0]} of 3, stream B ${sm.streams[1]} of 3.`,
      `Practice score ${sm.score} of 3, the average of its two streams.`,
      'Target 2, due by Mar 31, 2027.',
      `Change since the earlier assessment: ${sm.change}.`,
    ]);
  });

  it('writes the figures and the tooltip in German', () => {
    const figures = practiceFigures(model, score, targets, comparison, 'de', translator('de'));
    const sm = practice(figures, 'sm');
    expect(sm.due).toBe('31.03.2027');
    expect(practice(figures, 'pc').target).toBe('1,5');
    expect(sm.tip).toContain('Ziel 2, fällig bis 31.03.2027.');
    expect(sm.tip).toContain('Strang A');
    expect(practice(figures, 'ta').tip).toContain('Kein Ziel gesetzt.');
    expect(sm.tip).toContain('Veränderung seit der früheren Bewertung:');
  });
});

describe('the hub and the legend', () => {
  it('explain the overall score, the scale and the colour of a business function', () => {
    const translate = translator('en');
    expect(overallTip('1.25', translate).split('\n')).toEqual([
      'Overall score 1.25 of 3, the average of the five business functions.',
      'Each ring is one step of the scale from 0 to 3; a lobe is as long as its stream score.',
    ]);
    expect(functionTip('Governance', translate)).toBe(
      'The lobes of Governance are drawn in this colour.',
    );
  });
});
