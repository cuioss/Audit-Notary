import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { ApiError } from '../../api/errors';
import type { SammModel, SammScope } from '../../api/types';
import { clearModels, loadModel } from '../../samm/store';
import { resetKit, useProfile } from '../documents/testkit';
import ScopeSheet from './ScopeSheet.svelte';
import * as riskAddresses from '../../isms/risks';
import { PAYMENTS, PAYMENTS_2026_Q2, PAYMENTS_2026_Q2_DOCUMENT } from '../../test/sammIds';

/**
 * The gaps of a scope in its sheet (UC-SAMM-6) against the `workshop`, `read-only` and `release` profiles (AUN-TEST-1): the
 * practices below their target, the risk that names a gap, the act that creates one, and what the section says (or does not)
 * for a scope without a released assessment or a person without the rights. The day is the mock's, 2026-11-26.
 */
beforeEach(() => {
  clearModels();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(resetKit);

/**
 * @param profile `name` or `name#state`
 * @param scopeId the scope
 * @param lang the language
 * @param answers answers that replace the profile's own
 * @returns the sheet's data, once drawn
 */
async function open(
  profile: string,
  scopeId = PAYMENTS,
  lang: 'en' | 'de' = 'en',
  answers: Record<string, unknown> = {},
): Promise<{ scope: SammScope; model: SammModel }> {
  await useProfile(profile, lang, answers);
  const scope = await apiClient.getSammScope(scopeId);
  const model = await loadModel(scope.modelVersion);
  render(ScopeSheet, { scope });
  await screen.findByTestId('scope-sheet');
  return { scope, model };
}

/** Asks for the gaps that the folded list leaves out. */
async function showAll(): Promise<void> {
  await fireEvent.click(await screen.findByTestId('gaps-toggle'));
}

describe('the gaps of a scope', () => {
  it('lists the practices below their target of the latest released assessment, with the practice, the score and the target', async () => {
    await open('workshop');
    const table = await screen.findByTestId('gaps-table');
    expect(screen.getByRole('heading', { level: 2, name: 'Gaps' })).toBeInTheDocument();
    expect(screen.getByTestId('gaps-section')).toHaveTextContent(
      'The practices of Payments 2026 Q2, the latest released assessment',
    );
    // Fifteen gaps are a long list: the first five are drawn and the rest is one act away.
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    expect(screen.getByTestId('gaps-toggle')).toHaveTextContent('Show all 15 gaps');
    expect(screen.getByTestId('gaps-toggle')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('gap-st')).toBeNull();
    await showAll();
    expect(within(table).getAllByRole('row')).toHaveLength(16);
    expect(screen.getByTestId('gaps-toggle')).toHaveTextContent('Show fewer gaps');
    expect(screen.getByTestId('gaps-toggle')).toHaveAttribute('aria-expanded', 'true');
    await fireEvent.click(screen.getByTestId('gaps-toggle'));
    expect(within(table).getAllByRole('row')).toHaveLength(6);
    const row = screen.getByTestId('gap-sm');
    expect(row).toHaveTextContent('Strategy and Metrics');
    expect(row).toHaveTextContent('Governance');
    expect(row).toHaveTextContent('1.25');
    expect(row).toHaveTextContent('2');
  });

  it('names the day of a target that has one', async () => {
    await open('workshop');
    await screen.findByTestId('gaps-table');
    expect(screen.getByTestId('gap-ta')).toHaveTextContent('by Mar 31, 2027');
    expect(screen.getByTestId('gap-sm')).not.toHaveTextContent('by ');
  });

  it('opens the risk that names a gap, and offers to create one for a gap that has none', async () => {
    await open('workshop');
    await screen.findByTestId('gaps-table');
    await showAll();
    const open_ = screen.getByTestId('gap-risk-st');
    expect(open_).toHaveAttribute('href', riskAddresses.riskAddress('R-015'));
    expect(open_).toHaveTextContent('R-015');
    expect(open_).toHaveAccessibleName('Open the risk R-015');
    expect(screen.getByTestId('gap-st')).toHaveTextContent(
      'Security Testing of the payments scope is below its target',
    );
    expect(screen.queryByTestId('gap-create-st')).toBeNull();
    const create = screen.getByTestId('gap-create-sm');
    expect(create).toHaveAttribute(
      'href',
      riskAddresses.newRiskAddress(`samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#sm`),
    );
    expect(create).toHaveTextContent('Create risk');
    expect(create).toHaveAccessibleName('Create risk for Strategy and Metrics');
  });

  it('keeps the act for a person who may not edit the register, and says why it is not taken', async () => {
    await open('read-only');
    await screen.findByTestId('gaps-table');
    await showAll();
    const create = screen.getByTestId('gap-create-sm');
    expect(create).toHaveAttribute('aria-disabled', 'true');
    expect(create).not.toHaveAttribute('href');
    expect(
      within(screen.getByTestId('gap-sm')).getByText(/edit right in the risk register/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('gap-risk-st')).toBeInTheDocument();
  });

  it('shows a gap that has a risk as a number only, when the address of the risk is not the app’s', async () => {
    await open('workshop', PAYMENTS, 'en', {
      [`GET /api/v1/samm/${PAYMENTS}/gaps`]: {
        scope: PAYMENTS,
        today: '2026-11-26',
        assessment: {
          id: PAYMENTS_2026_Q2,
          document: PAYMENTS_2026_Q2_DOCUMENT,
          title: 'Payments 2026 Q2',
          date: '2026-06-16',
          modelVersion: 'v2.2.0',
          release: {
            tag: `assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1`,
            at: '2026-06-18T11:20:00Z',
          },
        },
        gaps: [
          {
            practice: 'st',
            function: 'verification',
            score: 1.25,
            target: 2,
            gap: 0.75,
            due: null,
            reference: `samm-assessments:assessment/${PAYMENTS_2026_Q2_DOCUMENT}#st`,
            risk: {
              id: 'R-015',
              entry: 'r-015',
              title: 'A risk',
              address: 'https://elsewhere.example/x',
            },
          },
        ],
      },
    });
    await screen.findByTestId('gaps-table');
    expect(screen.queryByTestId('gap-risk-st')).toBeNull();
    expect(screen.getByTestId('gap-st')).toHaveTextContent('R-015');
  });

  it('says that every practice with a target has reached it, when none is a gap', async () => {
    await open('workshop', PAYMENTS, 'en', {
      [`GET /api/v1/samm/${PAYMENTS}/gaps`]: {
        scope: PAYMENTS,
        today: '2026-11-26',
        assessment: {
          id: PAYMENTS_2026_Q2,
          document: PAYMENTS_2026_Q2_DOCUMENT,
          title: 'Payments 2026 Q2',
          date: '2026-06-16',
          modelVersion: 'v2.2.0',
          release: {
            tag: `assessments/${PAYMENTS_2026_Q2_DOCUMENT}/v1`,
            at: '2026-06-18T11:20:00Z',
          },
        },
        gaps: [],
      },
    });
    expect(await screen.findByTestId('gaps-none')).toHaveTextContent(
      'Every practice with a target has reached it.',
    );
    expect(screen.queryByTestId('gaps-table')).toBeNull();
  });

  it('is written in German', async () => {
    await open('workshop', PAYMENTS, 'de');
    await screen.findByTestId('gaps-table');
    expect(screen.getByRole('heading', { level: 2, name: 'Lücken' })).toBeInTheDocument();
    expect(screen.getByTestId('gaps-toggle')).toHaveTextContent('Alle 15 Lücken zeigen');
    await showAll();
    expect(screen.getByTestId('gap-ta')).toHaveTextContent('bis');
    expect(screen.getByTestId('gap-create-sm')).toHaveTextContent('Risiko anlegen');
    expect(screen.getByTestId('gap-risk-st')).toHaveAccessibleName('Risiko R-015 öffnen');
  });
});

describe('a scope without gaps to show', () => {
  it('draws no section for a scope whose only assessment is not released', async () => {
    await open('workshop', 'identity');
    expect(screen.queryByTestId('gaps-section')).toBeNull();
    expect(screen.queryByTestId('gaps-failure')).toBeNull();
  });

  it('draws no section for a person who may not read the assessments, nor a failure', async () => {
    await open('workshop', PAYMENTS, 'en', {
      [`GET /api/v1/samm/${PAYMENTS}/gaps`]: new Response(
        JSON.stringify({ outcome: 'FORBIDDEN' }),
        {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    });
    await vi.waitFor(() => expect(screen.queryByTestId('gaps-section')).toBeNull());
    expect(screen.queryByTestId('gaps-failure')).toBeNull();
  });

  it('tells a failure of the read, and keeps the rest of the sheet', async () => {
    await useProfile('workshop');
    const scope = await apiClient.getSammScope(PAYMENTS);
    vi.spyOn(apiClient, 'getSammGaps').mockRejectedValue(
      new ApiError('GIT_UNAVAILABLE', 503, [], {}),
    );
    render(ScopeSheet, { scope });
    expect(await screen.findByTestId('gaps-failure')).toHaveTextContent(
      'The Git server cannot be reached',
    );
    expect(screen.getByTestId('scope-sheet')).toBeInTheDocument();
  });
});
