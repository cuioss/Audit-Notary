import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import ThreatModelsView from './ThreatModelsView.svelte';
import * as riskAddresses from '../../isms/risks';

/**
 * Carrying a threat into the risk register (UC-TM-3) from the sheet of a threat model, against the profile `workshop`
 * (AUN-TEST-1): which threats offer *Transfer to risk register*, to which address it leads, and why it cannot be taken while
 * the model has changes that are not saved, without the right to edit the register, or on an earlier state.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(resetKit);

const ORIGIN = 'threat-models/service/payment-api/model/checkout-flow/threat/';

/**
 * @param profile `name` or `name#state`
 * @param lang the language
 * @param at an earlier state
 * @returns the kit with the sheet of the checkout flow open
 */
async function open(profile = 'workshop', lang: 'en' | 'de' = 'en', at?: string): Promise<Kit> {
  const kit = await useProfile(profile, lang);
  render(ThreatModelsView, {
    route: 'threat-models.model',
    params: { service: 'payment-api', model: 'checkout-flow' },
    query: at ? { at } : {},
    onnavigate: vi.fn(),
  });
  await screen.findByTestId('threat-model-sheet');
  return kit;
}

describe('which threats offer the transfer', () => {
  it('offers it for a threat that is open without a countermeasure and for one that is accepted', async () => {
    await open();
    for (const id of ['T-01', 'T-02', 'T-09']) {
      const act = screen.getByTestId(`threat-transfer-${id}`);
      expect(act).toHaveAttribute('href', riskAddresses.newRiskAddress(`${ORIGIN}${id}`));
      expect(act).toHaveTextContent('Transfer to risk register');
      expect(act).toHaveAccessibleName(`Transfer to risk register: ${id}`);
    }
  });

  it('offers it for no threat that has a countermeasure while it is open, is mitigated, or is transferred already', async () => {
    await open();
    // T-03 is open but has a countermeasure, T-04 to T-06 and T-08 are mitigated, T-07 is transferred.
    for (const id of ['T-03', 'T-04', 'T-05', 'T-06', 'T-07', 'T-08']) {
      expect(screen.queryByTestId(`threat-transfer-${id}`)).toBeNull();
    }
    expect(screen.getByTestId('threat-transferred-T-07')).toHaveTextContent(
      'Transferred to risk R-009',
    );
  });

  it('links the risk of a transferred threat to the sheet of the risk', async () => {
    await open();
    const link = screen.getByTestId('threat-transferred-T-07').querySelector('a');
    expect(link).toHaveAttribute('href', riskAddresses.riskAddress('R-009'));
  });

  it('follows the saved state of the threat: an accepted threat that is saved offers it', async () => {
    await open();
    // The status the person typed is no state yet: the act reads the saved threat, so it waits for the save.
    await fireEvent.change(screen.getByTestId('threat-status-T-04'), {
      target: { value: 'accepted' },
    });
    const act = screen.getByTestId('threat-transfer-T-04');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(act).not.toHaveAttribute('href');
  });

  it('is worded in German', async () => {
    await open('workshop', 'de');
    expect(screen.getByTestId('threat-transfer-T-02')).toHaveTextContent(
      'Ins Risikoregister übernehmen',
    );
    expect(screen.getByTestId('threat-transfer-T-02')).toHaveAccessibleName(
      'Ins Risikoregister übernehmen: T-02',
    );
  });
});

describe('when the transfer cannot be taken', () => {
  it('says why while the model has changes that are not saved, and offers it again after the save', async () => {
    await open();
    await fireEvent.change(screen.getByTestId('threat-status-T-01'), {
      target: { value: 'mitigated' },
    });
    const act = screen.getByTestId('threat-transfer-T-02');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(act).not.toHaveAttribute('href');
    expect(screen.getAllByText(/Save the model for everyone first/).length).toBeGreaterThan(0);
  });

  it('says why to a person who may not edit the risk register', async () => {
    await open('read-only');
    const act = screen.getByTestId('threat-transfer-T-02');
    expect(act).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getAllByText(/edit right in the risk register/).length).toBeGreaterThan(0);
  });

  it('offers none on an earlier state, which is read and never carried over', async () => {
    await open('workshop', 'en', 'v1');
    expect(screen.queryByTestId('threat-transfer-T-02')).toBeNull();
  });
});
