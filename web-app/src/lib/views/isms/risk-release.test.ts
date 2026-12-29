import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../api/client';
import { status } from '../../stores/app';
import { breadcrumb } from '../../stores/breadcrumb';
import { findAlert } from '../../test/notices';
import { resetKit, useProfile, type Kit } from '../documents/testkit';
import IsmsRiskReleaseView from './IsmsRiskReleaseView.svelte';
import RiskCompareView from './RiskCompareView.svelte';
import * as ismsModel from '../../isms/model';
import * as riskAddresses from '../../isms/risks';

/**
 * The release and the comparison of a risk (UC-ISMS-2; AUN-WEB-6) against the `risk-release-*` states of the `workshop`
 * profile (AUN-TEST-1): the review with the diff by field since the last release, the release with its step-up, the seal and
 * the refusals the register tells in its own words, and the comparison of two releases. The refusals every release shares are
 * the generic flow's tests.
 */
beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(new Date('2026-11-26T10:00:00Z'));
});

afterEach(() => {
  resetKit();
});

/**
 * @param profile `name` or `name#state`
 * @param entry the address segment of the risk
 * @param lang the language
 * @returns the kit
 */
async function open(profile: string, entry: string, lang: 'en' | 'de' = 'en'): Promise<Kit> {
  const kit = await useProfile(profile, lang);
  status.set(await apiClient.getStatus());
  render(IsmsRiskReleaseView, { params: { entry } });
  await screen.findByTestId('release-view');
  return kit;
}

describe('the review', () => {
  it('shows what is released: the risk, the changes since the last release and the checks', async () => {
    await open('workshop', 'R-018');
    await screen.findByTestId('release-record');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Release No tested restore of the customer database',
    );
    expect(screen.getByTestId('release-act')).toHaveTextContent(/^Release$/);
    expect(screen.getByTestId('release-facts')).toHaveTextContent('Risk');
    expect(screen.getByTestId('release-facts')).toHaveTextContent('Version 2');
    expect(screen.getByText('Changes since v1.')).toBeInTheDocument();
    expect(screen.getByTestId('record-description')).toHaveTextContent('Description');
    expect(screen.getByTestId('record-description').querySelectorAll('del')).toHaveLength(1);
    expect(screen.getByTestId('record-review-due')).toHaveTextContent('Apr 5, 2027');
    expect(screen.getByTestId('record-review-due')).toHaveTextContent('May 5, 2027');
    expect(screen.getByTestId('record-issues')).toHaveTextContent('OPS-212');
    expect(screen.getByText('Every mandatory field is filled in')).toBeInTheDocument();
    expect(screen.getByText(/Submitted for review by Jordan Weber/)).toBeInTheDocument();
    expect(
      screen.getByText('You confirm your identity once more before the release.'),
    ).toBeInTheDocument();
  });

  it('draws the register in the breadcrumb and leads back to the risk of the register', async () => {
    await open('workshop', 'R-018');
    await screen.findByTestId('release-record');
    expect(get(breadcrumb)).toEqual([
      { label: 'Risk register', href: ismsModel.REGISTER_ADDRESS },
      {
        label: 'No tested restore of the customer database',
        href: riskAddresses.riskAddress('R-018'),
      },
      { label: 'Release', href: riskAddresses.riskReleaseAddress('R-018') },
    ]);
    expect(screen.getByTestId('release-back')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-018'),
    );
    expect(screen.getByTestId('release-back')).toHaveTextContent('Back to the risk');
  });

  it('reads a draft that was never released from nothing, and says to submit it first', async () => {
    await open('workshop', 'R-042');
    await screen.findByTestId('release-record');
    expect(screen.getByText(/The first release: everything in the document/)).toBeInTheDocument();
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('Submit the document for review first.')).toBeInTheDocument();
  });

  it('says that a released risk has nothing to release, and promises no seal', async () => {
    await open('workshop', 'R-004');
    await screen.findByTestId('release-record');
    expect(screen.getByText('Nothing changed since v3.')).toBeInTheDocument();
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText('This document is released already.')).toBeInTheDocument();
    expect(
      screen.queryByText('The release is signed in your name and recorded as a version.'),
    ).toBeNull();
  });

  it('says why a person without the right approve cannot release', async () => {
    await open('read-only', 'R-018');
    await screen.findByTestId('release-record');
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(/approve/)).toBeInTheDocument();
  });

  it('is read in German with the words of the domain only', async () => {
    await open('workshop', 'R-018', 'de');
    await screen.findByTestId('release-record');
    expect(screen.getByTestId('release-act')).toHaveTextContent(/^Freigeben$/);
    expect(screen.getByText('Änderungen seit v1.')).toBeInTheDocument();
    expect(screen.getByTestId('release-back')).toHaveTextContent('Zurück zum Risiko');
    expect(
      screen.getByText('Vor der Freigabe bestätigen Sie noch einmal Ihre Identität.'),
    ).toBeInTheDocument();
  });
});

describe('the release', () => {
  it('releases once and presses the seal of the new version, which opens the released risk', async () => {
    const kit = await open('workshop', 'R-018');
    await screen.findByTestId('release-record');
    vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v2');
    expect(kit.scenario.state()).toBe('risk-released');
    const seal = screen.getByTestId('release-seal');
    expect(seal).toHaveAttribute('data-sealed', 'v2');
    expect(within(seal).getByRole('img')).toHaveAccessibleName(
      'Seal of the release of No tested restore of the customer database: v2',
    );
    expect(screen.getByTestId('release-tag')).toHaveTextContent('risks/R-018/v2');
    expect(screen.getByTestId('release-open')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-018'),
    );
    expect(screen.getByTestId('release-open')).toHaveTextContent('Open the released risk');
    expect(screen.queryByTestId('release-act')).toBeNull();
    expect(
      kit.requests.filter((request) => request === 'POST /api/v1/releases/isms-register/R-018'),
    ).toHaveLength(1);
  });

  it('steps up with the identity provider first, then releases', async () => {
    const kit = await open('workshop#risk-release-step-up', 'R-018');
    await screen.findByTestId('release-record');
    const stepUp = vi.spyOn(apiClient, 'stepUp').mockImplementation(() => {});
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() => expect(stepUp).toHaveBeenCalledWith('/api/v1/auth/login?step-up=mfa'));
    expect(kit.scenario.state()).toBe('risk-release-stepped-up');
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v2');
    expect(kit.scenario.state()).toBe('risk-released');
  });

  it('tells a change saved after the review, reads the record again, and releases what was then reviewed', async () => {
    const kit = await open('workshop#risk-release-changed', 'R-018');
    await screen.findByTestId('release-record');
    expect(screen.queryByTestId('record-issues')).toHaveTextContent('OPS-212');
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText(
        'Someone saved after you opened the release. Check the changes again.',
      ),
    ).toBeInTheDocument();
    await vi.waitFor(() => expect(kit.scenario.state()).toBe('risk-release-changed-reviewed'));
    await vi.waitFor(() =>
      expect(screen.getByTestId('record-issues')).toHaveTextContent('OPS-213'),
    );
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await screen.findByTestId('release-done')).toHaveTextContent('Released as v2');
    expect(kit.scenario.state()).toBe('risk-released-changed');
  });

  it('tells that somebody released first, in the words of the register, and reads the risk again', async () => {
    const kit = await open('workshop', 'R-018');
    await screen.findByTestId('release-record');
    // The review was opened while the risk was in review; somebody releases it before the person does.
    kit.scenario.goto('risk-release-released-meanwhile');
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText(
        'Someone released this risk while you were reviewing it. Nothing was changed.',
      ),
    ).toBeInTheDocument();
    // A busy act is aria-disabled as well: wait for the reason, not for the attribute.
    expect(await screen.findByText('This document is released already.')).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(screen.getByTestId('release-act')).not.toHaveAttribute('data-busy'),
    );
    expect(screen.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('refuses the release of a risk whose transfer into its threat model is not written, in the words of the register, as often as it is tried', async () => {
    await open('workshop#risk-release-transfer-pending', 'R-043');
    await screen.findByTestId('release-record');
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(
      await screen.findByText('The threat model does not name this risk yet'),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Nothing was released\. Try the release again in a moment\./),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('release-done')).toBeNull();
    await fireEvent.click(screen.getByTestId('release-act'));
    await vi.waitFor(() =>
      expect(screen.getByText('The threat model does not name this risk yet')).toBeInTheDocument(),
    );
    expect(screen.queryByTestId('release-done')).toBeNull();
  });

  it('says that the Git server cannot be reached, and releases nothing', async () => {
    await open('workshop#isms-git-unavailable', 'R-018');
    await screen.findByTestId('release-record');
    await fireEvent.click(screen.getByTestId('release-act'));
    expect(await findAlert()).toHaveTextContent(
      'The Git server cannot be reached. Nothing was released; release again later.',
    );
    expect(screen.queryByTestId('release-done')).toBeNull();
  });
});

describe('the addresses that are no release', () => {
  it('is the not-found view for a risk that does not exist', async () => {
    await useProfile('workshop');
    render(IsmsRiskReleaseView, { params: { entry: 'R-999' } });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
    expect(get(breadcrumb)).toEqual([]);
  });
});

describe('the comparison of two releases', () => {
  /** Opens the comparison of R-004. */
  async function compare(
    query: Record<string, string> = {},
    lang: 'en' | 'de' = 'en',
    answers: Record<string, unknown> = {},
  ): Promise<Kit> {
    const kit = await useProfile('workshop', lang, answers);
    render(RiskCompareView, { params: { entry: 'R-004' }, query });
    await screen.findByTestId('document-compare-view');
    return kit;
  }

  it('shows the changes by field in the words of the form, the earlier value struck out', async () => {
    const kit = await compare({ from: 'v2', to: 'v3' });
    const result = await screen.findByTestId('compare-result');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Compare releases of Build agents run unpatched images',
    );
    expect(result).toHaveTextContent('2 changes');
    expect(screen.getByTestId('record-description').querySelectorAll('del')).toHaveLength(1);
    expect(screen.getByTestId('record-review-due')).toHaveTextContent('Nov 12, 2026');
    expect(screen.getByTestId('record-review-due')).toHaveTextContent('Apr 21, 2027');
    expect(kit.requests.filter((request) => request.includes('/diff'))).toEqual([
      'GET /api/v1/documents/isms-register/R-004/diff?from=v2&to=v3',
    ]);
  });

  it('names both sides with their release and leads to each version on the address of the risk', async () => {
    await compare({ from: 'v1', to: 'v3' });
    await screen.findByTestId('compare-result');
    expect(screen.getByTestId('compare-side-from')).toHaveTextContent(
      'v1, Nov 6, 2025, Noor Haddad',
    );
    expect(within(screen.getByTestId('compare-side-from')).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-004', 'v1'),
    );
    expect(within(screen.getByTestId('compare-side-to')).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-004', 'v3'),
    );
  });

  it('compares a release with the current state when the later side is none, leading to the risk', async () => {
    await compare({ from: 'v3' }, 'en', {
      'GET /api/v1/documents/isms-register/R-004/diff': {
        repository: 'isms-register',
        id: 'R-004',
        from: 'risks/R-004/v3',
        to: 'working',
        sections: [
          { part: 'data', changes: [{ pointer: '/rating', before: 'high', after: 'critical' }] },
        ],
      },
    });
    await screen.findByTestId('compare-result');
    expect(within(screen.getByTestId('compare-side-to')).getByRole('link')).toHaveAttribute(
      'href',
      riskAddresses.riskAddress('R-004'),
    );
    expect(screen.getByTestId('record-rating')).toHaveTextContent('Critical');
  });

  it('puts the comparison in the breadcrumb of the register, after the risk', async () => {
    await compare({ from: 'v2', to: 'v3' });
    await screen.findByTestId('compare-result');
    expect(get(breadcrumb)).toEqual([
      { label: 'Risk register', href: ismsModel.REGISTER_ADDRESS },
      { label: 'Build agents run unpatched images', href: riskAddresses.riskAddress('R-004') },
      { label: 'Compare', href: riskAddresses.riskCompareAddress('R-004') },
    ]);
  });

  it('offers the pairs of neighbouring releases, newest first, on the address of the comparison of the risk', async () => {
    await compare();
    const pairs = await screen.findByTestId('compare-pairs');
    expect(
      within(pairs)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      riskAddresses.riskCompareAddress('R-004', 'v2', 'v3'),
      riskAddresses.riskCompareAddress('R-004', 'v1', 'v2'),
    ]);
  });

  it('says that a pair the server does not compare could not be compared', async () => {
    await compare({ from: 'v1', to: 'v9' });
    expect(await screen.findByTestId('compare-refused')).toHaveTextContent(
      'One of the two versions does not exist for this document.',
    );
  });

  it('refuses the same version on both sides without a request', async () => {
    const kit = await compare({ from: 'v2', to: 'v2' });
    expect(await screen.findByTestId('compare-same')).toBeInTheDocument();
    expect(kit.requests.filter((request) => request.includes('/diff'))).toEqual([]);
  });

  it('says that a risk with one release cannot be compared yet', async () => {
    await useProfile('workshop');
    render(RiskCompareView, { params: { entry: 'R-018' }, query: {} });
    expect(await screen.findByTestId('compare-too-few')).toBeInTheDocument();
  });

  it('is the not-found view for a risk that does not exist', async () => {
    await useProfile('workshop');
    render(RiskCompareView, { params: { entry: 'R-999' }, query: {} });
    expect(await screen.findByTestId('not-found-view')).toBeInTheDocument();
  });

  it('is worded in German', async () => {
    await compare({ from: 'v2', to: 'v3' }, 'de');
    expect(await screen.findByTestId('compare-result')).toHaveTextContent('2 Änderungen');
  });
});
