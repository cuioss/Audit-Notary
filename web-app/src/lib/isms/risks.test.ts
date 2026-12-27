import { get } from 'svelte/store';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors';
import type { CategorySchema, CategoryStates, RegisterRisk } from '../api/types';
import { descriptorOptions, enumOptions, enumValues, statesOf } from '../choices/choices';
import { bodyOf } from '../test/scenarioFetch';
import { isTransferable, threatOrigin } from '../threats/model';
import { clearUnrecorded, markUnrecorded, unrecorded } from './pending';
import {
  ISMS_RISKS,
  NO_FILTER,
  RISK_ROUTES,
  entryOf,
  filterRisks,
  idOf,
  inReviewCount,
  isFiltered,
  newRiskAddress,
  originRefusalKey,
  ratingChoice,
  riskAddress,
  riskCompareAddress,
  riskOfRefusal,
  riskReleaseAddress,
  stateChoice,
  treatmentChoice,
  tryNewRiskAddress,
} from './risks';

/**
 * What the lens ISMS knows of the risk register (rest-api.adoc, ISMS Requests): the addresses, the number and the address
 * segment, the filters, what a refusal of an origin names, and the risks whose transfer is not written yet.
 */
const GAP = 'samm-assessments:assessment/payments-2026-q2#st';

/** The schema of the document type `risk` as the mock serves it, whose `enum`s are what the filters offer. */
const RISK_SCHEMA = (
  bodyOf({ body_file: 'categories-isms-schema.json' }) as CategorySchema
).kinds.find((kind) => kind.id === 'risk')?.schema;

/** The workflow states of the document type `risk` as the mock serves them. */
const RISK_STATES = statesOf(
  bodyOf({ body_file: 'categories-isms-states.json' }) as CategoryStates,
  'risk',
);

/** The options of the three filters, as a view builds them from the served schema and states. */
const RATINGS = enumOptions(enumValues(RISK_SCHEMA, '/properties/rating'), [], 'en');
const TREATMENTS = enumOptions(enumValues(RISK_SCHEMA, '/properties/treatment'), [], 'en');
const STATES = descriptorOptions(RISK_STATES, 'en');

function risk(over: Partial<RegisterRisk>): RegisterRisk {
  return {
    id: 'R-001',
    entry: 'r-001',
    title: 'A risk',
    state: 'released',
    version: 1,
    rating: 'high',
    treatment: 'mitigate',
    owner: null,
    reviewDue: null,
    reviewStatus: 'none',
    origin: null,
    requested: false,
    updatedAt: '2026-11-01T10:00:00Z',
    updatedBy: { pseudonym: 'p-1', name: 'A' },
    release: null,
    address: '/isms/risks/r-001',
    ...over,
  };
}

describe('the addresses', () => {
  it('writes the number as the address segment and back', () => {
    expect(entryOf('R-018')).toBe('r-018');
    expect(idOf('r-018')).toBe('R-018');
    expect(riskAddress('R-018')).toBe('/isms/risks/r-018');
    expect(riskAddress('R-018', 'v2')).toBe('/isms/risks/r-018?at=v2');
    expect(riskReleaseAddress('R-018')).toBe('/isms/risks/r-018/release');
  });

  it('writes the comparison with the releases that were chosen, and none of the ones that were not', () => {
    expect(riskCompareAddress('R-004')).toBe('/isms/risks/r-004/compare');
    expect(riskCompareAddress('R-004', 'v1')).toBe('/isms/risks/r-004/compare?from=v1');
    expect(riskCompareAddress('R-004', 'v2', 'v3')).toBe('/isms/risks/r-004/compare?from=v2&to=v3');
    expect(riskCompareAddress('R-004', null, 'v3')).toBe('/isms/risks/r-004/compare?to=v3');
  });

  it('writes the origin of a new risk percent-encoded, and none without one', () => {
    expect(newRiskAddress()).toBe('/isms/risks/new');
    expect(newRiskAddress(null)).toBe('/isms/risks/new');
    expect(newRiskAddress(GAP)).toBe(
      '/isms/risks/new?origin=samm-assessments%3Aassessment%2Fpayments-2026-q2%23st',
    );
  });

  it('answers none for an origin the address does not admit, so that what the server wrote never breaks a page', () => {
    expect(tryNewRiskAddress(GAP)).toBe(newRiskAddress(GAP));
    expect(tryNewRiskAddress('catalogs/service/payment-api')).toBeNull();
  });

  it('draws the register, a new risk and a risk, and not the release or the comparison, as columns of the lens', () => {
    expect(RISK_ROUTES).toEqual(['isms.risks', 'isms.risks.new', 'isms.risk']);
  });

  it('knows the one document type of the register in its own repository', () => {
    expect(ISMS_RISKS.id).toBe('isms');
    expect(ISMS_RISKS.generic).toBe(false);
    expect(ISMS_RISKS.kinds).toEqual([{ id: 'risk', repository: 'isms-register' }]);
  });
});

describe('the filters of the register', () => {
  const list = [
    risk({ id: 'R-001', rating: 'low', treatment: 'accept', state: 'released' }),
    risk({ id: 'R-002', rating: 'high', treatment: 'mitigate', state: 'in-review' }),
    risk({ id: 'R-003', rating: 'high', treatment: null, state: 'draft' }),
    risk({ id: 'R-004', rating: null, treatment: null, state: 'draft' }),
  ];

  it('lets everything pass without a filter, in the order of the list', () => {
    expect(isFiltered(NO_FILTER)).toBe(false);
    expect(filterRisks(list, NO_FILTER).map((entry) => entry.id)).toEqual([
      'R-001',
      'R-002',
      'R-003',
      'R-004',
    ]);
  });

  it('narrows by each of the three and by them together', () => {
    expect(filterRisks(list, { ...NO_FILTER, rating: 'high' }).map((entry) => entry.id)).toEqual([
      'R-002',
      'R-003',
    ]);
    expect(
      filterRisks(list, { ...NO_FILTER, treatment: 'accept' }).map((entry) => entry.id),
    ).toEqual(['R-001']);
    expect(filterRisks(list, { ...NO_FILTER, state: 'draft' }).map((entry) => entry.id)).toEqual([
      'R-003',
      'R-004',
    ]);
    expect(
      filterRisks(list, { rating: 'high', treatment: '', state: 'draft' }).map((entry) => entry.id),
    ).toEqual(['R-003']);
    expect(isFiltered({ ...NO_FILTER, state: 'draft' })).toBe(true);
    expect(isFiltered({ ...NO_FILTER, rating: 'low' })).toBe(true);
    expect(isFiltered({ ...NO_FILTER, treatment: 'avoid' })).toBe(true);
  });

  it('offers the values the mock serves, in their declared order', () => {
    expect(RATINGS.map((option) => option.value)).toEqual(['low', 'medium', 'high', 'critical']);
    expect(TREATMENTS.map((option) => option.value)).toEqual([
      'mitigate',
      'accept',
      'transfer',
      'avoid',
    ]);
    expect(STATES.map((option) => option.value)).toEqual(['draft', 'in-review', 'released']);
    expect(STATES.map((option) => option.label)).toEqual(['Draft', 'In review', 'Released']);
  });

  it('takes a value of a select for a filter only when it is one of the options offered', () => {
    expect(ratingChoice('critical', RATINGS)).toBe('critical');
    expect(ratingChoice('severe', RATINGS)).toBe('');
    expect(treatmentChoice('transfer', TREATMENTS)).toBe('transfer');
    expect(treatmentChoice('ignore', TREATMENTS)).toBe('');
    expect(stateChoice('in-review', STATES)).toBe('in-review');
    expect(stateChoice('draft', STATES)).toBe('draft');
    expect(stateChoice('released', STATES)).toBe('released');
    expect(stateChoice('closed', STATES)).toBe('');
  });

  it('takes no value while nothing is offered, and accepts the plain values of the options as well', () => {
    expect(ratingChoice('critical', [])).toBe('');
    expect(stateChoice('draft', [])).toBe('');
    expect(treatmentChoice('avoid', ['accept', 'avoid'])).toBe('avoid');
    expect(treatmentChoice('mitigate', ['accept', 'avoid'])).toBe('');
  });

  it('counts the entries in review', () => {
    expect(inReviewCount(list)).toBe(1);
    expect(inReviewCount([])).toBe(0);
  });
});

describe('a refused origin', () => {
  it('names the risk that has the origin already, as the server wrote it', () => {
    const error = new ApiError('ORIGIN_HAS_RISK', 409, [], {
      risk: { id: 'R-015', entry: 'r-015', title: 'A risk', address: '/isms/risks/r-015' },
    });
    expect(riskOfRefusal(error)).toEqual({
      id: 'R-015',
      entry: 'r-015',
      title: 'A risk',
      address: '/isms/risks/r-015',
    });
  });

  it('names none for a refusal that carries none, or a risk that is not one', () => {
    expect(riskOfRefusal(new ApiError('ORIGIN_NOT_A_GAP', 409, [], {}))).toBeNull();
    expect(riskOfRefusal(new ApiError('ORIGIN_HAS_RISK', 409, [], { risk: 'R-015' }))).toBeNull();
    expect(riskOfRefusal(new ApiError('ORIGIN_HAS_RISK', 409, [], { risk: null }))).toBeNull();
    expect(
      riskOfRefusal(new ApiError('ORIGIN_HAS_RISK', 409, [], { risk: { id: 'R-015' } })),
    ).toBeNull();
  });

  it('has the words of the page for each refusal of an origin, and none for another outcome', () => {
    expect(originRefusalKey(new ApiError('ORIGIN_HAS_RISK', 409))).toBe('isms.new.origin.has-risk');
    expect(originRefusalKey(new ApiError('ORIGIN_NOT_RELEASED', 409))).toBe(
      'isms.new.origin.not-released',
    );
    expect(originRefusalKey(new ApiError('ORIGIN_NOT_A_GAP', 409))).toBe(
      'isms.new.origin.not-a-gap',
    );
    expect(originRefusalKey(new ApiError('ORIGIN_NOT_TRANSFERABLE', 409))).toBe(
      'isms.new.origin.not-transferable',
    );
    expect(originRefusalKey(new ApiError('NOT_FOUND', 404))).toBeNull();
  });
});

describe('the threats that may be transferred', () => {
  const threat = (status: string, extra: Record<string, unknown> = {}) => ({
    id: 'T-01',
    name: 'A threat',
    risk: { likelihood: 50, impact: 50 },
    attributes: { status, ...extra },
  });
  const treating = [
    { id: 'M-01', name: 'A measure', riskReduction: 50, attributes: { threat: 'T-01' } },
  ];
  /** The statuses of a threat the mock's threat-model schema declares. */
  const known = enumValues(
    (bodyOf({ body_file: 'categories-threat-models-schema.json' }) as CategorySchema).kinds.find(
      (kind) => kind.id === 'threat-model',
    )?.schema,
    '/properties/model/properties/threats/items/properties/attributes/properties/status',
  );

  it('is an accepted threat, or an open one with no countermeasure', () => {
    expect(known).toEqual(['open', 'mitigated', 'accepted']);
    expect(isTransferable(threat('accepted') as never, [], known)).toBe(true);
    expect(isTransferable(threat('accepted') as never, treating as never, known)).toBe(true);
    expect(isTransferable(threat('open') as never, [], known)).toBe(true);
  });

  it('is no threat that has a countermeasure while it is open, is mitigated, or is transferred already', () => {
    expect(isTransferable(threat('open') as never, treating as never, known)).toBe(false);
    expect(isTransferable(threat('mitigated') as never, [], known)).toBe(false);
    expect(
      isTransferable(
        threat('accepted', { transferred: 'isms-register:risk/R-009' }) as never,
        [],
        known,
      ),
    ).toBe(false);
  });

  it('reads a status the schema does not declare as open', () => {
    expect(isTransferable(threat('accepted') as never, [], ['open', 'mitigated'])).toBe(true);
    expect(isTransferable(threat('accepted') as never, treating as never, ['open'])).toBe(false);
  });

  it('names the origin of the risk by the document and the threat', () => {
    expect(threatOrigin('payment-api-checkout-flow', 'T-02')).toBe(
      'threat-models:threat-model/payment-api-checkout-flow#T-02',
    );
  });
});

describe('the risks whose transfer is not written yet', () => {
  it('remembers a number until it is cleared, and a clear of one that was never marked changes nothing', () => {
    markUnrecorded('R-043');
    markUnrecorded('R-044');
    expect([...get(unrecorded)]).toEqual(['R-043', 'R-044']);
    clearUnrecorded('R-043');
    clearUnrecorded('R-999');
    expect([...get(unrecorded)]).toEqual(['R-044']);
    clearUnrecorded('R-044');
    expect(get(unrecorded).size).toBe(0);
  });
});
