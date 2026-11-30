import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseHref } from '../routes';
import { findAlert } from '../test/notices';
import { loadScenario, primaryScenarios, scenarioFetch } from '../test/scenarioFetch';
import DueView from './DueView.svelte';
import WelcomeView from './WelcomeView.svelte';

/**
 * The views against the profiles of `web-mock` (AUN-TEST-1): the same data as the end-to-end suite.
 */
afterEach(() => vi.unstubAllGlobals());

describe('the profiles', () => {
  it('are the six of AUN-TEST-1', () => {
    expect(primaryScenarios().sort()).toEqual([
      'degraded',
      'empty',
      'first-login',
      'no-rights',
      'read-only',
      'workshop',
    ]);
  });

  it.each(primaryScenarios())('%s names only canonical addresses in its due list', (name) => {
    const scenario = loadScenario(name);
    const bodies = [
      scenario.routes['GET /api/v1/due']?.body,
      ...Object.values(scenario.states).map((state) => state.routes?.['GET /api/v1/due']?.body),
    ].filter(Boolean) as { items?: { address: string }[] }[];
    for (const body of bodies) {
      for (const item of body.items ?? []) {
        expect(parseHref(item.address), item.address).not.toBeNull();
      }
    }
  });
});

describe('the access profiles (UC-ACC)', () => {
  it('name the login provider in their status, as the shell reads it', async () => {
    for (const [name, provider] of [
      ['local', 'local'],
      ['no-rights', 'oidc'],
      ['login-trouble', 'oidc'],
      ['workshop', 'oidc'],
    ]) {
      const status = (await (await scenarioFetch(name).fetch('/api/v1/status')).json()) as {
        loginProvider: string;
      };
      expect(status.loginProvider, name).toBe(provider);
      expect(loadScenario(name).login?.provider ?? 'oidc', name).toBe(provider);
    }
  });

  it('keep the flow profiles out of the primary list, and the states the access views need', () => {
    expect(primaryScenarios()).not.toContain('local');
    expect(primaryScenarios()).not.toContain('login-trouble');
    expect(Object.keys(loadScenario('login-trouble').states).sort()).toEqual([
      'idp-unavailable',
      'recovered',
      'too-many-logins',
      'unknown-transaction',
    ]);
    expect(loadScenario('workshop').states['session-replaced']).toMatchObject({
      session_replaced: true,
    });
    expect(loadScenario('workshop').states['session-ended']).toMatchObject({ session_ended: true });
    expect(loadScenario('no-rights').rights).toEqual([]);
  });
});

describe('DueView against the profiles', () => {
  it('lists the workshop entries', async () => {
    vi.stubGlobal('fetch', scenarioFetch('workshop').fetch);
    render(DueView);
    const list = await screen.findByTestId('due-list');
    expect(list.querySelectorAll('li').length).toBeGreaterThan(2);
  });

  it('shows the empty installation calmly', async () => {
    vi.stubGlobal('fetch', scenarioFetch('empty').fetch);
    render(DueView);
    expect(await screen.findByText('Nothing is due for you.')).toBeInTheDocument();
  });

  it('shows the refusal of workshop#forbidden', async () => {
    vi.stubGlobal('fetch', scenarioFetch('workshop#forbidden').fetch);
    render(DueView);
    expect(await findAlert()).toHaveTextContent(
      'You have no right for this action.',
    );
  });
});

describe('WelcomeView against first-login', () => {
  it('saves the entry and moves the profile to registered', async () => {
    const scenario = scenarioFetch('first-login');
    vi.stubGlobal('fetch', scenario.fetch);
    const onnavigate = vi.fn();
    render(WelcomeView, { onnavigate });
    expect(await screen.findByTestId('welcome-name')).toHaveValue('Robin Newcomer');
    const role = screen.getByTestId('welcome-role') as HTMLSelectElement;
    await fireEvent.change(role, { target: { value: role.options[1].value } });
    await fireEvent.click(screen.getByTestId('welcome-save'));
    await vi.waitFor(() => expect(onnavigate).toHaveBeenCalledWith('/'));
    expect(scenario.state()).toBe('registered');
  });

  it('shows the field error of first-login#invalid-team', async () => {
    vi.stubGlobal('fetch', scenarioFetch('first-login#invalid-team').fetch);
    render(WelcomeView, { onnavigate: () => {} });
    await fireEvent.click(await screen.findByTestId('welcome-save'));
    expect(
      await screen.findByText('This reference leads nowhere. Check it or choose another.'),
    ).toBeInTheDocument();
  });
});
