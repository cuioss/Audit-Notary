import { describe, expect, it } from 'vitest';
import type {
  CatalogSchema,
  CategorySchema,
  LabelsAnswer,
  ReportsSummary,
  ThreatEvaluationModel,
} from '../api/types';
import { enumOptions, enumValues, labelsOf } from '../choices/choices';
import { bodyOf } from '../test/scenarioFetch';
import { dayNumber, daysBetween, placeLabels, slotOf, thinTicks } from './chart';
import {
  asOfErrorKey,
  compareAddress,
  intervalMonths,
  isAsOfText,
  isDateText,
  linkTarget,
  needRank,
  protectionLevelLabels,
  protectionLevelPointer,
  ratingTone,
  riskRegisterAddress,
  sortModels,
  statusTone,
  trendAddress,
  utcDay,
} from './reports';
import * as riskAddresses from '../isms/risks';

/**
 * The helpers of the lens Reports: the addresses it writes, the words of its statuses, the arithmetic of its charts and the
 * order of the threat evaluation.
 */
/** The schema of the catalog `service` as the mock serves it: its `enum`s name the levels of a protection need. */
const SERVICE_SCHEMA = (bodyOf({ body_file: 'catalog-schema-service.json' }) as CatalogSchema)
  .schema;

/** The labels of the directory as the mock serves them. */
const DIRECTORY_LABELS = bodyOf({ body_file: 'labels-directory.json' }) as LabelsAnswer;

/** The schema of the document type `risk` as the mock serves it. */
const RISK_SCHEMA = (
  bodyOf({ body_file: 'categories-isms-schema.json' }) as CategorySchema
).kinds.find((kind) => kind.id === 'risk')?.schema;

function model(service: string, name: string, open: number, untreated: number) {
  return {
    service: { id: service, name },
    model: `${service}-model`,
    threats: { total: open, open, untreated, transferred: 0 },
  } as ThreatEvaluationModel;
}

/*
 * These pin the contract (UA-121): the helpers sort into a new list. The code before the fix sorted a copy already, so no
 * input can make these tests fail against it; that the finding is closed is argued, not shown by a failing test.
 */
describe('the helpers leave their input as it is', () => {
  it('orders the threat evaluation into a new list, in every order', () => {
    const served = Object.freeze([
      model('b', 'Billing', 1, 0),
      model('a', 'Accounts', 3, 2),
      model('c', 'Checkout', 2, 5),
    ]) as unknown as ThreatEvaluationModel[];
    const before = served.map((row) => row.service.id);
    for (const sort of ['due', 'service', 'open', 'untreated'] as const) {
      const sorted = sortModels(served, sort, 'en');
      expect(sorted).not.toBe(served);
      expect(served.map((row) => row.service.id)).toEqual(before);
    }
    expect(sortModels(served, 'service', 'en').map((row) => row.service.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  it('places the direct labels without reordering the labels it was given', () => {
    const labels = Object.freeze([
      Object.freeze({ x: 10, y: 50 }),
      Object.freeze({ x: 12, y: 40 }),
      Object.freeze({ x: 14, y: 45 }),
    ]) as unknown as { x: number; y: number }[];
    const placed = placeLabels(labels, 13, 40, 60);
    expect(placed).toHaveLength(3);
    expect(labels.map((label) => label.y)).toEqual([50, 40, 45]);
  });
});

describe('the addresses of the reports', () => {
  it('writes the canonical address with only the names that have a value', () => {
    expect(trendAddress()).toBe('/reports/samm-trend');
    expect(trendAddress('payments')).toBe('/reports/samm-trend?scope=payments');
    expect(compareAddress()).toBe('/reports/samm-compare');
    expect(compareAddress('payments')).toBe('/reports/samm-compare?scope=payments');
    expect(compareAddress('payments', '2025-q4', '2026-q2')).toBe(
      '/reports/samm-compare?scope=payments&from=2025-q4&to=2026-q2',
    );
    // from and to are meaningless without a scope: they are left out.
    expect(compareAddress(undefined, '2025-q4', '2026-q2')).toBe('/reports/samm-compare');
    expect(riskRegisterAddress()).toBe('/reports/risk-register');
    expect(riskRegisterAddress('audit-2026-03')).toBe('/reports/risk-register?as-of=audit-2026-03');
  });

  it('refuses a value the address would not admit', () => {
    expect(() => riskRegisterAddress('no spaces')).toThrow();
  });
});

describe('the value of as-of', () => {
  it('admits a day and the name of a tag, and no other form', () => {
    expect(isAsOfText('2026-03-01')).toBe(true);
    expect(isAsOfText('risks/R-012/v2')).toBe(true);
    expect(isAsOfText('')).toBe(false);
    expect(isAsOfText('-leading')).toBe(false);
    expect(isAsOfText('two words')).toBe(false);
    expect(isAsOfText('a'.repeat(129))).toBe(false);
  });

  it('tells a day from a tag by its form', () => {
    expect(isDateText('2026-03-01')).toBe(true);
    expect(isDateText('audit-2026-03')).toBe(false);
  });

  it('words every code of the refusal', () => {
    expect(asOfErrorKey('FUTURE')).toBe('reports.risk.asof.future');
    expect(asOfErrorKey('UNKNOWN_TAG')).toBe('reports.risk.asof.unknown-tag');
    expect(asOfErrorKey('PATTERN')).toBe('reports.risk.asof.pattern');
    expect(asOfErrorKey('SOMETHING_ELSE')).toBe('reports.risk.asof.pattern');
  });
});

describe('the day of a commit', () => {
  it('is the calendar day in UTC, whatever the zone of the reader', () => {
    expect(utcDay('2026-06-18T23:30:00Z')).toBe('2026-06-18');
    expect(utcDay('2026-06-19T01:30:00+02:00')).toBe('2026-06-18');
    expect(utcDay('not a time')).toBe('not a time');
  });
});

describe('the words of a status', () => {
  it('draws a review in date as success and the others as neutral dots', () => {
    expect(statusTone('ok')).toBe('success');
    expect(statusTone('unreleased')).toBe('neutral');
  });

  it('marks the two highest ratings and leaves the others quiet', () => {
    expect(ratingTone('critical')).toBe('danger');
    expect(ratingTone('high')).toBe('attention');
    expect(ratingTone('medium')).toBe('neutral');
    expect(ratingTone('low')).toBe('neutral');
  });

  it('reads the months of a review interval', () => {
    expect(intervalMonths('P6M')).toBe(6);
    expect(intervalMonths('P24M')).toBe(24);
    expect(intervalMonths('P1Y')).toBeNull();
    expect(intervalMonths('')).toBeNull();
  });

  it('ranks the highest protection need first, by the levels the service schema declares', () => {
    const levels = enumValues(SERVICE_SCHEMA, protectionLevelPointer('confidentiality'));
    expect(levels).toEqual(['normal', 'high', 'very-high']);
    expect(needRank('very-high', levels)).toBe(0);
    expect(needRank('high', levels)).toBe(1);
    expect(needRank('normal', levels)).toBe(2);
    expect(needRank('extreme', levels)).toBe(3);
    expect(needRank('high', [])).toBe(0);
  });

  it('reads the levels of every dimension from the schema and their names from the served directory labels', () => {
    for (const dimension of ['confidentiality', 'integrity', 'availability']) {
      const levels = enumValues(SERVICE_SCHEMA, protectionLevelPointer(dimension));
      const labels = labelsOf(DIRECTORY_LABELS, protectionLevelLabels(dimension));
      expect(labels.map((descriptor) => descriptor.id)).toEqual(levels);
      expect(enumOptions(levels, labels, 'de').map((option) => option.label)).toEqual([
        'Normal',
        'Hoch',
        'Sehr hoch',
      ]);
    }
    expect(protectionLevelPointer('integrity')).toBe(
      '/properties/protection-needs/properties/integrity',
    );
    expect(protectionLevelLabels('integrity')).toBe('service.protection-needs.integrity');
  });
});

describe('the figures of the summary', () => {
  const summary = bodyOf({ body_file: 'reports-summary-workshop.json' }) as ReportsSummary;

  it('counts the risks per rating of the served schema as before, and the threats as before', () => {
    const ratings = enumValues(RISK_SCHEMA, '/properties/rating');
    expect(ratings).toEqual(['low', 'medium', 'high', 'critical']);
    const { risks, threatModels } = summary;
    if (!risks || !threatModels) {
      throw new Error('the summary of the workshop scenario has no risks or no threat models');
    }
    const byRating = risks.byRating as Record<string, number>;
    expect(ratings.map((rating) => byRating[rating] ?? 0)).toEqual([1, 2, 3, 1]);
    expect(ratings.reduce((sum, rating) => sum + (byRating[rating] ?? 0), 0)).toBe(risks.entries);
    expect(risks.entries).toBe(7);
    expect(threatModels.openThreats).toBe(13);
    expect(threatModels.untreatedThreats).toBe(10);
  });
});

describe('the order of the threat evaluation', () => {
  const rows = [model('b', 'Beta', 2, 1), model('a', 'alpha', 5, 0), model('c', 'Gamma', 5, 4)];

  it('keeps the order of the server for the review due', () => {
    expect(sortModels(rows, 'due', 'en').map((row) => row.service.id)).toEqual(['b', 'a', 'c']);
  });

  it('orders by the name of the service without regard to case', () => {
    expect(sortModels(rows, 'service', 'en').map((row) => row.service.id)).toEqual(['a', 'b', 'c']);
  });

  it('orders by the most open threats, then the name', () => {
    expect(sortModels(rows, 'open', 'en').map((row) => row.service.id)).toEqual(['a', 'c', 'b']);
  });

  it('orders by the most untreated threats', () => {
    expect(sortModels(rows, 'untreated', 'en').map((row) => row.service.id)).toEqual([
      'c',
      'b',
      'a',
    ]);
  });

  it('does not change the list it was given', () => {
    const before = rows.map((row) => row.service.id);
    sortModels(rows, 'service', 'en');
    expect(rows.map((row) => row.service.id)).toEqual(before);
  });
});

describe('the arithmetic of the charts', () => {
  it('gives five slots and none to a sixth series', () => {
    expect([0, 1, 2, 3, 4].map(slotOf)).toEqual([1, 2, 3, 4, 5]);
    expect(slotOf(5)).toBeNull();
    expect(slotOf(-1)).toBeNull();
  });

  it('counts days without the time zone', () => {
    expect(dayNumber('1970-01-02')).toBe(1);
    expect(daysBetween('2026-11-26', '2026-12-01')).toBe(5);
    expect(daysBetween('2026-12-01', '2026-11-26')).toBe(-5);
  });

  it('keeps the labels that fit, the first and the last before the rest', () => {
    const ticks = [0, 1, 2, 3, 4].map((x) => ({ x, label: 'Q1 2026' }));
    // 100 px apart: every label of 7 characters fits.
    expect(thinTicks(ticks, (x) => x * 100)).toHaveLength(5);
    // 30 px apart: only labels whose centres are 56 px apart or more stay, the ends first.
    const thin = thinTicks(ticks, (x) => x * 30);
    expect(thin[0]).toBe(ticks[0]);
    expect(thin.at(-1)).toBe(ticks[4]);
    expect(thin.length).toBeLessThan(5);
  });

  it('gives way with the last label when the ends clash', () => {
    const ticks = [0, 1, 2].map((x) => ({ x, label: 'a long label' }));
    expect(thinTicks(ticks, (x) => x * 5)).toEqual([ticks[0]]);
  });

  it('measures a label that would leave the figure where it is drawn, at the edge', () => {
    // Centres 80 px apart clear each other (labels of 62 px and a gap of 12), unless the edge pushes the last inwards.
    const ticks = [
      { x: 0, label: 'abcdefghij' },
      { x: 1, label: 'abcdefghij' },
      { x: 2, label: 'abcdefghij' },
    ];
    const position = (x: number) => 40 + x * 80;
    expect(thinTicks(ticks, position)).toHaveLength(3);
    expect(thinTicks(ticks, position, 210).map((tick) => tick.x)).toEqual([0, 2]);
  });

  it('leaves a single label alone', () => {
    const ticks = [{ x: 0, label: 'a' }];
    expect(thinTicks(ticks, () => 0)).toBe(ticks);
  });

  it('checks two labels against each other too', () => {
    const wide = [
      { x: 0, label: 'a label of 20 chars' },
      { x: 1, label: 'a label of 20 chars' },
    ];
    // 154 px apart on a figure of 240 px: the two labels of about 112 px do not fit side by side.
    expect(thinTicks(wide, (x) => 28 + x * 154, 240)).toEqual([wide[0]]);
    // Short labels at the same positions still both stay.
    const short = [
      { x: 0, label: 'Q1' },
      { x: 1, label: 'Q2' },
    ];
    expect(thinTicks(short, (x) => 28 + x * 154, 240)).toEqual(short);
  });

  it('moves labels that stand close together apart and leaves the others', () => {
    // Two at the same place, one far away in x, one far away in y.
    const placed = placeLabels([
      { x: 100, y: 50 },
      { x: 100, y: 52 },
      { x: 300, y: 51 },
      { x: 100, y: 120 },
    ]);
    expect(placed[0]).toBe(50);
    expect(placed[1]).toBe(63);
    expect(placed[2]).toBe(51);
    expect(placed[3]).toBe(120);
  });

  it('moves a cascade that would leave the room up instead of down', () => {
    const placed = placeLabels(
      [
        { x: 100, y: 180 },
        { x: 100, y: 182 },
        { x: 100, y: 184 },
        { x: 100, y: 186 },
      ],
      13,
      40,
      192,
    );
    expect(placed).toEqual([153, 166, 179, 192]);
  });

  it('keeps the order of the labels it was given', () => {
    const placed = placeLabels([
      { x: 0, y: 90 },
      { x: 0, y: 10 },
    ]);
    expect(placed).toEqual([90, 10]);
  });
});

describe('linkTarget', () => {
  it('keeps the addresses of the app, with the revision of an entry', () => {
    expect(linkTarget(riskAddresses.riskAddress('r-004', 'v1'))).toBe(
      riskAddresses.riskAddress('r-004', 'v1'),
    );
    expect(linkTarget('/reports/risk-register?as-of=2026-03-01')).toBe(
      '/reports/risk-register?as-of=2026-03-01',
    );
  });

  it('refuses what is not an address of the app', () => {
    for (const bad of [
      'javascript:alert(1)',
      'https://example.org/isms/risks/r-004',
      '//example.org/isms/risks/r-004',
      '/isms/risks/r-004?at=<script>',
      '/isms/risks/r-004?next=https://example.org',
      '',
      null,
      undefined,
    ]) {
      expect(linkTarget(bad)).toBeNull();
    }
  });
});
