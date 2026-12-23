import { describe, expect, it } from 'vitest';
import type {
  CatalogEntry,
  CategorySchema,
  CategoryStates,
  JsonSchema,
  LabelsAnswer,
  ValueDescriptor,
} from '../api/types';
import { loadMessages } from '../../test/catalogue-fixture';
import { bodyOf } from '../test/scenarioFetch';
import {
  catalogLabel,
  descriptorOf,
  descriptorOptions,
  enumOptions,
  enumValues,
  fieldLabels,
  isOffered,
  labelsOf,
  servedLabel,
  stateWord,
  statesOf,
  valueLabel,
} from './choices';

/**
 * The one place that turns what the server serves into the options of a choice and the label of a value (AUN-WEB-4,
 * Choices by Their Source): the `enum` of a schema with the served labels, the entries of a catalog and the workflow
 * states of a document type. The fixtures are the mock's, so the web app sees what the mock serves.
 */
const ISMS_SCHEMA = bodyOf({ body_file: 'categories-isms-schema.json' }) as CategorySchema;
const RISK_SCHEMA = ISMS_SCHEMA.kinds.find((kind) => kind.id === 'risk')?.schema;
const ISMS_LABELS = bodyOf({ body_file: 'module-isms.json' }) as LabelsAnswer;
const ISMS_STATES = bodyOf({ body_file: 'categories-isms-states.json' }) as CategoryStates;

const descriptor = (id: string, en?: string, de?: string): ValueDescriptor => ({
  id,
  ...(en === undefined && de === undefined
    ? {}
    : { name: { ...(en === undefined ? {} : { en }), ...(de === undefined ? {} : { de }) } }),
});

describe('the values of an enum', () => {
  it('reads the enum at the pointer in its declared order', () => {
    expect(enumValues(RISK_SCHEMA, '/properties/rating')).toEqual([
      'low',
      'medium',
      'high',
      'critical',
    ]);
    expect(enumValues(RISK_SCHEMA, '/properties/treatment')).toEqual([
      'mitigate',
      'accept',
      'transfer',
      'avoid',
    ]);
  });

  it('reads none where the schema or the pointer holds no enum', () => {
    expect(enumValues(null, '/properties/rating')).toEqual([]);
    expect(enumValues(undefined, '/properties/rating')).toEqual([]);
    expect(enumValues(RISK_SCHEMA, '/properties/unknown')).toEqual([]);
    expect(enumValues(RISK_SCHEMA, '/properties/rating/enum/0')).toEqual([]);
    expect(
      enumValues({ type: 'object', properties: { a: [] } } as JsonSchema, '/properties/a'),
    ).toEqual([]);
    expect(enumValues({ type: 'string' } as JsonSchema, '')).toEqual([]);
  });

  it('keeps only the text values of an enum', () => {
    const schema = {
      type: 'object',
      properties: { a: { enum: ['x', 1, null, 'y'] } },
    } as JsonSchema;
    expect(enumValues(schema, '/properties/a')).toEqual(['x', 'y']);
    expect(enumValues({ enum: 'x' } as unknown as JsonSchema, '')).toEqual([]);
  });
});

describe('the served labels', () => {
  it('reads the descriptors of a field in the served order', () => {
    expect(labelsOf(ISMS_LABELS, 'risk.rating').map((entry) => entry.id)).toEqual([
      'low',
      'medium',
      'high',
      'critical',
    ]);
  });

  it('reads none for a field the answer lacks, an answer not read, or a list that is none', () => {
    expect(labelsOf(ISMS_LABELS, 'risk.unknown')).toEqual([]);
    expect(labelsOf(null, 'risk.rating')).toEqual([]);
    expect(labelsOf(undefined, 'risk.rating')).toEqual([]);
    expect(labelsOf({ labels: { a: 'x' as never } }, 'a')).toEqual([]);
  });

  it('drops a descriptor without an id', () => {
    const answer = { labels: { a: [{ id: 'x' }, {} as ValueDescriptor, null as never] } };
    expect(labelsOf(answer, 'a')).toEqual([{ id: 'x' }]);
  });
});

describe('the words the app keeps for a value the server serves no label for', () => {
  /**
   * @param element the element of a module's labels, `<document type>.<path of the field>`
   * @param value a value of its enum
   * @returns the catalogue key of the app's own word for it
   */
  const fallbackKey = (element: string, value: string): string => {
    const [kind, ...at] = element.split('.');
    return `category.isms.${kind}.field.${at.join('.')}.option.${value}`;
  };

  it.each(['en', 'de'] as const)(
    'agree in %s with the labels the ISMS module serves, the severity of an audit finding among them',
    (lang) => {
      const words = loadMessages(lang);
      const differing = Object.entries(ISMS_LABELS.labels).flatMap(([element, values]) =>
        values
          .filter((value) => words[fallbackKey(element, value.id)] !== value.name?.[lang])
          .map((value) => fallbackKey(element, value.id)),
      );
      expect(differing).toEqual([]);
      expect(Object.keys(ISMS_LABELS.labels)).toContain('audit-report.findings.severity');
    },
  );

  it('calls the severities of an audit finding in German as the module does', () => {
    const words = loadMessages('de');
    const severity = (value: string) => words[fallbackKey('audit-report.findings.severity', value)];
    expect([severity('major'), severity('minor'), severity('observation')]).toEqual([
      'Hauptabweichung',
      'Nebenabweichung',
      'Beobachtung',
    ]);
  });
});

describe('the workflow states', () => {
  it('reads the states of a document type in the order of its workflow', () => {
    expect(statesOf(ISMS_STATES, 'risk').map((state) => state.id)).toEqual([
      'draft',
      'in-review',
      'released',
    ]);
    expect(statesOf(ISMS_STATES, 'policy').map((state) => state.id)).toEqual([
      'draft',
      'in-review',
      'released',
    ]);
  });

  it('reads none for a document type the answer lacks or an answer not read', () => {
    expect(statesOf(ISMS_STATES, 'unknown')).toEqual([]);
    expect(statesOf(null, 'risk')).toEqual([]);
    expect(statesOf(undefined, 'risk')).toEqual([]);
    expect(statesOf({ category: 'x', kinds: [{ id: 'k', states: 'x' as never }] }, 'k')).toEqual(
      [],
    );
  });

  it('offers the states with their served names, in both languages', () => {
    const states = statesOf(ISMS_STATES, 'risk');
    expect(descriptorOptions(states, 'en')).toEqual([
      { value: 'draft', label: 'Draft' },
      { value: 'in-review', label: 'In review' },
      { value: 'released', label: 'Released' },
    ]);
    expect(descriptorOptions(states, 'de').map((option) => option.label)).toEqual([
      'Entwurf',
      'In Prüfung',
      'Freigegeben',
    ]);
  });

  it('falls back to the other language, then to the plain id', () => {
    expect(
      descriptorOptions([descriptor('a', undefined, 'Nur deutsch'), descriptor('b')], 'en'),
    ).toEqual([
      { value: 'a', label: 'Nur deutsch' },
      { value: 'b', label: 'b' },
    ]);
  });
});

describe('the label of a value', () => {
  const ratings = labelsOf(ISMS_LABELS, 'risk.rating');

  it('names the value in the user language', () => {
    expect(valueLabel('critical', ratings, 'en')).toBe('Critical');
    expect(valueLabel('critical', ratings, 'de')).toBe('Kritisch');
  });

  it('falls back to the other language, then to the plain id', () => {
    const only = [descriptor('x', 'Only English'), descriptor('y', '  ')];
    expect(valueLabel('x', only, 'de')).toBe('Only English');
    expect(valueLabel('y', only, 'en')).toBe('y');
    expect(valueLabel('severe', ratings, 'en')).toBe('severe');
    expect(valueLabel('low', [], 'en')).toBe('low');
  });

  it('finds the descriptor of a value, and none for one the descriptors do not name', () => {
    expect(descriptorOf('high', ratings)?.color).toBe('orange');
    expect(descriptorOf('severe', ratings)).toBeNull();
  });
});

describe('the options of an enum', () => {
  it('takes the set and the order from the schema and the label from the served descriptor', () => {
    const values = enumValues(RISK_SCHEMA, '/properties/rating');
    const labels = labelsOf(ISMS_LABELS, 'risk.rating');
    expect(enumOptions(values, labels, 'en')).toEqual([
      { value: 'low', label: 'Low' },
      { value: 'medium', label: 'Medium' },
      { value: 'high', label: 'High' },
      { value: 'critical', label: 'Critical' },
    ]);
    expect(enumOptions(values, labels, 'de').map((option) => option.label)).toEqual([
      'Niedrig',
      'Mittel',
      'Hoch',
      'Kritisch',
    ]);
  });

  it('offers a value the labels do not name by its plain id, and no label the schema does not declare', () => {
    const labels = [descriptor('b', 'Bee'), descriptor('z', 'Zed')];
    expect(enumOptions(['a', 'b'], labels, 'en')).toEqual([
      { value: 'a', label: 'a' },
      { value: 'b', label: 'Bee' },
    ]);
    expect(enumOptions([], labels, 'en')).toEqual([]);
  });
});

describe('the name of a catalog entry', () => {
  const entries: CatalogEntry[] = [
    { id: 'containment', name: { en: 'Containment', de: 'Eindämmung' } },
    { id: 'legacy', name: { en: 'Legacy action', de: 'Alte Maßnahme' }, retired: true },
    { id: 'recovery', name: 'Recovery' },
    { id: 'other', name: { de: 'Sonstiges' } },
    { id: 'blank', name: '  ' },
  ];

  it('names an entry, a retired one as any other, and an unknown id by itself', () => {
    expect(catalogLabel('legacy', entries, 'en')).toBe('Legacy action');
    expect(catalogLabel('containment', entries, 'de')).toBe('Eindämmung');
    expect(catalogLabel('other', entries, 'en')).toBe('Sonstiges');
    expect(catalogLabel('gone', entries, 'en')).toBe('gone');
    expect(catalogLabel('blank', entries, 'en')).toBe('blank');
  });

  it('names the entries of a served module catalog', () => {
    const served = bodyOf({ body_file: 'catalogs-response-action.json' }) as {
      entries: CatalogEntry[];
    };
    expect(served.entries.length).toBeGreaterThan(0);
    for (const entry of served.entries) {
      expect(catalogLabel(entry.id, served.entries, 'en')).not.toBe('');
    }
  });
});

describe('a value handed back', () => {
  it('is offered when it is one of the options or of their plain values', () => {
    const options = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ];
    expect(isOffered('a', options)).toBe(true);
    expect(isOffered('c', options)).toBe(false);
    expect(isOffered('b', ['a', 'b'])).toBe(true);
    expect(isOffered('', [])).toBe(false);
  });
});

describe('the served labels of the fields of a form', () => {
  it('reads the descriptors of a field by its path under the root of the form', () => {
    const labels = fieldLabels(ISMS_LABELS, 'risk');
    const served = ISMS_LABELS.labels['risk.rating'];
    expect(served.length).toBeGreaterThan(0);
    expect(labels(['rating'])).toEqual(served);
    expect(labels(['no-such-field'])).toEqual([]);
    // A root of two parts, as the model of a threat model and a stage of an incident have one.
    const nested = fieldLabels({ labels: { 'a.b.c.d': [descriptor('x', 'Ex')] } }, 'a.b');
    expect(nested(['c', 'd'])).toEqual([descriptor('x', 'Ex')]);
  });

  it('reads none for a field without served labels and for an answer that is not read', () => {
    expect(fieldLabels(ISMS_LABELS, 'risk')(['title'])).toEqual([]);
    expect(fieldLabels(null, 'risk')(['rating'])).toEqual([]);
    expect(fieldLabels(undefined, 'risk')(['rating'])).toEqual([]);
  });

  it('names a value by its served label in the user language, then in the other one', () => {
    const served = [descriptor('high', 'High', 'Hoch'), descriptor('low', undefined, 'Niedrig')];
    expect(servedLabel('high', served, 'de')).toBe('Hoch');
    expect(servedLabel('high', served, 'en')).toBe('High');
    expect(servedLabel('low', served, 'en')).toBe('Niedrig');
  });

  it('names no label for a value the server serves none for, and for a value that is no text', () => {
    const served = [descriptor('high', 'High'), descriptor('bare')];
    expect(servedLabel('medium', served, 'en')).toBeNull();
    expect(servedLabel('bare', served, 'en')).toBeNull();
    expect(servedLabel(3, served, 'en')).toBeNull();
    expect(servedLabel(true, served, 'en')).toBeNull();
    expect(servedLabel('high', [], 'en')).toBeNull();
  });
});

describe('the word of a workflow state', () => {
  const CATALOGUE = { 'workflow.draft': 'Draft', 'workflow.in-review': 'In review' };

  it('is the served one, in the user language', () => {
    const served = [descriptor('in-review', 'Under review', 'Wird geprüft')];
    expect(stateWord('in-review', served, 'en', CATALOGUE)).toBe('Under review');
    expect(stateWord('in-review', served, 'de', CATALOGUE)).toBe('Wird geprüft');
  });

  it('is the catalogue word where the server serves none for the state', () => {
    expect(stateWord('draft', [], 'en', CATALOGUE)).toBe('Draft');
    expect(stateWord('draft', [descriptor('draft')], 'en', CATALOGUE)).toBe('Draft');
  });

  it('is the plain id, never a key, for a state neither names', () => {
    expect(stateWord('approved', [], 'en', CATALOGUE)).toBe('approved');
    expect(stateWord('approved', [descriptor('draft', 'Draft')], 'en', CATALOGUE)).toBe('approved');
    // A state named like a property of every object finds no word in the catalogue either.
    expect(stateWord('constructor', [], 'en', {})).toBe('constructor');
  });

  it('reads the served words of the mock for every state of a document type', () => {
    for (const state of statesOf(ISMS_STATES, 'risk')) {
      expect(stateWord(state.id, statesOf(ISMS_STATES, 'risk'), 'en', {})).toBe(state.name?.en);
    }
  });
});
