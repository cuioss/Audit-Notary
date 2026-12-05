import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { openingByPage } from '../focus';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { textSnippet } from '../test/snippets';
import ColumnHead from '../components/ColumnHead.svelte';
import ColumnHeadUnderTemplate from '../test/ColumnHeadUnderTemplate.svelte';
import DashboardPage from './DashboardPage.svelte';
import TriagePage, { type Level } from './TriagePage.svelte';
import WizardPage from './WizardPage.svelte';

describe('page templates', () => {
  it('give every page one h1', () => {
    render(DashboardPage, {
      props: { title: 'Due', intro: 'intro', testId: 'd', children: textSnippet('body') },
    });
    render(WizardPage, {
      props: {
        title: 'Welcome',
        intro: 'intro',
        children: textSnippet('step'),
        actions: textSnippet('act'),
      },
    });
    expect(
      screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent),
    ).toEqual(['Due', 'Welcome']);
    expect(screen.getByText('act')).toBeInTheDocument();
  });
});

describe('ColumnHead under a template of columns (UA-095)', () => {
  it('is the h1 of the page where its list is the object of the chain', () => {
    render(ColumnHeadUnderTemplate, {
      objectHref: '/incidents',
      title: 'Years',
      href: '/incidents',
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Years');
  });

  it('stays an h2 beside the sheet of another object', () => {
    render(ColumnHeadUnderTemplate, {
      objectHref: '/incidents/2026',
      title: 'Years',
      href: '/incidents',
    });
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Years');
  });

  it('is an h2 outside a template of columns', () => {
    render(ColumnHead, { kind: 'samm', kindLabel: 'Scope', title: 'Scopes', href: '/samm' });
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Scopes');
  });
});

describe('TriagePage', () => {
  const level = (key: string): Level => ({
    key,
    kind: 'samm',
    kindLabel: 'Level',
    title: `Title ${key}`,
    href: `/${key}`,
  });
  const chain = (...keys: string[]): Level[] => keys.map(level);

  const column = createRawSnippet((current: () => Level, options: () => { object: boolean }) => ({
    render: () =>
      options().object
        ? `<div><h1>${current().title}</h1></div>`
        : `<div><p>${current().title}</p></div>`,
  }));

  const props = (levels: Level[], objectMin?: number) => ({
    levels,
    column,
    objectMin,
    stripLabel: 'Hidden levels',
    returnLabel: 'Back to the object',
    upLabel: (parent: Level) => `Up to ${parent.title}`,
    announce: (object: Level) => `Now showing ${object.title}`,
    testId: 'triage',
  });

  it('shows the last two levels at the fallback width and names the hidden ones in a strip', () => {
    render(TriagePage, props(chain('a', 'b', 'c', 'd', 'e')));
    const page = screen.getByTestId('triage');
    expect(page).toHaveAttribute('data-columns', '2');
    expect(page).toHaveAttribute('data-strip', 'names');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Title e');
    expect(screen.getByRole('navigation', { name: 'Hidden levels' })).toBeInTheDocument();
    expect(screen.getByTestId('strip-a')).toHaveTextContent('Title a');
    expect(screen.getByTestId('strip-a')).not.toHaveAttribute('title');
    expect(screen.queryByTestId('triage-up')).toBeNull();
  });

  it('peeks at a hidden level and returns to the object', async () => {
    render(TriagePage, props(chain('a', 'b', 'c', 'd', 'e')));
    await fireEvent.click(screen.getByTestId('strip-a'));
    expect(screen.getByText('Title a')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.queryByTestId('triage-strip-left')).toBeNull();
    await fireEvent.click(screen.getByTestId('strip-return'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Title e');
    expect(screen.getByTestId('triage-strip-left')).toBeInTheDocument();
  });

  it('shows only the marks with their titles where room is short', () => {
    render(TriagePage, props(chain('a', 'b', 'c'), 700));
    expect(screen.getByTestId('triage')).toHaveAttribute('data-strip', 'marks');
    expect(screen.getByTestId('strip-a')).toHaveAttribute('title', 'Level: Title a');
  });

  it('offers an Up link to the parent with one column', () => {
    render(TriagePage, props(chain('a', 'b'), 800));
    expect(screen.getByTestId('triage')).toHaveAttribute('data-columns', '1');
    expect(screen.getByTestId('triage-up')).toHaveTextContent('Up to Title a');
    expect(screen.getByTestId('triage-up')).toHaveAttribute('href', '/a');
  });

  it('moves the focus to the heading of a new object and says nothing more: the heading is read out', async () => {
    clearAnnouncements();
    const { rerender } = render(TriagePage, props(chain('a', 'b')));
    expect(screen.queryByRole('status')).toBeNull();
    await rerender({ levels: chain('a', 'c') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 })),
    );
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.polite).toEqual([]);
  });

  it('leaves the focus and the announcements alone for an object the page opened by itself, once', async () => {
    clearAnnouncements();
    const { rerender } = render(TriagePage, props(chain('a')));
    openingByPage('/b');
    await rerender({ levels: chain('a', 'b') });
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(document.activeElement).toBe(document.body);
    expect(announcements.polite).toEqual([]);
    // The mark is used up: the person's own move to the same address takes the focus.
    await rerender({ levels: chain('a', 'c') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title c' })),
    );
    await rerender({ levels: chain('a', 'b') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title b' })),
    );
  });

  it('forgets the mark of a navigation the person overtook: a later visit takes the focus', async () => {
    const { rerender } = render(TriagePage, props(chain('a')));
    openingByPage('/b');
    await rerender({ levels: chain('a', 'c') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title c' })),
    );
    await rerender({ levels: chain('a', 'b') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title b' })),
    );
  });

  it('forgets a mark that a fresh page never reached: a later visit takes the focus', async () => {
    openingByPage('/b');
    const { rerender } = render(TriagePage, props(chain('a')));
    await rerender({ levels: chain('a', 'b') });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title b' })),
    );
  });

  it('announces a new object that has no heading to take the focus', async () => {
    clearAnnouncements();
    const plain = createRawSnippet((current: () => Level) => ({
      render: () => `<div><p>${current().title}</p></div>`,
    }));
    const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
    await rerender({ levels: chain('a', 'c') });
    await vi.waitFor(() => expect(announcements.polite).toEqual(['Now showing Title c']));
  });

  it('draws nothing for an empty chain', () => {
    render(TriagePage, props([]));
    expect(screen.getByTestId('triage')).toHaveAttribute('data-columns', '0');
  });
});
