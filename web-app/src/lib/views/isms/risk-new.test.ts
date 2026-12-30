import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const navigation = vi.hoisted(() => ({
  callback: null as null | ((navigation: unknown) => void),
  goto: vi.fn(),
}));

vi.mock('$app/navigation', () => ({
  beforeNavigate: (callback: (navigation: unknown) => void) => {
    navigation.callback = callback;
  },
  afterNavigate: () => {},
  goto: navigation.goto,
}));

import { get } from 'svelte/store';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import { unrecorded } from '../../isms/pending';
import { breadcrumb } from '../../stores/breadcrumb';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import RisksView from './RisksView.svelte';
import * as threatAddresses from '../../threats/model';
import * as ismsModel from '../../isms/model';
import * as riskAddresses from '../../isms/risks';
import {
  PAYMENTS,
  PAYMENTS_2026_Q2,
  PAYMENTS_2026_Q2_DOCUMENT,
  PAYMENTS_2026_Q4_DOCUMENT,
} from '../../test/sammIds';

/**
 * A new risk (UC-ISMS-2, UC-SAMM-6, UC-TM-3) against the `risk-*` states of the `workshop` profile and against `read-only`
 * (AUN-TEST-1): the form with its value held in the page and no number before the first save, the first save and the number
 * the server assigns, the form that starts from a gap or a threat, what a refused origin says in place of the form, the
 * refusals of the create, and the question before the page is left. The day is the mock's, 2026-11-26.
 */
const GAP_SM = `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#sm`;
const THREAT_T02 = 'threat-models/service/payment-api/model/checkout-flow/threat/T-02';
const THREAT_T09 = 'threat-models/service/payment-api/model/checkout-flow/threat/T-09';

beforeEach(() => {
  navigation.callback = null;
  navigation.goto.mockClear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  vi.restoreAllMocks();
  resetKit();
});

/** Opens the new-risk address. */
async function open(
  profile = 'workshop',
  origin?: string,
  lang: 'en' | 'de' = 'en',
): Promise<Kit & { onnavigate: ReturnType<typeof vi.fn> }> {
  const kit = await useProfile(profile, lang);
  const onnavigate = vi.fn();
  render(RisksView, {
    route: 'isms.risks.new',
    params: {},
    query: origin ? { origin } : {},
    onnavigate,
  });
  return { ...kit, onnavigate };
}

const title = () => screen.getByLabelText(/^Title/) as HTMLInputElement;

/** Waits until the form shows the title the server prepared, which says that the draft was read. */
const prepared = (text: string) => vi.waitFor(() => expect(title().value).toContain(text));

const creates = (kit: Kit) =>
  kit.bodies.filter((entry) => entry.request === 'POST /api/v1/documents/isms-register');

/** @returns the words of the option a select shows chosen */
const chosen = (select: HTMLElement) =>
  within(select).getByRole('option', { selected: true }).textContent;

describe('the form of a risk of no origin', () => {
  it('shows the empty form, no number, and nothing to save yet', async () => {
    await open();
    expect(await screen.findByTestId('new-document-sheet')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New risk');
    const sheet = screen.getByTestId('new-document-sheet');
    expect(sheet).toHaveTextContent(
      'The risk gets its number, R\u2011<n>, when you save it for the first time.',
    );
    // The status says once that nothing is kept: the note adds no second sentence of it.
    expect(sheet.textContent?.match(/Nothing is (kept|stored)/g)).toHaveLength(1);
    expect(sheet.textContent).not.toMatch(/R-\d/);
    expect(screen.getByTestId('save-everyone')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByLabelText(/^Rating/)).toBeInTheDocument();
    // The origin is the server's: a form of a risk made from nothing draws no empty line for it.
    expect(screen.getByTestId('new-document-form')).not.toHaveTextContent('No value');
    expect(screen.getByTestId('new-document-form')).not.toHaveTextContent('Made from');
  });

  it('puts the form in the chain of the register, so that the way back is the list', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    expect(breadcrumb).toBeDefined();
    expect(get(breadcrumb)).toEqual([
      { label: 'Risk register', href: ismsModel.REGISTER_ADDRESS },
      { label: 'New risk', href: riskAddresses.newRiskAddress() },
    ]);
  });

  it('holds what is typed in the page and writes nothing before the first save', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Signing keys are not rotated' } });
    expect(
      kit.requests.filter((request) => request.startsWith('PUT') || request.startsWith('POST')),
    ).toEqual([]);
  });

  it('creates the risk with the first save and moves to the address that names its number, in place of this one', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), {
      target: { value: 'Signing keys of the release pipeline are not rotated' },
    });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-043'), {
        replace: true,
      }),
    );
    expect(creates(kit)).toEqual([
      {
        request: 'POST /api/v1/documents/isms-register',
        body: {
          kind: 'risk',
          parts: {
            data: { fields: { '/title': 'Signing keys of the release pipeline are not rotated' } },
          },
        },
      },
    ]);
    expect(get(unrecorded).size).toBe(0);
  });

  it('shows the number the server assigned when it is not the one the register had room for', async () => {
    const kit = await open('workshop#risk-number-taken');
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Quarterly access review is documented' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-044'), {
        replace: true,
      }),
    );
  });

  it('asks before the page is left with what was typed, and not after the first save', async () => {
    const kit = await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Signing keys are not rotated' } });
    const leaving = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(leaving);
    expect(leaving.cancel).toHaveBeenCalled();
    expect(await screen.findByText('Leave this page?')).toBeInTheDocument();
    await fireEvent.click(screen.getByTestId('leave-stay'));
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(kit.onnavigate).toHaveBeenCalled());
    const after = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(after);
    expect(after.cancel).not.toHaveBeenCalled();
  });

  it('leaves the page that holds nothing without asking', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    const leaving = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(leaving);
    expect(leaving.cancel).not.toHaveBeenCalled();
  });
});

describe('the refusals of the first save', () => {
  it('marks the fields the server refused and keeps the text on the page', async () => {
    const kit = await open('workshop#risk-create-invalid');
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Signing keys are not rotated' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(
      await screen.findByText('This reference leads nowhere. Check it or choose another.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('save-state')).toHaveTextContent('Some entries need a correction');
    expect(title()).toHaveValue('Signing keys are not rotated');
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('says that the Git server cannot be reached, and keeps the text', async () => {
    const kit = await open('workshop#isms-git-unavailable');
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Signing keys are not rotated' } });
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByText(/The Git server cannot be reached/)).toBeInTheDocument();
    expect(title()).toHaveValue('Signing keys are not rotated');
    expect(kit.onnavigate).not.toHaveBeenCalled();
  });

  it('leaves for the identity provider when the create asks for step-up, as every create does, and keeps nothing across it', async () => {
    await open();
    await screen.findByTestId('new-document-sheet');
    await fireEvent.input(title(), { target: { value: 'Signing keys are not rotated' } });
    vi.spyOn(apiClient, 'createDocument').mockRejectedValue(
      new ApiError('STEP_UP_REQUIRED', 403, [], { stepUp: '/api/v1/auth/login?step-up=mfa' }),
    );
    const leave = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() => expect(leave).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
  });

  it('tells a refused origin at the create, once the second of two people meets it', async () => {
    await open('workshop', GAP_SM);
    await screen.findByTestId('new-document-sheet');
    vi.spyOn(apiClient, 'createDocument').mockRejectedValue(
      new ApiError('ORIGIN_HAS_RISK', 409, [], {}),
    );
    await fireEvent.click(screen.getByTestId('save-everyone'));
    expect(await screen.findByText('This gap or threat is a risk already.')).toBeInTheDocument();
  });
});

describe('the form that starts from a gap', () => {
  it('reads what the server prepared, shows it in the form, and leaves the rating to the person', async () => {
    const kit = await open('workshop', GAP_SM);
    await prepared('Strategy and Metrics of the Payments scope is below its target');
    expect(kit.requests).toContain(
      `GET /api/v1/isms/risks/draft?origin=${encodeURIComponent(GAP_SM)}`,
    );
    expect(chosen(screen.getByLabelText(/^Treatment/))).toBe('Mitigate');
    expect(chosen(screen.getByLabelText(/^Rating/))).toBe('Choose…');
    expect(screen.getByTestId('new-risk-origin')).toHaveTextContent(
      'A gap of a SAMM scope: Payments 2026 Q2, Strategy and Metrics',
    );
    expect(screen.getByTestId('new-risk-origin-open')).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q2}/practice/sm`,
    );
    expect(screen.getByTestId('save-state')).toHaveTextContent('The suggestion stays on this page');
    expect(
      kit.requests.filter((request) => request.startsWith('POST') || request.startsWith('PUT')),
    ).toEqual([]);
  });

  it('writes nothing before the person saves, and names the origin in the first save', async () => {
    const kit = await open('workshop#risk-origin-gap', GAP_SM);
    await prepared('Strategy and Metrics');
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-043'), {
        replace: true,
      }),
    );
    const [create] = creates(kit);
    expect(create.body).toMatchObject({
      kind: 'risk',
      origin: GAP_SM,
      parts: {
        data: {
          fields: {
            '/title': 'Strategy and Metrics of the Payments scope is below its target',
            '/owner': 'catalogs/team/payments',
            '/treatment': 'mitigate',
          },
        },
      },
    });
    expect(get(unrecorded).size).toBe(0);
  });

  it('does not ask before the page is left while the suggestion is untouched, and asks once it was changed', async () => {
    await open('workshop', GAP_SM);
    await prepared('Strategy and Metrics');
    const first = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(first);
    expect(first.cancel).not.toHaveBeenCalled();
    await fireEvent.input(title(), { target: { value: 'My own title' } });
    const second = { cancel: vi.fn(), willUnload: false, to: { url: new URL('http://x/y') } };
    navigation.callback!(second);
    expect(second.cancel).toHaveBeenCalled();
  });
});

describe('the form that starts from a threat', () => {
  it('prefills an open threat without a treatment, the rating is the person’s', async () => {
    await open('workshop', THREAT_T02);
    await prepared('Account takeover by credential stuffing at checkout');
    expect(chosen(screen.getByLabelText(/^Treatment/))).toBe('Choose…');
    expect(screen.getByTestId('new-risk-origin')).toHaveTextContent(
      'A threat of a threat model: Payment API, checkout flow: T-02',
    );
    expect(screen.getByTestId('new-risk-origin-open')).toHaveAttribute(
      'href',
      threatAddresses.modelAddress('payment-api', 'checkout-flow'),
    );
  });

  it('prefills the treatment accept for an accepted threat', async () => {
    await open('workshop', THREAT_T09);
    await vi.waitFor(() => expect(chosen(screen.getByLabelText(/^Treatment/))).toBe('Accept'));
  });

  it('keeps the number and says nothing more when the transfer into the threat model was written', async () => {
    const kit = await open('workshop#risk-origin-threat', THREAT_T02);
    await prepared('Account takeover');
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-043'), {
        replace: true,
      }),
    );
    expect(creates(kit)[0].body).toMatchObject({ origin: THREAT_T02 });
    expect(get(unrecorded).has('R-043')).toBe(false);
  });

  it('remembers a transfer that was not written, and the sheet of the new risk says so in its margin', async () => {
    const kit = await open('workshop#risk-origin-not-recorded', THREAT_T02);
    await prepared('Account takeover');
    await fireEvent.click(screen.getByTestId('save-everyone'));
    await vi.waitFor(() =>
      expect(kit.onnavigate).toHaveBeenCalledWith(riskAddresses.riskAddress('R-043'), {
        replace: true,
      }),
    );
    expect(get(unrecorded).has('R-043')).toBe(true);
    document.body.innerHTML = '';
    render(RisksView, {
      route: 'isms.risk',
      params: { entry: 'R-043' },
      query: {},
      onnavigate: vi.fn(),
    });
    expect(await screen.findByTestId('transfer-pending')).toHaveTextContent(
      'The risk is saved, but the threat model does not name it yet.',
    );
  });
});

describe('an origin that cannot be made into a risk', () => {
  it('names the risk that is made from a gap already, and leads to it', async () => {
    await open('workshop', `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#st`);
    const refused = await screen.findByTestId('risk-origin-refused');
    expect(refused).toHaveTextContent('This origin is a risk already');
    expect(refused).toHaveTextContent('The risk R-015 is made from it.');
    expect(screen.getByTestId('origin-open-risk')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-015'),
    );
    expect(screen.getByTestId('origin-back')).toHaveAttribute('href', ismsModel.REGISTER_ADDRESS);
    expect(screen.queryByTestId('new-document-sheet')).toBeNull();
  });

  it('names the risk that is made from a threat already', async () => {
    await open('workshop', 'threat-models/service/payment-api/model/checkout-flow/threat/T-07');
    expect(await screen.findByTestId('risk-origin-refused')).toHaveTextContent(
      'The risk R-009 is made from it.',
    );
    expect(screen.getByTestId('origin-open-risk')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-009'),
    );
  });

  it('says that a threat that is mitigated, or has a countermeasure, is not transferable', async () => {
    await open('workshop', 'threat-models/service/payment-api/model/checkout-flow/threat/T-03');
    const refused = await screen.findByTestId('risk-origin-refused');
    expect(refused).toHaveTextContent('This threat cannot be transferred');
    expect(screen.queryByTestId('origin-open-risk')).toBeNull();
  });

  it('says that a practice of an assessment that is not released is no origin yet', async () => {
    await open('workshop', `samm-assessments:assessment/${PAYMENTS_2026_Q4_DOCUMENT}#sm`);
    expect(await screen.findByTestId('risk-origin-refused')).toHaveTextContent(
      'This practice has no released assessment',
    );
  });

  it('says that a practice that reached its target is no gap', async () => {
    await open('workshop', 'samm-assessments:assessment/organisation-2026-h1#sb');
    expect(await screen.findByTestId('risk-origin-refused')).toHaveTextContent(
      'This practice is no gap',
    );
  });

  it('is the not-found view for an origin that does not exist', async () => {
    await open('workshop', 'threat-models/service/payment-api/model/checkout-flow/threat/T-99');
    expect((await screen.findAllByText('Address not found')).length).toBeGreaterThan(0);
  });

  it('leaves the not-found view with the address: the register is drawn again', async () => {
    await useProfile('workshop');
    const view = render(RisksView, {
      route: 'isms.risks.new',
      params: {},
      query: { origin: 'threat-models/service/payment-api/model/checkout-flow/threat/T-99' },
      onnavigate: vi.fn(),
    });
    expect((await screen.findAllByText('Address not found')).length).toBeGreaterThan(0);
    await view.rerender({ route: 'isms.risks', params: {}, query: {}, onnavigate: vi.fn() });
    expect(await screen.findByTestId('risk-list')).toBeInTheDocument();
    expect(screen.queryByText('Address not found')).toBeNull();
  });

  it('draws the icon of what the refusal says, not a lock', async () => {
    await open('workshop', `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#st`);
    const has = await screen.findByTestId('risk-origin-refused');
    expect(has.querySelector('[data-icon="state.done"]')).not.toBeNull();
    expect(has.querySelector('[data-icon="state.lock"]')).toBeNull();
  });

  it('offers to read the draft again after a failure', async () => {
    await useProfile('workshop');
    const read = apiClient.getRiskDraft.bind(apiClient);
    vi.spyOn(apiClient, 'getRiskDraft')
      .mockImplementation(read)
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    render(RisksView, {
      route: 'isms.risks.new',
      params: {},
      query: { origin: GAP_SM },
      onnavigate: vi.fn(),
    });
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    await prepared('Strategy and Metrics');
  });

  it('offers to read the schema again after a failure', async () => {
    await useProfile('workshop');
    const read = apiClient.getCategorySchema.bind(apiClient);
    vi.spyOn(apiClient, 'getCategorySchema')
      .mockImplementation(read)
      .mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    render(RisksView, {
      route: 'isms.risks.new',
      params: {},
      query: {},
      onnavigate: vi.fn(),
    });
    await fireEvent.click(await screen.findByTestId('reads-retry'));
    expect(await screen.findByTestId('new-document-sheet')).toBeInTheDocument();
  });
});

describe('who may record a risk', () => {
  it('tells a person without the right edit so, and offers the way back', async () => {
    await open('read-only');
    const sheet = await screen.findByTestId('new-document-sheet');
    expect(sheet).toHaveTextContent('Recording a risk needs the edit right in the risk register.');
    expect(within(sheet).getByRole('link')).toHaveAttribute('href', ismsModel.REGISTER_ADDRESS);
    expect(screen.queryByTestId('save-everyone')).toBeNull();
  });

  it('does not read a draft for a person without the right edit', async () => {
    const kit = await open('read-only', GAP_SM);
    await screen.findByTestId('new-document-sheet');
    expect(kit.requests.some((request) => request.includes('/isms/risks/draft'))).toBe(false);
  });
});

describe('in German', () => {
  it('words the form, the note and the origin in German', async () => {
    await open('workshop', GAP_SM, 'de');
    await vi.waitFor(() => expect(screen.getByLabelText(/^Titel/)).toBeInTheDocument());
    await vi.waitFor(() =>
      expect((screen.getByLabelText(/^Titel/) as HTMLInputElement).value).toContain(
        'Strategy and Metrics',
      ),
    );
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Neues Risiko');
    expect(screen.getByTestId('new-risk-origin')).toHaveTextContent(
      'Eine Lücke eines SAMM-Bereichs',
    );
    expect(screen.getByTestId('new-risk-origin-open')).toHaveTextContent('Praxis öffnen');
    expect(screen.getByTestId('new-document-sheet')).toHaveTextContent(
      'erhält seine Nummer, wenn Sie es zum ersten Mal speichern',
    );
  });
});
