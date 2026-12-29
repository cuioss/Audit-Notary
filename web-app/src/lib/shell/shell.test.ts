import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { setCharacterKeys } from '../components/shortcuts';
import { currentLocale, messagesStore } from '../i18n';
import { loadMessages } from '../../test/catalogue-fixture';
import { railOf } from '../../test/rail-fixture';
import { session, streamState } from '../stores/app';
import { clearRail, railNav, railRead } from '../stores/rail';
import { breadcrumb } from '../stores/breadcrumb';
import { textSnippet } from '../test/snippets';
import { declarationsOf, rulesOf, styleOf } from '../test/styles';
import AppShell from './AppShell.svelte';
import {
  ANNOUNCE_DELAY_MS,
  announce,
  announceOwned,
  announcements,
  clearAnnouncements,
  createAnnouncementRegions,
  enterAnnouncementScope,
  leaveAnnouncementScope,
  READ_WINDOW_MS,
  retract,
} from './announcer.svelte';
import { FILTER_ANNOUNCE_DELAY_MS, filterAnnouncer } from './filterAnnouncer';
import BottomBar from './BottomBar.svelte';
import CommandPalette from './CommandPalette.svelte';
import LiveRegions from './LiveRegions.svelte';
import NavRail from './NavRail.svelte';
import TopBar from './TopBar.svelte';
import { BOTTOM_COUNT, RAIL_COLLAPSED_KEY, readRailCollapsed, writeRailCollapsed } from './nav';
import type { Place } from './place';

const DUE: Place = { answer: 'view', entry: 'due', title: 'Due', root: { name: 'Due', href: '/' } };

/** Hands the four places another list of the mock. */
async function useRail(file: string, rights?: { repository: string; actions: string[] }[]) {
  railRead.set({ state: 'ready', list: await railOf(file, rights) });
  await tick();
}

/** @returns the address of the entry at a place of the list, counted from 1 */
const hrefAt = (place: number) => get(railNav).items[place - 1].href;

describe('nav', () => {
  it('remembers the collapsed rail', () => {
    expect(readRailCollapsed()).toBe(false);
    writeRailCollapsed(true);
    expect(localStorage.getItem(RAIL_COLLAPSED_KEY)).toBe('true');
    expect(readRailCollapsed()).toBe(true);
  });
});

/** Presses G, then the digit, as two keydowns that bubble from the page's body to the window. */
function pressSequence(digit: string): void {
  for (const key of ['g', digit]) {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
  }
}

describe('NavRail', () => {
  it('marks the active entry and names every entry by its display descriptor', async () => {
    const onToggle = vi.fn();
    render(NavRail, { activeEntry: 'samm', collapsed: false, onToggle });
    expect(screen.getByRole('navigation', { name: 'Main navigation' })).toBeInTheDocument();
    expect(screen.getByTestId('nav-samm')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('nav-due')).not.toHaveAttribute('aria-current');
    expect(screen.getByTestId('nav-threat-models')).toHaveTextContent('Threat models');
    await fireEvent.click(screen.getByTestId('rail-toggle'));
    expect(onToggle).toHaveBeenCalled();
  });

  it('names the home link and each entry when collapsed, with the name in the kit tooltip, not a native title', async () => {
    render(NavRail, { activeEntry: null, collapsed: true, onToggle: () => {} });
    expect(screen.getByRole('link', { name: 'Open the start page' })).toBeInTheDocument();
    const link = screen.getByTestId('nav-isms');
    expect(link).not.toHaveAttribute('title');
    const tip = screen.getByTestId('rail-tip-nav-isms');
    expect(tip).toHaveRole('tooltip');
    expect(tip.textContent).toBe('ISMS\nPolicies, audits, reviews and the risk register\nG then 5');
    expect(link).toHaveAttribute('aria-describedby', tip.id);
    expect(link).toHaveAccessibleName('ISMS');
    expect(tip).not.toHaveAttribute('aria-hidden');
    expect(tip).not.toBeVisible();
    link.focus();
    await tick();
    expect(tip).toBeVisible();
    await fireEvent.keyDown(window, { key: 'Escape' });
    expect(tip).not.toBeVisible();
    expect(link).toHaveFocus();
  });

  it('hides a tooltip that only repeats the name from assistive technology', async () => {
    setCharacterKeys(false);
    const list = await railOf();
    for (const group of list.groups)
      for (const entry of group.entries) delete entry.display.description;
    railRead.set({ state: 'ready', list });
    render(NavRail, { activeEntry: null, collapsed: true, onToggle: () => {} });
    const tip = screen.getByTestId('rail-tip-nav-isms');
    expect(tip.textContent).toBe('ISMS');
    expect(tip).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByTestId('nav-isms')).not.toHaveAttribute('aria-describedby');
  });

  it('shows no tooltip for an expanded entry without a description while the single-key shortcuts are off', async () => {
    setCharacterKeys(false);
    const list = await railOf();
    for (const group of list.groups)
      for (const entry of group.entries) delete entry.display.description;
    railRead.set({ state: 'ready', list });
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    const link = screen.getByTestId('nav-isms');
    await fireEvent.pointerEnter(link.parentElement as HTMLElement);
    expect(screen.getByTestId('rail-tip-nav-isms')).toHaveAttribute('hidden');
    expect(link).not.toHaveAttribute('aria-describedby');
    expect(link).not.toHaveAttribute('title');
  });

  it('describes an expanded entry by its description and its go-to-lens keys, not by its name again', () => {
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    const link = screen.getByTestId('nav-isms');
    const tip = screen.getByTestId('rail-tip-nav-isms');
    expect(tip.textContent).toBe('Policies, audits, reviews and the risk register\nG then 5');
    expect(link).toHaveAttribute('aria-describedby', tip.id);
    expect(link).toHaveAccessibleName('ISMS');
  });

  it('draws the groups of the configuration under their names, and Settings at the foot', () => {
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    expect(screen.getAllByRole('heading', { level: 2 }).map((head) => head.textContent)).toEqual([
      'Work',
      'Documents',
      'Registers',
    ]);
    expect(screen.getByTestId('nav-test-note')).toHaveAttribute('href', '/test-note');
    expect(screen.queryByTestId('nav-categories')).toBeNull();
    expect(screen.getByTestId('nav-settings').closest('section')).toBeNull();
  });

  it('has the fixed lenses, and no heading over Due alone, before the list was read', () => {
    clearRail();
    render(NavRail, { activeEntry: 'due', collapsed: false, onToggle: () => {} });
    for (const lens of ['due', 'catalogs', 'reports', 'settings']) {
      expect(screen.getByTestId(`nav-${lens}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId('nav-samm')).toBeNull();
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(1);
  });

  it('draws an entry whose icon the set does not hold without an icon, by its name', async () => {
    await useRail('rail-icon-unknown.json');
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    const without = screen
      .getAllByRole('link')
      .filter((link) => link.dataset.testid?.startsWith('nav-') && !link.querySelector('.ui-icon'));
    expect(without).toHaveLength(1);
    expect(without[0]).toHaveAccessibleName();
  });

  it('goes to the entry at the place of the digit pressed after G, counted over the rail', () => {
    const onnavigate = vi.fn();
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {}, onnavigate });
    pressSequence('5');
    expect(onnavigate.mock.calls).toEqual([['/isms']]);
    pressSequence('1');
    expect(onnavigate).toHaveBeenLastCalledWith('/');
    pressSequence('9');
    expect(onnavigate).toHaveBeenLastCalledWith('/settings');
  });

  it('counts the entries that are there: without a module the ones after it move up, and no digit opens it', async () => {
    const onnavigate = vi.fn();
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {}, onnavigate });
    expect(screen.getByTestId('rail-tip-nav-catalogs').textContent).toContain('G then 7');
    await useRail('rail-module-off.json');
    expect(screen.queryByTestId('nav-threat-models')).toBeNull();
    expect(screen.getByTestId('rail-tip-nav-catalogs').textContent).toContain('G then 6');
    for (let digit = 1; digit <= 9; digit += 1) pressSequence(String(digit));
    expect(onnavigate.mock.calls.map(([href]) => href)).toEqual(
      get(railNav).items.map((item) => item.href),
    );
    expect(onnavigate).not.toHaveBeenCalledWith('/threat-models');
  });

  it('gives an entry past the ninth no keys', async () => {
    await useRail('rail-category-two.json');
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    const items = get(railNav).items;
    expect(items).toHaveLength(10);
    expect(screen.getByTestId(`rail-tip-${items[8].testId}`).textContent).toContain('G then 9');
    expect(screen.getByTestId('rail-tip-nav-settings').textContent).not.toContain('G then');
  });

  it('goes nowhere by the sequence while the single-key shortcuts are off', () => {
    setCharacterKeys(false);
    const onnavigate = vi.fn();
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {}, onnavigate });
    pressSequence('5');
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('keeps the same keys in German, where only the joining word changes', async () => {
    currentLocale.set('de');
    messagesStore.set(loadMessages('de'));
    render(NavRail, { activeEntry: null, collapsed: false, onToggle: () => {} });
    await tick();
    expect(screen.getByTestId('rail-tip-nav-isms').textContent).toMatch(/\nG dann 5$/);
    expect(screen.getByTestId('nav-incident-reports')).toHaveTextContent('Vorfallberichte');
  });

  it('keeps the label of a collapsed lens for assistive technology, drawn for nobody (UA-109)', () => {
    render(NavRail, { activeEntry: null, collapsed: true, onToggle: () => {} });
    const label = screen.getByTestId('nav-isms').querySelector('.rail__label');
    expect(label).toHaveClass('sr-only');
    expect(screen.getByRole('link', { name: 'ISMS' })).toBe(screen.getByTestId('nav-isms'));
    expect(
      rulesOf(styleOf('shell/NavRail.svelte')).some(
        (rule) => rule.selector.includes('.rail__label') && rule.declarations.display === 'none',
      ),
    ).toBe(false);
  });

  it('names its toggle once, the same in both states, and says the state by aria-pressed (UA-107)', async () => {
    const { rerender } = render(NavRail, {
      activeEntry: null,
      collapsed: false,
      onToggle: () => {},
    });
    const toggle = screen.getByTestId('rail-toggle');
    expect(toggle).toHaveAccessibleName('Show icons only');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await rerender({ activeEntry: null, collapsed: true, onToggle: () => {} });
    expect(screen.getByTestId('rail-toggle')).toHaveAccessibleName('Show icons only');
    expect(screen.getByTestId('rail-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  it('draws the controls of the browser on it dark in both themes (UA-108)', () => {
    expect(declarationsOf('shell/NavRail.svelte', '.rail')?.['color-scheme']).toBe('dark');
  });
});

describe('TopBar', () => {
  const signedIn = () =>
    session.set({
      user: { pseudonym: 'p', name: 'Alex Example' },
      rights: [],
      csrfToken: 't',
      firstLoginRequired: false,
    });

  afterEach(() => {
    session.set(null);
    vi.restoreAllMocks();
  });

  it('shows the view title, opens the search and signs out', async () => {
    const logout = vi.spyOn(apiClient, 'logout').mockResolvedValue();
    signedIn();
    const onSearch = vi.fn();
    render(TopBar, { title: 'SAMM', onSearch });
    expect(screen.getByTestId('view-title')).toHaveTextContent('SAMM');
    await fireEvent.click(screen.getByTestId('search-open'));
    expect(onSearch).toHaveBeenCalled();
    await fireEvent.click(screen.getByTestId('sign-out'));
    expect(logout).toHaveBeenCalled();
  });

  it('links the avatar and the name to the own entry, named so that the name contains the visible name', () => {
    signedIn();
    render(TopBar, { title: 'SAMM', onSearch: () => {} });
    const link = screen.getByRole('link', { name: 'Your entry, signed in as Alex Example' });
    expect(link).toBe(screen.getByTestId('user-profile'));
    expect(link).toHaveAttribute('href', '/settings/profile');
    expect(link).toHaveTextContent('Alex Example');
    expect(link).not.toHaveAttribute('title');
    expect(link).not.toHaveAttribute('aria-current');
  });

  it('keeps the visible text of the link inside its name: the avatar adds no text of its own (WCAG 2.1 SC 2.5.3)', () => {
    signedIn();
    render(TopBar, { title: 'SAMM', onSearch: () => {} });
    const link = screen.getByTestId('user-profile');
    const visible = (link.textContent ?? '').replace(/\s+/g, ' ').trim();
    expect(visible).toBe('Alex Example');
    expect(link).toHaveAccessibleName('Your entry, signed in as Alex Example');
    expect(link.getAttribute('aria-label')).toContain(visible);
    expect(link.querySelector('.avatar')).toHaveAttribute('data-initials', 'AE');
  });

  it('marks the link as the current page while the own entry is open', () => {
    signedIn();
    render(TopBar, { title: 'Settings', profileOpen: true, onSearch: () => {} });
    expect(screen.getByTestId('user-profile')).toHaveAttribute('aria-current', 'page');
  });

  it('keeps sign-out a separate act beside the link', () => {
    signedIn();
    render(TopBar, { title: 'SAMM', onSearch: () => {} });
    expect(screen.getByTestId('user-profile')).not.toContainElement(screen.getByTestId('sign-out'));
  });

  it('gives the link a target of its own, hides the name below 1024 px and keeps the avatar link on the phone', () => {
    signedIn();
    render(TopBar, { title: 'SAMM', onSearch: () => {} });
    expect(screen.getByTestId('user-profile')).toHaveClass(
      'link--quiet',
      'link--target',
      'link--target-square',
    );
    expect(
      declarationsOf('shell/TopBar.svelte', '.top-bar__user')?.['--link-quiet-hover-color'],
    ).toBe('var(--color-text-primary)');
    expect(
      declarationsOf('shell/TopBar.svelte', '.top-bar__user-name', '@media (max-width: 1023px)')
        ?.display,
    ).toBe('none');
    const hidden = rulesOf(styleOf('shell/TopBar.svelte')).filter(
      (rule) => rule.selector.includes('.top-bar__user') && rule.declarations.display === 'none',
    );
    expect(hidden.map((rule) => [rule.selector, rule.within])).toEqual([
      ['.top-bar__user-name', '@media (max-width: 1023px)'],
    ]);
  });

  it('shows no account without a session', () => {
    render(TopBar, { title: 'SAMM', onSearch: () => {} });
    expect(screen.queryByTestId('user-profile')).toBeNull();
    expect(screen.queryByTestId('sign-out')).toBeNull();
  });
});

describe('TopBar breadcrumb', () => {
  it('links the lens and the inner steps and marks the last step current', () => {
    breadcrumb.set([
      { label: 'Payments', href: '/samm/scope/payments' },
      { label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' },
    ]);
    render(TopBar, {
      title: 'SAMM',
      root: { name: 'SAMM', href: '/samm' },
      onSearch: () => {},
    });
    expect(screen.getByRole('link', { name: 'SAMM' })).toHaveAttribute('href', '/samm');
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveAttribute(
      'href',
      '/samm/scope/payments',
    );
    expect(screen.getByText('2026 Q4')).toHaveAttribute('aria-current', 'page');
    breadcrumb.set([]);
  });

  it('names the first step by the lens, not by the title, and shows no link without a path', () => {
    breadcrumb.set([{ label: 'Payments', href: '/samm/scope/payments' }]);
    const { unmount } = render(TopBar, {
      title: 'Release',
      root: { name: 'Due', href: '/' },
      onSearch: () => {},
    });
    expect(screen.getByRole('link', { name: 'Due' })).toHaveAttribute('href', '/');
    expect(screen.queryByText('Release')).toBeNull();
    unmount();
    breadcrumb.set([]);
    render(TopBar, { title: 'Due', root: { name: 'Due', href: '/' }, onSearch: () => {} });
    expect(screen.getByTestId('view-title')).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the element of a step by its address when the steps before it change', async () => {
    breadcrumb.set([
      { label: 'Payments', href: '/samm/scope/payments' },
      { label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' },
      { label: 'Governance', href: '/samm/scope/payments/assessment/2026-q4/practice/governance' },
    ]);
    render(TopBar, { title: 'SAMM', root: { name: 'SAMM', href: '/samm' }, onSearch: () => {} });
    const step = screen.getByRole('link', { name: '2026 Q4' }).closest('li');
    breadcrumb.set([
      { label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' },
      { label: 'Governance', href: '/samm/scope/payments/assessment/2026-q4/practice/governance' },
    ]);
    await tick();
    expect(screen.queryByRole('link', { name: 'Payments' })).toBeNull();
    expect(screen.getByRole('link', { name: '2026 Q4' }).closest('li')).toBe(step);
    breadcrumb.set([]);
  });

  it('draws its steps as quiet links that underline, cut their words and turn to the primary ink', () => {
    breadcrumb.set([
      { label: 'Payments', href: '/samm/scope/payments' },
      { label: '2026 Q4', href: '/samm/scope/payments/assessment/2026-q4' },
    ]);
    render(TopBar, { title: 'SAMM', root: { name: 'SAMM', href: '/samm' }, onSearch: () => {} });
    for (const name of ['SAMM', 'Payments']) {
      expect(screen.getByRole('link', { name })).toHaveClass(
        'link--quiet',
        'link--hover-underline',
        'link--truncate',
      );
    }
    expect(
      declarationsOf('shell/TopBar.svelte', '.crumbs__step')?.['--link-quiet-hover-color'],
    ).toBe('var(--color-text-primary)');
    breadcrumb.set([]);
  });
});

describe('the first answer of the rail', () => {
  it('leaves the focus on an entry that stays', async () => {
    clearRail();
    render(NavRail, { activeEntry: 'due', collapsed: false, onToggle: () => {} });
    for (const id of ['nav-due', 'nav-catalogs']) {
      clearRail();
      await tick();
      const entry = screen.getByTestId(id);
      entry.focus();
      await useRail('rail.json');
      await tick();
      expect(screen.getByTestId('nav-samm')).toBeInTheDocument();
      expect(document.activeElement).toBe(entry);
      expect(screen.getByTestId(id)).toBe(entry);
    }
  });
});

describe('a later answer of the rail', () => {
  it('leaves the focus on an entry that gains a description', async () => {
    setCharacterKeys(false);
    try {
      const list = await railOf();
      const plain = structuredClone(list);
      for (const entry of plain.groups.flatMap((group) => group.entries)) {
        delete entry.display.description;
      }
      railRead.set({ state: 'ready', list: plain });
      render(NavRail, { activeEntry: 'due', collapsed: false, onToggle: () => {} });
      const entry = screen.getByTestId('nav-samm');
      expect(entry).not.toHaveAttribute('aria-describedby');
      entry.focus();
      railRead.set({ state: 'ready', list });
      await tick();
      expect(document.activeElement).toBe(entry);
      expect(screen.getByTestId('nav-samm')).toBe(entry);
      expect(entry).toHaveAccessibleDescription('OWASP SAMM assessments of teams and services');
    } finally {
      setCharacterKeys(true);
    }
  });
});

describe('a long name in the command palette', () => {
  it('wraps inside its row, and breaks where it is one word', () => {
    const name = declarationsOf('shell/CommandPalette.svelte', '.palette__name');
    expect(name).toMatchObject({ 'min-inline-size': '0', 'overflow-wrap': 'anywhere' });
  });
});

describe('BottomBar', () => {
  /** @returns the names of the bar's own entries, without "More" */
  const barNames = () =>
    get(railNav)
      .items.filter((item) => screen.queryByTestId(`bottom-${item.testId}`) !== null)
      .map((item) => item.name);

  it('holds the first four entries of the rail and opens "More" with the others', async () => {
    render(BottomBar, { activeEntry: 'reports' });
    expect(barNames()).toEqual(['Due', 'SAMM', 'Threat models', 'Incident reports']);
    expect(barNames()).toHaveLength(BOTTOM_COUNT);
    expect(screen.getByTestId('bottom-more')).toHaveClass('bottom-bar__item--active');
    await fireEvent.click(screen.getByTestId('bottom-more'));
    expect(screen.getByRole('link', { name: /Reports/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Test notes/ })).toHaveAttribute('href', '/test-note');
  });

  it('follows the list: without a module the next entry moves into the bar', async () => {
    render(BottomBar, { activeEntry: 'due' });
    await useRail('rail-module-off.json');
    expect(barNames()).toEqual(['Due', 'SAMM', 'Incident reports', 'ISMS']);
    await useRail('rail-reordered.json');
    expect(barNames()).toEqual(
      get(railNav)
        .items.slice(0, BOTTOM_COUNT)
        .map((item) => item.name),
    );
  });

  it('has the fixed lenses in the bar before the list was read', () => {
    clearRail();
    render(BottomBar, { activeEntry: 'due' });
    expect(barNames()).toEqual(['Due', 'Catalogs', 'Reports', 'Settings']);
  });

  it('offers "More" only while there is an entry behind it', async () => {
    clearRail();
    render(BottomBar, { activeEntry: 'due' });
    expect(screen.queryByTestId('bottom-more')).toBeNull();
    await useRail('rail.json');
    await fireEvent.click(screen.getByTestId('bottom-more'));
    expect(screen.getByRole('link', { name: /Reports/ })).toBeInTheDocument();
    clearRail();
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await useRail('rail.json');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('CommandPalette', () => {
  it('filters the views as the user types and opens the first match on Enter', async () => {
    const onnavigate = vi.fn();
    render(CommandPalette, { open: true, onnavigate });
    const input = screen.getByTestId('search-input');
    await fireEvent.input(input, { target: { value: 'inci' } });
    expect(screen.getByTestId('search-result-incident-reports')).toBeInTheDocument();
    expect(screen.queryByTestId('search-result-samm')).toBeNull();
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onnavigate).toHaveBeenCalledWith('/incident-reports');
  });

  it('says when nothing matches, and opens with Ctrl+K', async () => {
    const onnavigate = vi.fn();
    const { container } = render(CommandPalette, { open: false, onnavigate });
    await fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(container.ownerDocument.querySelector('dialog')?.hasAttribute('open')).toBe(true);
    await fireEvent.input(screen.getByTestId('search-input'), { target: { value: 'zzz' } });
    expect(screen.getByText('No view matches.')).toBeInTheDocument();
    await fireEvent.keyDown(screen.getByTestId('search-input'), { key: 'Enter' });
    expect(onnavigate).not.toHaveBeenCalled();
  });

  it('offers a document category by its name, and nothing of an element without an entry', async () => {
    const onnavigate = vi.fn();
    render(CommandPalette, { open: true, onnavigate });
    const input = screen.getByTestId('search-input');
    await fireEvent.input(input, { target: { value: 'test no' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onnavigate).toHaveBeenCalledWith('/test-note');
    await useRail('rail-module-off.json');
    await fireEvent.input(input, { target: { value: 'threat' } });
    expect(screen.queryByTestId('search-result-threat-models')).toBeNull();
    expect(screen.getByText('No view matches.')).toBeInTheDocument();
  });

  it('opens a clicked result', async () => {
    const onnavigate = vi.fn();
    render(CommandPalette, { open: true, onnavigate });
    await fireEvent.click(screen.getByTestId('search-result-settings'));
    expect(onnavigate).toHaveBeenCalledWith('/settings');
  });

  it('starts every opening with an empty search that has the focus', async () => {
    const { rerender } = render(CommandPalette, { open: true, onnavigate: () => {} });
    await vi.waitFor(() => expect(screen.getByTestId('search-input')).toHaveFocus());
    await fireEvent.input(screen.getByTestId('search-input'), { target: { value: 'inci' } });
    expect(screen.getByTestId('search-input')).toHaveValue('inci');
    await rerender({ open: false });
    await rerender({ open: true });
    await vi.waitFor(() => expect(screen.getByTestId('search-input')).toHaveFocus());
    expect(screen.getByTestId('search-input')).toHaveValue('');
  });
});

describe('the announcer', () => {
  it('says each announcement after a pause, so that the same text said twice is read twice', async () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      announce('Saved for you at 09:51');
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Saved for you at 09:51']);
      announce('Saved for you at 09:51');
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Saved for you at 09:51']);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('keeps the polite and the assertive region apart, drops empty parts and says nothing for nothing', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      announce('Refused', { assertive: true });
      announce(['Two people match.', ' ']);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.assertive).toEqual(['Refused']);
      expect(announcements.polite).toEqual(['Two people match.']);
      announce(['', '']);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);
      announce('Waiting');
      clearAnnouncements();
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('keeps what another producer announced within the pause, and says each text once', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      announce('Saved for you at 09:51');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS / 2);
      announce(['Saved for everyone at 09:52', 'Saved for you at 09:51']);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS / 2);
      // The pause that began with the first is not started again: both are said when it ends.
      expect(announcements.polite).toEqual([
        'Saved for you at 09:51',
        'Saved for everyone at 09:52',
      ]);
      announce('Saved for everyone at 09:52');
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Saved for everyone at 09:52']);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('takes back the own part of an owned announcement, and leaves a sentence another one shares', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      // Two producers say the same sentence: it waits once, and it stays until both took it back.
      const first = announceOwned(['Refused', 'Only the first']);
      const second = announceOwned('Refused');
      announce('Saved for you at 09:51');
      first();
      first();
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Refused', 'Saved for you at 09:51']);
      // A sentence that is already written is being read: the owner that goes now takes nothing back.
      second();
      expect(announcements.polite).toEqual(['Refused', 'Saved for you at 09:51']);
      // An owner of an earlier pause holds nothing of a later one: the same words of another producer stay.
      announce('Refused');
      second();
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Refused']);
      // The last owner that goes takes the sentence, and the pause ends with nothing to write.
      const alone = announceOwned('Nobody matches.', { assertive: true });
      alone();
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.assertive).toEqual([]);
      // An announcement of nothing has no owner: its act changes nothing.
      announceOwned('')();
      expect(announcements.polite).toEqual([]);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('takes back a sentence that still waits for its pause, and only that one', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      announce('9 people match.');
      announce('Saved for you at 09:51');
      retract('9 people match.');
      retract('Never announced');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Saved for you at 09:51']);
      // A sentence that is already written is being read: it stays.
      retract('Saved for you at 09:51');
      expect(announcements.polite).toEqual(['Saved for you at 09:51']);
      announce('Nobody matches.');
      retract('Nobody matches.');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('says no count of a list that is gone before the announcer has written it', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      const count = filterAnnouncer(() => '3 documents match.');
      count.changed();
      vi.advanceTimersByTime(FILTER_ANNOUNCE_DELAY_MS);
      // The count is with the announcer, in its pause: the list goes now.
      count.stop();
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual([]);

      const rested = filterAnnouncer(() => '2 documents match.');
      rested.changed();
      vi.advanceTimersByTime(FILTER_ANNOUNCE_DELAY_MS + ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['2 documents match.']);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('says in the scope on top: a dialog, a dialog over it, and the root again once they are left', () => {
    vi.useFakeTimers();
    const outer = createAnnouncementRegions();
    const inner = createAnnouncementRegions();
    try {
      clearAnnouncements();
      enterAnnouncementScope(outer);
      announce('9 people match.');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(outer.polite).toEqual(['9 people match.']);
      expect(announcements.polite).toEqual([]);
      enterAnnouncementScope(inner);
      enterAnnouncementScope(inner);
      announce('Refused', { assertive: true });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(inner.assertive).toEqual(['Refused']);
      expect(outer.assertive).toEqual([]);
      // What waits when the dialog on top closes is said in the one under it, after what the dialog said just before.
      announce('Changes applied.');
      leaveAnnouncementScope(inner);
      expect(inner.assertive).toEqual([]);
      expect(outer.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(outer.polite).toEqual(['Changes applied.']);
      expect(outer.assertive).toEqual(['Refused']);
      expect(inner.polite).toEqual([]);
      // Once the read window is over, what the dialog said counts as read and is not said again under it.
      vi.advanceTimersByTime(READ_WINDOW_MS);
      leaveAnnouncementScope(outer);
      leaveAnnouncementScope(outer);
      leaveAnnouncementScope(announcements);
      announce('Saved for you at 09:51');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Saved for you at 09:51']);
    } finally {
      leaveAnnouncementScope(inner);
      leaveAnnouncementScope(outer);
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('keeps the dialog on top current when one under it closes first', () => {
    vi.useFakeTimers();
    const outer = createAnnouncementRegions();
    const inner = createAnnouncementRegions();
    try {
      clearAnnouncements();
      enterAnnouncementScope(outer);
      enterAnnouncementScope(inner);
      leaveAnnouncementScope(outer);
      announce('One person matches.');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(inner.polite).toEqual(['One person matches.']);
      expect(outer.polite).toEqual([]);
      vi.advanceTimersByTime(READ_WINDOW_MS);
      leaveAnnouncementScope(inner);
      announce('No person matches.');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['No person matches.']);
    } finally {
      leaveAnnouncementScope(inner);
      leaveAnnouncementScope(outer);
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('says again under it what a dialog said when it closes within the read window', () => {
    vi.useFakeTimers();
    const dialog = createAnnouncementRegions();
    try {
      clearAnnouncements();
      enterAnnouncementScope(dialog);
      announce('Changes applied.');
      announce('Refused', { assertive: true });
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(dialog.polite).toEqual(['Changes applied.']);
      // The dialog closes before the screen reader may have read its regions: they go with it.
      vi.advanceTimersByTime(READ_WINDOW_MS - ANNOUNCE_DELAY_MS - 1);
      leaveAnnouncementScope(dialog);
      expect(dialog.polite).toEqual([]);
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Changes applied.']);
      expect(announcements.assertive).toEqual(['Refused']);
    } finally {
      leaveAnnouncementScope(dialog);
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('says in the scope under it what a dialog said, before what still waits, each text once', () => {
    vi.useFakeTimers();
    const dialog = createAnnouncementRegions();
    try {
      clearAnnouncements();
      enterAnnouncementScope(dialog);
      announce('Row removed.');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      announce(['Changes applied.', 'Row removed.']);
      leaveAnnouncementScope(dialog);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.polite).toEqual(['Row removed.', 'Changes applied.']);
    } finally {
      leaveAnnouncementScope(dialog);
      clearAnnouncements();
      vi.useRealTimers();
    }
  });

  it('empties the region and drops what waits there when nothing is announced', () => {
    vi.useFakeTimers();
    try {
      clearAnnouncements();
      announce('Saved for you at 09:51');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      announce('Saved for everyone at 09:52');
      announce(['', ' ']);
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS * 2);
      // Nothing arrives after the pause: the waiting text and its pause are gone.
      expect(announcements.polite).toEqual([]);
      // The assertive region keeps what waits for it.
      announce('Refused', { assertive: true });
      announce('');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS);
      expect(announcements.assertive).toEqual(['Refused']);
      // A later announcement starts a pause of its own.
      announce('Saved for everyone at 09:53');
      vi.advanceTimersByTime(ANNOUNCE_DELAY_MS - 1);
      expect(announcements.polite).toEqual([]);
      vi.advanceTimersByTime(1);
      expect(announcements.polite).toEqual(['Saved for everyone at 09:53']);
    } finally {
      clearAnnouncements();
      vi.useRealTimers();
    }
  });
});

describe('AppShell', () => {
  const signedIn = (firstLoginRequired = false) => ({
    user: { pseudonym: 'p', name: 'Alex Example' },
    rights: [],
    csrfToken: 't',
    firstLoginRequired,
  });

  afterEach(() => session.set(null));

  function shell(onnavigate: (href: string) => void = () => {}) {
    return render(AppShell, { place: DUE, onnavigate, content: textSnippet('content') });
  }

  it('reads the rail with every session, and the four places follow the new order', async () => {
    const read = vi.spyOn(apiClient, 'getRail').mockResolvedValue(await railOf());
    session.set(signedIn());
    const onnavigate = vi.fn();
    shell(onnavigate);
    await vi.waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    const before = hrefAt(2);
    read.mockResolvedValue(await railOf('rail-reordered.json'));
    // What the event `configuration-applied` does: the session is read again (`stores/app.ts`).
    session.set(signedIn());
    await vi.waitFor(() => expect(hrefAt(2)).not.toBe(before));
    await tick();
    const { items } = get(railNav);
    const drawn = screen
      .getAllByRole('link')
      .map((link) => link.dataset.testid)
      .filter((id) => id?.startsWith('nav-'));
    expect(drawn).toEqual(items.map((item) => item.testId));
    for (const item of items.slice(0, BOTTOM_COUNT)) {
      expect(screen.getByTestId(`bottom-${item.testId}`)).toBeInTheDocument();
    }
    pressSequence('2');
    expect(onnavigate).toHaveBeenLastCalledWith(items[1].href);
    await fireEvent.click(screen.getByTestId('search-open'));
    expect(screen.getByTestId('search-result-keys-' + items[1].id)).toHaveTextContent('G then 2');
  });

  it('reads no rail before the first login is done, and forgets the one of the session before', async () => {
    const read = vi.spyOn(apiClient, 'getRail').mockResolvedValue(await railOf());
    session.set(signedIn(true));
    shell();
    await tick();
    expect(read).not.toHaveBeenCalled();
    expect(screen.queryByTestId('nav-samm')).toBeNull();
    expect(screen.getByTestId('nav-due')).toBeInTheDocument();
    session.set(signedIn());
    expect(await screen.findByTestId('nav-samm')).toBeInTheDocument();
  });

  it('frames the view with notices, a skip link and a toggleable rail', async () => {
    render(AppShell, {
      place: DUE,
      onnavigate: () => {},
      notices: textSnippet('notice'),
      content: textSnippet('content'),
    });
    expect(screen.getByRole('main')).toHaveTextContent('content');
    expect(screen.getByText('notice')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main');
    await fireEvent.click(screen.getByTestId('rail-toggle'));
    expect(readRailCollapsed()).toBe(true);
    await fireEvent.click(screen.getByTestId('search-open'));
    expect(screen.getByTestId('search-input')).toBeInTheDocument();
  });

  it('leaves the live regions of the announcer to the root of the app', () => {
    render(AppShell, {
      place: DUE,
      onnavigate: () => {},
      content: textSnippet('content'),
    });
    expect(screen.queryByTestId('announcer-polite')).toBeNull();
    expect(screen.queryByTestId('announcer-assertive')).toBeNull();
  });

  it('draws one polite and one assertive region from the first render, and fills them with what is announced', async () => {
    clearAnnouncements();
    render(LiveRegions);
    const polite = screen.getByTestId('announcer-polite');
    const assertive = screen.getByTestId('announcer-assertive');
    expect(polite).toHaveAttribute('aria-live', 'polite');
    expect(assertive).toHaveAttribute('aria-live', 'assertive');
    expect(polite).toHaveTextContent('');
    expect(polite.querySelectorAll('p')).toHaveLength(0);
    announce(['Saved for everyone at 09:52', '']);
    announce('Not saved', { assertive: true });
    await vi.waitFor(() => expect(polite).toHaveTextContent('Saved for everyone at 09:52'));
    expect(polite.querySelectorAll('p')).toHaveLength(1);
    await vi.waitFor(() => expect(assertive).toHaveTextContent('Not saved'));
    clearAnnouncements();
  });

  it('keeps the browser from saving the page on Meta+S and Ctrl+S outside a dialog, and leaves Alt+S alone', async () => {
    render(AppShell, {
      place: DUE,
      onnavigate: () => {},
      content: textSnippet('content'),
    });
    const main = screen.getByRole('main');
    // `fireEvent` returns `false` when a handler cancelled the event.
    expect(await fireEvent.keyDown(main, { key: 's', metaKey: true })).toBe(false);
    expect(await fireEvent.keyDown(main, { key: 's', ctrlKey: true })).toBe(false);
    expect(await fireEvent.keyDown(main, { key: 's', ctrlKey: true, altKey: true })).toBe(true);
    expect(await fireEvent.keyDown(main, { key: 'S', metaKey: true, shiftKey: true })).toBe(true);
    const palette = () => screen.getByTestId('search-input').closest('dialog');
    expect(palette()?.hasAttribute('open')).toBe(false);
    await fireEvent.keyDown(main, { key: 'k', ctrlKey: true });
    expect(palette()?.hasAttribute('open')).toBe(true);
  });

  it('hands profileOpen to the top bar: the account link is the current page', () => {
    vi.spyOn(apiClient, 'getRail').mockReturnValue(new Promise(() => {}));
    session.set(signedIn());
    render(AppShell, {
      place: { answer: 'view', entry: 'settings', title: 'Settings', root: null },
      profileOpen: true,
      onnavigate: () => {},
      content: textSnippet('content'),
    });
    expect(screen.getByTestId('user-profile')).toHaveAttribute('aria-current', 'page');
    session.set(null);
  });

  it('shows no connection state, but keeps it as a data attribute for the end-to-end suite', () => {
    streamState.set('connected');
    const { container } = render(AppShell, {
      place: DUE,
      onnavigate: () => {},
      content: textSnippet('content'),
    });
    expect(container.querySelector('.app-shell')).toHaveAttribute('data-stream', 'connected');
    expect(screen.queryByText('Live')).toBeNull();
  });
});

/**
 * The geometry of the shell is read from tokens.css: the bars take `--bar-height`, the phone inset is one token, and
 * a full height is the dynamic viewport, so the browser's own bars on a phone do not cut the page off.
 */
describe('shell geometry', () => {
  const source = (name: string) => fs.readFileSync(path.resolve(__dirname, name), 'utf8');

  it.each([
    ['TopBar.svelte', 'top'],
    ['BottomBar.svelte', 'bottom'],
  ])(
    '%s is at least --bar-height high, grows with its content and publishes its height',
    (name, bar) => {
      const text = source(name);
      expect(text).toContain('min-block-size: var(--bar-height)');
      expect(text).not.toMatch(/[^-]block-size: var\(--bar-height\)/);
      expect(text).toContain(`{@attach publishBarHeight('${bar}')}`);
    },
  );

  it.each([
    ['../components/Sheet.svelte', 1],
    ['../templates/TriagePage.svelte', 4],
  ])('%s stands clear of the top bar by the height it really has', (name, uses) => {
    const text = source(name);
    expect(text.match(/var\(--top-bar-height\)/g)).toHaveLength(uses);
    expect(text).not.toContain('var(--bar-height)');
  });

  it('draws the top bar opaque, without a mix or a blur behind it', () => {
    const text = source('TopBar.svelte');
    expect(text).not.toContain('color-mix');
    expect(text).not.toContain('backdrop-filter');
  });

  it.each(['AppShell.svelte', 'GateFrame.svelte', 'NavRail.svelte', '../../routes/+layout.svelte'])(
    '%s takes the dynamic or small viewport height, never 100vh',
    (name) => {
      const text = source(name);
      expect(text).not.toContain('100vh');
      expect(text).toMatch(/100[ds]vh/);
    },
  );

  it.each(['AppShell.svelte', 'GateFrame.svelte', 'TopBar.svelte'])(
    '%s insets on a phone by --inset-phone',
    (name) => {
      expect(source(name)).toContain('var(--inset-phone)');
    },
  );
});

describe('the root layout', () => {
  it('names the view in the title of the document through svelte:head, never by writing document.title', () => {
    const text = fs.readFileSync(path.resolve(__dirname, '../../routes/+layout.svelte'), 'utf8');
    expect(text).toMatch(/<svelte:head>[\s\S]*<title>\{\$t\('page\.title'[\s\S]*<\/svelte:head>/);
    expect(text).not.toContain('document.title');
  });
});
