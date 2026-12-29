import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { openingByPage } from '../focus';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { textSnippet } from '../test/snippets';
import { declarationsOf } from '../test/styles';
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
      objectHref: '/incident-reports',
      title: 'Years',
      href: '/incident-reports',
    });
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Years');
  });

  it('stays an h2 beside the sheet of another object', () => {
    render(ColumnHeadUnderTemplate, {
      objectHref: '/incident-reports/year/2026',
      title: 'Years',
      href: '/incident-reports',
    });
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Years');
  });

  it('hands out its heading ready to take the focus', () => {
    const { component } = render(ColumnHead, {
      kind: 'samm',
      kindLabel: 'Scope',
      title: 'Scopes',
      href: '/samm',
    });
    component.heading()?.focus();
    expect(screen.getByRole('heading', { level: 2 })).toHaveFocus();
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

  describe('the place of the object, for the focus of an act above the columns', () => {
    /** A column with a heading of the given level, or with a line of text only. */
    const headed = (heading: (object: boolean) => string | null) =>
      createRawSnippet((current: () => Level, options: () => { object: boolean }) => ({
        render: () => {
          const tag = heading(options().object);
          return tag
            ? `<div><${tag}>${current().title}</${tag}></div>`
            : `<p>${current().title}</p>`;
        },
      }));

    it('is the heading of the object', () => {
      const { component } = render(TriagePage, props(chain('a', 'b')));
      component.objectPlace()?.focus();
      expect(screen.getByRole('heading', { level: 1, name: 'Title b' })).toHaveFocus();
    });

    it('is the head of the column beside an object without a heading', () => {
      const { component } = render(TriagePage, {
        ...props(chain('a', 'b')),
        column: headed((object) => (object ? null : 'h2')),
      });
      component.objectPlace()?.focus();
      expect(screen.getByRole('heading', { level: 2, name: 'Title a' })).toHaveFocus();
    });

    it('is the column of the object where no heading and no way up are drawn', () => {
      const { component } = render(TriagePage, {
        ...props(chain('a')),
        column: headed(() => null),
      });
      component.objectPlace()?.focus();
      expect(document.querySelector('[data-object-column]')).toHaveFocus();
    });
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

  describe('an object whose title is still read', () => {
    const plain = createRawSnippet((current: () => Level) => ({
      render: () => `<div><p>${current().title}</p></div>`,
    }));
    const unread = (key: string): Level => ({ ...level(key), title: 'Loading…', pending: true });
    const pause = () => new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));

    it('is announced once its title is there, with the title, and not a second time', async () => {
      clearAnnouncements();
      const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
      await rerender({ levels: [level('a'), unread('c')] });
      await pause();
      expect(announcements.polite).toEqual([]);
      await rerender({ levels: chain('a', 'c') });
      await vi.waitFor(() => expect(announcements.polite).toEqual(['Now showing Title c']));
      // The same object in a chain that was built again (a list beside it was read) is not a new object.
      clearAnnouncements();
      await rerender({ levels: chain('a', 'c') });
      await pause();
      expect(announcements.polite).toEqual([]);
    });

    it('takes its announcement back when the person leaves it within the pause of the announcer', async () => {
      clearAnnouncements();
      const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
      await rerender({ levels: [level('a'), unread('c')] });
      await pause();
      // The title arrives and is handed to the announcer; the person moves on before the pause ends.
      await rerender({ levels: chain('a', 'c') });
      await rerender({ levels: [level('a'), unread('d')] });
      await pause();
      expect(announcements.polite).toEqual([]);
    });

    it('takes its announcement back when the page goes within the pause of the announcer', async () => {
      clearAnnouncements();
      const view = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
      await view.rerender({ levels: [level('a'), unread('c')] });
      await pause();
      await view.rerender({ levels: chain('a', 'c') });
      view.unmount();
      await pause();
      expect(announcements.polite).toEqual([]);
    });

    it('is not announced when the person left it before its title was read', async () => {
      clearAnnouncements();
      const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
      await rerender({ levels: [level('a'), unread('c')] });
      await pause();
      await rerender({ levels: [level('a'), unread('d')] });
      await pause();
      // Nothing was said of the object that was left; the one the person moved to is said once its title is there.
      expect(announcements.polite).toEqual([]);
      await rerender({ levels: chain('a', 'd') });
      await vi.waitFor(() => expect(announcements.polite).toEqual(['Now showing Title d']));
    });

    it('owes it no announcement any more when the person comes back and its heading takes the focus', async () => {
      clearAnnouncements();
      // An object draws its heading once its title is read; the column is drawn anew for each object.
      const headed = createRawSnippet((current: () => Level) => ({
        render: () =>
          current().pending
            ? `<div><p>${current().title}</p></div>`
            : `<div><h1>${current().title}</h1></div>`,
      }));
      const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: headed });
      await rerender({ levels: [level('a'), unread('c')] });
      await pause();
      await rerender({ levels: chain('a', 'd') });
      await vi.waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title d' })),
      );
      await rerender({ levels: chain('a', 'c') });
      await vi.waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Title c' })),
      );
      await pause();
      // The heading says it: the announcement that waited for the first visit went with that visit.
      expect(announcements.polite).toEqual([]);
    });

    it('is announced with its title when the title is there before the page is drawn again', async () => {
      clearAnnouncements();
      const { rerender } = render(TriagePage, { ...props(chain('a', 'b')), column: plain });
      void rerender({ levels: [level('a'), unread('c')] });
      await rerender({ levels: chain('a', 'c') });
      await vi.waitFor(() => expect(announcements.polite).toEqual(['Now showing Title c']));
    });

    it('says nothing for an object of a visit by its address, read or not', async () => {
      clearAnnouncements();
      const { rerender } = render(TriagePage, {
        ...props([level('a'), unread('c')]),
        column: plain,
      });
      await rerender({ levels: chain('a', 'c') });
      await pause();
      expect(announcements.polite).toEqual([]);
    });
  });

  it('draws nothing for an empty chain', () => {
    render(TriagePage, props([]));
    expect(screen.getByTestId('triage')).toHaveAttribute('data-columns', '0');
  });
});

describe('the focus ring of a row in the first list column (UA-110)', () => {
  const FILE = 'templates/TriagePage.svelte';
  const tokens = fs.readFileSync(path.resolve(__dirname, '../../styles/tokens.css'), 'utf8');
  const base = fs.readFileSync(path.resolve(__dirname, '../../styles/base.css'), 'utf8');

  /** @returns the length of a token of `tokens.css` in px, read from its `rem` value */
  function px(token: string): number {
    // eslint-disable-next-line security/detect-non-literal-regexp -- a token name of this test
    const rem = new RegExp(`${token}:\\s*([0-9.]+)rem`).exec(tokens);
    if (!rem) throw new Error(`${token} is no rem length of tokens.css`);
    return Number(rem[1]) * 16;
  }

  /**
   * @returns how far the focus ring reaches past its control, in px, as the end-to-end check measures it
   *   (`web-e2e/tests/helpers/focus-ring.js`): the widest spread of `--focus-ring`, or the outline of forced colours
   *   with its offset (`base.css`), whichever reaches further
   */
  function ringReach(): number {
    const ring = /--focus-ring:\s*([^;]+);/.exec(tokens);
    if (!ring) throw new Error('tokens.css has no --focus-ring');
    const outline = /outline:\s*(\d+)px solid transparent;\s*outline-offset:\s*(\d+)px/.exec(base);
    if (!outline) throw new Error('base.css has no transparent outline with an offset in px');
    return Math.max(
      ...[...ring[1].matchAll(/0 0 0 (\d+)px/g)].map((spread) => Number(spread[1])),
      Number(outline[1]) + Number(outline[2]),
    );
  }

  it('measures the ring from the tokens: 4 px of shadow, and 2 px of outline at 2 px under forced colours', () => {
    expect(ringReach()).toBe(4);
  });

  it('keeps room at the start of the column for the ring, which the scrolling column would clip', () => {
    const list = declarationsOf(FILE, '.triage__column--list')!;
    // The column scrolls, so it clips on both axes: the room is its own padding.
    expect(list['overflow-y']).toBe('auto');
    const room = /^var\((--space-\d+)\)$/.exec(list['--ring-room']);
    expect(room).not.toBeNull();
    expect(px(room![1])).toBeGreaterThanOrEqual(ringReach());
    expect(list['padding-inline']).toBe('var(--ring-room) var(--space-3)');
    // The ring of the last row needs the same room under it, in the first list column and in a second one.
    const under = /^var\((--space-\d+)\)$/.exec(list['padding-block-end']);
    expect(under).not.toBeNull();
    expect(px(under![1])).toBeGreaterThanOrEqual(ringReach());
  });

  it('takes the room back by a margin and adds it to the width, so the rows and the other columns keep their place', () => {
    const list = declarationsOf(FILE, '.triage__column--list')!;
    expect(list['margin-inline-start']).toBe('calc(-1 * var(--ring-room))');
    const column = declarationsOf(FILE, '.triage__column')!;
    expect(column.flex).toBe('0 0 calc(var(--column-width, 100%) + var(--ring-room, 0px))');
    expect(column['max-inline-size']).toBe(
      'calc(var(--column-width, 100%) + var(--ring-room, 0px))',
    );
  });

  it('leaves a second list column as it was: the room of its own padding after the hairline', () => {
    const second = declarationsOf(FILE, '.triage__column--list + .triage__column--list')!;
    expect(second['--ring-room']).toBe('0px');
    expect(
      px(/^var\((--space-\d+)\)$/.exec(second['padding-inline-start'])![1]),
    ).toBeGreaterThanOrEqual(ringReach());
  });
});
