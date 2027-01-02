import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import { ANNOUNCE_DELAY_MS, announcements, clearAnnouncements } from '../shell/announcer.svelte';
import { textSnippet } from '../test/snippets';
import { declarationsOf, rulesOf, styleOf } from '../test/styles';
import { currentLocale } from '../i18n';
import Avatar from './Avatar.svelte';
import CatalogLabel from './CatalogLabel.svelte';
import Chip from './Chip.svelte';
import ColumnHead from './ColumnHead.svelte';
import Disclosure from './Disclosure.svelte';
import EmptyState from './EmptyState.svelte';
import GapStrip from './GapStrip.svelte';
import GridCell from './GridCell.svelte';
import GridTable, { type GridHead } from './GridTable.svelte';
import HistoryList from './HistoryList.svelte';
import IconButton from './IconButton.svelte';
import KindMark, { KIND_ICONS, type Kind } from './KindMark.svelte';
import MaturitySeal, {
  arcPath,
  GEOMETRY,
  layout,
  lobePath,
  radiusOf,
  sealPath,
  type SealFunction,
} from './MaturitySeal.svelte';
import ReasonBadge from './ReasonBadge.svelte';
import ReleaseSeal from './ReleaseSeal.svelte';
import RowLink from './RowLink.svelte';
import SaveState, {
  ANNOUNCED_SAVE_STATES,
  SAVE_STATE_ICONS,
  SAVE_STATES,
  type SaveStateKind,
} from './SaveState.svelte';
import ScoreMeter from './ScoreMeter.svelte';
import Sheet from './Sheet.svelte';
import SheetHead from './SheetHead.svelte';
import StatusLabel from './StatusLabel.svelte';
import Stepper from './Stepper.svelte';
import TrendLine from './TrendLine.svelte';
import { SHOP } from '../test/sammIds';
import { ALEX_EXAMPLE } from '../test/personIds';

describe('CatalogLabel', () => {
  const swatchOf = (testId: string) =>
    screen.getByTestId(testId).querySelector<HTMLElement>('.label__swatch');

  it('draws the name in the language of the user, the icon and the swatch of its colour beside it', () => {
    render(CatalogLabel, {
      name: { en: 'Reporting portal', de: 'Meldeportal' },
      id: 'reporting-portal',
      icon: 'state-lock',
      color: 'blue',
      testId: 'label',
    });
    const label = screen.getByTestId('label');
    expect(label).toHaveTextContent('Reporting portal');
    expect(label.querySelector('.label__name')?.children.length).toBe(3);
    const swatch = swatchOf('label');
    expect(swatch?.style.getPropertyValue('--label-swatch')).toBe('var(--color-series-1)');
    expect(swatch).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByTestId('label-marks')).toBeNull();
  });

  it('reads the German name in German, and the id where no name is given', () => {
    currentLocale.set('de');
    render(CatalogLabel, { name: { en: 'Email', de: 'E-Mail' }, id: 'email', testId: 'de' });
    expect(screen.getByTestId('de')).toHaveTextContent('E-Mail');
    render(CatalogLabel, { name: null, id: 'no-name', testId: 'id' });
    expect(screen.getByTestId('id')).toHaveTextContent(/no.name/i);
  });

  it('draws a colour outside the set in grey and an unknown icon not at all, and says so with marks', () => {
    render(CatalogLabel, {
      name: 'Odd',
      icon: 'no-such-icon',
      color: 'violet',
      marks: true,
      testId: 'odd',
    });
    expect(swatchOf('odd')?.style.getPropertyValue('--label-swatch')).toBe('var(--color-neutral)');
    expect(screen.getByTestId('odd').querySelector('.label__name')?.children.length).toBe(2);
    expect(screen.getByTestId('odd-marks')).toHaveTextContent(
      'Colour not shown and Icon not shown',
    );
  });

  it('says nothing of an unknown colour without marks, and draws no swatch without a colour', () => {
    render(CatalogLabel, { name: 'Odd', color: 'violet', testId: 'quiet' });
    expect(screen.queryByTestId('quiet-marks')).toBeNull();
    render(CatalogLabel, { name: 'Plain', testId: 'plain' });
    expect(swatchOf('plain')).toBeNull();
  });

  it('describes the name by the description in a tooltip, and leaves it out when asked', () => {
    render(CatalogLabel, {
      name: 'Email',
      description: { en: 'An email to the authority' },
      testId: 'about',
    });
    expect(screen.getByTestId('about-about')).toHaveTextContent('An email to the authority');
    render(CatalogLabel, {
      name: 'Email',
      description: { en: 'An email to the authority' },
      tooltip: false,
      testId: 'bare',
    });
    expect(screen.queryByTestId('bare-about')).toBeNull();
  });

  it('marks a retired entry with a dot', () => {
    render(CatalogLabel, { name: 'Ledger', retired: true, testId: 'retired' });
    expect(screen.getByTestId('retired')).toHaveTextContent('Retired');
  });

  it('keeps the swatch as an outlined circle under forced colours', () => {
    expect(
      declarationsOf(
        'components/CatalogLabel.svelte',
        '.label__swatch',
        '@media (forced-colors: active)',
      )?.border,
    ).toBe('1px solid CanvasText');
  });
});

describe('Avatar', () => {
  it('draws the initials as generated content and hides them from assistive technology beside a name', () => {
    const { container } = render(Avatar, { name: 'Alex Example', size: 'sm' });
    const avatar = container.querySelector('.avatar') as HTMLElement;
    expect(avatar).toHaveAttribute('data-initials', 'AE');
    // No text of its own: inside a link beside the name it adds nothing the link's name lacks (WCAG 2.1 SC 2.5.3).
    expect(avatar.textContent).toBe('');
    expect(declarationsOf('components/Avatar.svelte', '.avatar::before')?.content).toBe(
      'attr(data-initials)',
    );
    expect(avatar).toHaveClass('avatar--sm');
    expect(avatar).toHaveAttribute('aria-hidden', 'true');
  });

  it('stands for the name when labelled', () => {
    render(Avatar, { name: 'Noor Haddad', labelled: true });
    expect(screen.getByRole('img', { name: 'Noor Haddad' })).toHaveAttribute(
      'title',
      'Noor Haddad',
    );
  });
});

describe('IconButton', () => {
  it('shows its name in the kit tooltip, never as a native title, and does not describe itself by it', async () => {
    render(IconButton, { icon: 'act.close', label: 'Close', 'data-testid': 'close' });
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).not.toHaveAttribute('title');
    expect(button).not.toHaveAttribute('aria-describedby');
    const tip = screen.getByRole('tooltip', { hidden: true });
    expect(tip).toHaveTextContent('Close');
    expect(tip).toHaveAttribute('aria-hidden', 'true');
    expect(tip).not.toBeVisible();

    await fireEvent.pointerEnter(button.parentElement!);
    expect(tip).toBeVisible();
    await fireEvent.pointerLeave(button.parentElement!);
    expect(tip).not.toBeVisible();
  });

  it('keeps the attributes it is given and its pressed state on the button', () => {
    render(IconButton, {
      icon: 'act.back',
      label: 'Show icons only',
      pressed: true,
      'data-testid': 'toggle',
    });
    const button = screen.getByTestId('toggle');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveClass('icon-btn');
  });
});

describe('Chip', () => {
  it('shows the identifier with its name', () => {
    render(Chip, { value: ALEX_EXAMPLE, label: 'Pseudonym', testId: 'chip' });
    expect(screen.getByTestId('chip')).toHaveTextContent(`Pseudonym: ${ALEX_EXAMPLE}`);
    expect(screen.getByTestId('chip').querySelector('.sr-only')).toHaveTextContent('Pseudonym');
    expect(screen.getByTestId('chip')).not.toHaveAttribute('aria-label');
  });

  /*
   * `overflow-wrap: normal` alone still lets a line end after the hyphen of a pseudonym (`p-…`): what keeps a part whole is
   * that it is not wrapped at all. The rendered lines are measured in web-e2e (isms-risks.spec.js, a risk number in a narrow box).
   */
  it('is never broken in the middle by default; only the breakable variant may be (UA-051)', () => {
    render(Chip, { value: ALEX_EXAMPLE, testId: 'whole' });
    render(Chip, { value: 'blob-0123456789abcdef', breakable: true, testId: 'breakable' });
    expect(screen.getByTestId('whole')).not.toHaveClass('chip--breakable');
    expect(
      [...screen.getByTestId('whole').querySelectorAll('.chip__part')].map((p) => p.textContent),
    ).toEqual([ALEX_EXAMPLE]);
    expect(screen.getByTestId('breakable')).toHaveClass('chip', 'chip--breakable');
    expect(declarationsOf('components/Chip.svelte', '.chip__part')).toEqual({
      'white-space': 'var(--chip-white-space, nowrap)',
    });
    expect(declarationsOf('components/Chip.svelte', '.chip--breakable')).toEqual({
      'overflow-wrap': 'anywhere',
    });
    expect(declarationsOf('components/Chip.svelte', '.chip--breakable .chip__part')).toEqual({
      'white-space': 'normal',
    });
  });

  it('may wrap a tag of several parts after a slash, never inside a part, and copies it whole', () => {
    render(Chip, { value: 'policies/01JZB1C3E5G7J9M1P3R5T7W9Y2/v3', testId: 'tag' });
    const chip = screen.getByTestId('tag');
    expect(chip.textContent).toBe('policies/01JZB1C3E5G7J9M1P3R5T7W9Y2/v3');
    expect(chip.querySelectorAll('wbr')).toHaveLength(2);
    expect(chip.querySelector('wbr')?.previousElementSibling?.textContent).toMatch(/\/$/);
    // Each part is set whole, with the slash that ends it; the line may end only between the parts.
    expect([...chip.querySelectorAll('.chip__part')].map((part) => part.textContent)).toEqual([
      'policies/',
      '01JZB1C3E5G7J9M1P3R5T7W9Y2/',
      'v3',
    ]);
    expect(chip.querySelector('wbr')?.parentElement).toBe(chip);
    render(Chip, { value: ALEX_EXAMPLE, testId: 'single' });
    expect(screen.getByTestId('single').querySelectorAll('wbr')).toHaveLength(0);
  });

  /*
   * A container that keeps an identifier on one line, or lets it break once the container is narrow, sets the two custom
   * properties on itself instead of reaching into the chip's classes; without them the chip wraps as before.
   */
  it('takes the wrapping a container sets through its custom properties, each with the default normal', () => {
    expect(declarationsOf('components/Chip.svelte', '.chip')).toMatchObject({
      'white-space': 'var(--chip-white-space, normal)',
      'overflow-wrap': 'var(--chip-overflow-wrap, normal)',
    });
  });

  /*
   * jsdom resolves no custom property, so the value a part takes is resolved here from the declarations as written: a
   * `var(--name, fallback)` takes what the container set, or the fallback.
   */
  it('lets the parts of an identifier break where a container lets it, and keeps them whole by default', () => {
    const resolve = (value: string, container: Record<string, string>) =>
      value.replace(
        /var\((--[\w-]+),\s*([^)]+)\)/g,
        (_, name: string, fallback: string) => container[name] ?? fallback.trim(),
      );
    const part = declarationsOf('components/Chip.svelte', '.chip__part') ?? {};
    const chip = declarationsOf('components/Chip.svelte', '.chip') ?? {};
    const narrow = { '--chip-white-space': 'normal', '--chip-overflow-wrap': 'anywhere' };
    const wide = { '--chip-white-space': 'nowrap' };

    render(Chip, { value: `policies/${ALEX_EXAMPLE}/v3`, testId: 'tag' });
    expect(screen.getByTestId('tag').querySelectorAll('.chip__part')).toHaveLength(3);
    // Inside a narrow container a part wraps, so `overflow-wrap: anywhere`, which it inherits from the chip, acts on it.
    expect(resolve(part['white-space'], narrow)).toBe('normal');
    expect(resolve(chip['overflow-wrap'], narrow)).toBe('anywhere');
    // Without a setting, or with `nowrap`, a part stays whole, as before.
    expect(resolve(part['white-space'], {})).toBe('nowrap');
    expect(resolve(part['white-space'], wide)).toBe('nowrap');
    expect(resolve(chip['white-space'], {})).toBe('normal');
  });

  it('keeps the breakable variant breaking anywhere whatever a container sets', () => {
    const rules = rulesOf(styleOf('components/Chip.svelte'));
    const at = (selector: string) => rules.findIndex((rule) => rule.selector === selector);
    // The same weight as `.chip`, standing after it: `chip--breakable` wins the `overflow-wrap` a container set.
    expect(at('.chip--breakable')).toBeGreaterThan(at('.chip'));
    expect(declarationsOf('components/Chip.svelte', '.chip--breakable')).toEqual({
      'overflow-wrap': 'anywhere',
    });
  });
});

describe('GridTable stacked (UA-096)', () => {
  const STACKED = '@container (max-width: 40rem)';

  it('hides the heads of the columns from the eye only, where a row stands as a block of labelled lines', () => {
    const head = declarationsOf('components/GridTable.svelte', '.grid__head', STACKED);
    // Visually hidden as `sr-only` hides: no room, no gap, and still in the accessibility tree.
    expect(head).toMatchObject({
      position: 'absolute',
      'inline-size': '1px',
      'block-size': '1px',
      overflow: 'hidden',
      'clip-path': 'inset(50%)',
    });
    expect(head).not.toHaveProperty('display');
    expect(head).not.toHaveProperty('visibility');
    // The chrome of a stacked row (its padding, its rule) is drawn for the rows of the body only, not for the head.
    expect(
      declarationsOf('components/GridTable.svelte', '.grid :global(tr)', STACKED),
    ).toBeUndefined();
    expect(
      declarationsOf('components/GridTable.svelte', '.grid :global(tbody tr)', STACKED),
    ).toMatchObject({ 'border-block-end': '1px solid var(--color-border)' });
  });

  it('keeps the heads of the columns as column heads with their names', () => {
    render(GridTable, {
      caption: 'Persons',
      heads: ['Name', 'Team and role'],
      children: createRawSnippet(() => ({
        render: () =>
          '<tr><th scope="row">Alex</th><td data-label="Team and role">Payments</td></tr>',
      })),
      testId: 'grid',
    });
    const heads = within(screen.getByTestId('grid')).getAllByRole('columnheader');
    expect(heads.map((head) => head.textContent)).toEqual(['Name', 'Team and role']);
    expect(heads[1]).toHaveAccessibleName('Team and role');
  });
});

describe('GridCell', () => {
  const STACKED = '@container (max-width: 40rem)';

  /** A cell drawn into a row of a table, as a `GridTable` holds it. */
  function cell(label: GridHead): HTMLElement {
    const table = document.createElement('table');
    const row = table.createTBody().insertRow();
    document.body.append(table);
    render(GridCell, {
      target: row,
      props: { label, children: textSnippet('2.50'), testId: 'cell' },
    });
    return screen.getByTestId('cell');
  }

  it('names a cell under a head of the interface by data-label, as every other cell', () => {
    for (const label of ['Governance', { text: 'Governance' }]) {
      const drawn = cell(label);
      expect(drawn.tagName).toBe('TD');
      expect(drawn).toHaveAttribute('data-label', 'Governance');
      expect(drawn.querySelector('.grid__label')).toBeNull();
      expect(drawn).not.toHaveAttribute('lang');
      expect(drawn).toHaveTextContent('2.50');
      drawn.closest('table')?.remove();
    }
  });

  it('draws a head in another language as a label element with its lang, and the value without it', () => {
    const drawn = cell({ text: 'Governance', lang: 'en' });
    expect(drawn).not.toHaveAttribute('data-label');
    expect(drawn).not.toHaveAttribute('lang');
    const label = drawn.querySelector('.grid__label');
    expect(label).toHaveAttribute('lang', 'en');
    expect(label).toHaveTextContent('Governance');
    expect(drawn.firstElementChild).toBe(label);
    expect(drawn.textContent).toBe('Governance2.50');
    drawn.closest('table')?.remove();
  });

  it('shows the label element only where a row is stacked, set as the label of data-label is', () => {
    expect(declarationsOf('components/GridTable.svelte', '.grid :global(.grid__label)')).toEqual({
      display: 'none',
    });
    const stacked = declarationsOf(
      'components/GridTable.svelte',
      '.grid :global(.grid__label)',
      STACKED,
    );
    const generated = declarationsOf(
      'components/GridTable.svelte',
      '.grid :global(td[data-label])::before',
      STACKED,
    );
    expect(stacked).toMatchObject({ display: 'inline' });
    expect(stacked?.['font-size']).toBe(generated?.['font-size']);
    expect(stacked?.color).toBe(generated?.color);
  });
});

describe('ColumnHead', () => {
  it('links the title and shows the meta line', () => {
    const { container } = render(ColumnHead, {
      kind: 'scope',
      kindLabel: 'Scope',
      title: 'Payments',
      href: '/samm/scope/payments',
      meta: textSnippet('4 assessments'),
    });
    expect(screen.getByRole('link', { name: 'Payments' })).toHaveAttribute(
      'href',
      '/samm/scope/payments',
    );
    expect(container.querySelector('.column-head__meta')).toHaveTextContent('4 assessments');
  });

  it('leaves out the meta line without one', () => {
    const { container } = render(ColumnHead, {
      kind: 'samm',
      kindLabel: 'SAMM',
      title: 'Scopes',
      href: '/samm',
    });
    expect(container.querySelector('.column-head__meta')).toBeNull();
  });
});

describe('Disclosure', () => {
  it('folds the content behind the summary, open on request', () => {
    const { container } = render(Disclosure, {
      summary: textSnippet('Quality criteria'),
      open: true,
      testId: 'criteria',
      children: textSnippet('Every release is reviewed.'),
    });
    expect(screen.getByTestId('criteria')).toHaveAttribute('open');
    expect(container.querySelector('summary')).toHaveTextContent('Quality criteria');
    expect(screen.getByText('Every release is reviewed.')).toBeInTheDocument();
  });

  it('starts closed', () => {
    render(Disclosure, {
      summary: textSnippet('More'),
      testId: 'more',
      children: textSnippet('Text'),
    });
    expect(screen.getByTestId('more')).not.toHaveAttribute('open');
  });
});

describe('GapStrip', () => {
  const levels = [
    { key: 'samm', kind: 'samm' as Kind, kindLabel: 'SAMM', title: 'Scopes' },
    { key: 'payments', kind: 'scope' as Kind, kindLabel: 'Scope', title: 'Payments' },
  ];

  it('peeks at a hidden level, with names', async () => {
    const onselect = vi.fn();
    render(GapStrip, { side: 'left', levels, names: true, label: 'Hidden levels', onselect });
    expect(screen.getByRole('navigation', { name: 'Hidden levels' })).toBeInTheDocument();
    const item = screen.getByTestId('strip-payments');
    expect(item).not.toHaveAttribute('title');
    expect(item.querySelector('.strip__name')).toHaveTextContent('Payments');
    await fireEvent.click(item);
    expect(onselect).toHaveBeenCalledWith(1);
  });

  it('titles the marks without names', () => {
    render(GapStrip, { side: 'left', levels, label: 'Hidden levels', onselect: () => {} });
    const item = screen.getByTestId('strip-samm');
    expect(item).toHaveAttribute('title', 'SAMM: Scopes');
    expect(item.querySelector('.sr-only')).toHaveTextContent('Scopes');
  });

  it('returns to the object from the right', async () => {
    const onselect = vi.fn();
    render(GapStrip, { side: 'right', levels, label: 'Back to the object', onselect });
    const back = screen.getByTestId('strip-return');
    expect(back).toHaveTextContent('Back to the object');
    expect(back.querySelectorAll('.kind')).toHaveLength(2);
    await fireEvent.click(back);
    expect(onselect).toHaveBeenCalledWith(null);
  });
});

describe('HistoryList', () => {
  it('names who did what and when, and seals a release', () => {
    const { container } = render(HistoryList, {
      label: 'History',
      testId: 'history',
      entries: [
        {
          key: 'b',
          who: 'Noor Haddad',
          what: 'Released v1',
          when: '25 Nov',
          datetime: '2026-11-25T10:00:00Z',
          release: true,
        },
        {
          key: 'a',
          who: 'Alex Example',
          what: 'Saved',
          when: '24 Nov',
          datetime: '2026-11-24T09:00:00Z',
        },
      ],
    });
    expect(screen.getByRole('list', { name: 'History' })).toBe(screen.getByTestId('history'));
    const lines = container.querySelectorAll('.history__line');
    expect(lines[0]).toHaveClass('history__line--release');
    expect(lines[1]).not.toHaveClass('history__line--release');
    expect(lines[1].querySelector('time')).toHaveAttribute('datetime', '2026-11-24T09:00:00Z');
    expect(lines[1]).toHaveTextContent('Alex Example Saved 24 Nov');
  });
});

describe('KindMark', () => {
  it.each(Object.keys(KIND_ICONS) as Kind[])('marks %s with its icon and tint', (kind) => {
    const { container } = render(KindMark, { kind, label: 'Word' });
    expect(container.querySelector(`[data-icon="${KIND_ICONS[kind]}"]`)).not.toBeNull();
    expect(container.querySelector('.kind__icon')?.className).toMatch(/kind__icon--[a-z-]+/);
    expect(screen.getByText('Word')).toBeInTheDocument();
  });

  it('keeps a neutral kind untinted and names an icon-only mark', () => {
    const { container } = render(KindMark, { kind: 'catalog', label: 'Catalogue', iconOnly: true });
    expect(container.querySelector('.kind__icon')).toHaveClass('kind__icon--neutral');
    expect(container.querySelector('.kind__word')).toBeNull();
    expect(screen.getByRole('img', { name: 'Catalogue' })).toBeInTheDocument();
  });
});

describe('ReasonBadge', () => {
  it('is attention by default and danger on request', () => {
    render(ReasonBadge, { label: 'Conflict', testId: 'calm' });
    render(ReasonBadge, { label: '3 days overdue', tone: 'danger', testId: 'late' });
    expect(screen.getByTestId('calm')).toHaveAttribute('data-tone', 'attention');
    expect(screen.getByTestId('late')).toHaveAttribute('data-tone', 'danger');
    expect(screen.getByTestId('late')).toHaveTextContent('3 days overdue');
  });
});

describe('RowLink', () => {
  it('marks the selected row as current', () => {
    render(RowLink, {
      href: '/samm/scope/payments',
      selected: true,
      label: 'Payments',
      testId: 'row',
      children: textSnippet('Payments row'),
    });
    const row = screen.getByRole('link', { name: 'Payments' });
    expect(row).toHaveAttribute('aria-current', 'page');
    expect(row).toHaveClass('row--selected');
  });

  it('leaves other rows plain', () => {
    render(RowLink, { href: `/samm/scope/${SHOP}`, children: textSnippet('Shop') });
    expect(screen.getByRole('link', { name: 'Shop' })).not.toHaveAttribute('aria-current');
  });
});

describe('SaveState', () => {
  it.each(SAVE_STATES.map((state) => [state, SAVE_STATE_ICONS[state]] as const))(
    'shows %s with its icon',
    (state, icon) => {
      const { container } = render(SaveState, { state, label: 'Sentence', testId: 'save' });
      const shown = screen.getByTestId('save');
      expect(shown).toHaveAttribute('data-state', state);
      expect(shown).toHaveTextContent('Sentence');
      expect(container.querySelector(`[data-icon="${icon}"]`)).not.toBeNull();
    },
  );

  it('stays visible but is no live region: only its end states are said, through the announcer', () => {
    render(SaveState, { state: 'changed', label: 'Changed', testId: 'save' });
    expect(screen.getByTestId('save')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByTestId('save')).not.toHaveAttribute('aria-live');
  });

  it('says "Saved for you", "Saved for everyone", a conflict and a failed save, and not the states in between', async () => {
    clearAnnouncements();
    const { rerender } = render(SaveState, { state: 'clean', label: 'Nothing changed' });
    const said = async (state: SaveStateKind, label: string) => {
      await rerender({ state, label });
      await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
      return [...announcements.polite, ...announcements.assertive];
    };
    expect(await said('changed', 'Changed')).toEqual([]);
    expect(await said('drafting', 'Keeping it for you')).toEqual([]);
    expect(await said('draft', 'Saved for you at 09:51')).toEqual(['Saved for you at 09:51']);
    clearAnnouncements();
    expect(await said('saving', 'Saving')).toEqual([]);
    expect(await said('saved', 'Saved for everyone at 09:52')).toEqual([
      'Saved for everyone at 09:52',
    ]);
    clearAnnouncements();
    expect(await said('failed', 'Not saved')).toEqual(['Not saved']);
    expect(announcements.assertive).toEqual(['Not saved']);
    expect(ANNOUNCED_SAVE_STATES).toEqual(['draft', 'saved', 'conflict', 'failed']);
  });

  it('says a conflict assertively, with the sentence it shows', async () => {
    clearAnnouncements();
    const { rerender } = render(SaveState, { state: 'saving', label: 'Saving' });
    await rerender({ state: 'conflict', label: 'Someone else saved in the meantime.' });
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.assertive).toEqual(['Someone else saved in the meantime.']);
    expect(announcements.polite).toEqual([]);
    clearAnnouncements();
  });

  it('does not say the state the sheet opens with', async () => {
    clearAnnouncements();
    render(SaveState, { state: 'saved', label: 'Saved for everyone at 09:52' });
    await new Promise((resolve) => setTimeout(resolve, ANNOUNCE_DELAY_MS * 2));
    expect(announcements.polite).toEqual([]);
  });
});

describe('ScoreMeter', () => {
  it('fills to the score and ticks the target', () => {
    const { container } = render(ScoreMeter, {
      props: { value: 1.5, target: 2, text: '1.5', label: '1.5 of 3, target 2', tone: 'attention' },
    });
    const meter = screen.getByRole('img', { name: '1.5 of 3, target 2' });
    expect(meter).toHaveClass('meter--attention');
    expect(
      (container.querySelector('.meter__fill') as HTMLElement).style.getPropertyValue(
        '--meter-fill',
      ),
    ).toBe('50%');
    expect(
      (container.querySelector('.meter__target') as HTMLElement).style.getPropertyValue(
        '--meter-target',
      ),
    ).toBe(`${(2 / 3) * 100}%`);
    expect(meter).toHaveTextContent('1.5');
  });

  it('clamps the score and draws no target without one', () => {
    const { container } = render(ScoreMeter, { value: 5, text: '5', label: 'Score' });
    expect(container.querySelector('.meter')).toHaveClass('meter--ink');
    expect(
      (container.querySelector('.meter__fill') as HTMLElement).style.getPropertyValue(
        '--meter-fill',
      ),
    ).toBe('100%');
    expect(container.querySelector('.meter__target')).toBeNull();
  });
});

describe('ScoreMeter inside a row link (WCAG 2.1 SC 1.4.13)', () => {
  const props = { value: 1.5, target: 2, text: '1.5', label: '1.5 of 3, target 2' };

  it('shows its basis while the keyboard focus is on the link around it, and not as a description', async () => {
    const link = document.createElement('a');
    link.href = '/practice';
    document.body.append(link);
    try {
      // `target` is also an option of `render`: the props go under `props`.
      render(ScoreMeter, { target: link, props });
      const meter = screen.getByRole('img', { name: props.label });
      const tip = screen.getByRole('tooltip', { hidden: true });
      expect(tip).not.toBeVisible();

      link.focus();
      await tick();
      expect(tip).toBeVisible();
      expect(tip).toHaveTextContent(props.label);
      // The tooltip still repeats the name: hidden from assistive technology, no reference, the meter not focusable.
      expect(tip).toHaveAttribute('aria-hidden', 'true');
      expect(meter).not.toHaveAttribute('aria-describedby');
      expect(meter).not.toHaveAttribute('tabindex');

      await fireEvent.keyDown(link, { key: 'Escape' });
      expect(tip).not.toBeVisible();
      expect(document.activeElement).toBe(link);

      link.blur();
      await tick();
      link.focus();
      await tick();
      expect(tip).toBeVisible();
      link.blur();
      await tick();
      expect(tip).not.toBeVisible();
    } finally {
      link.remove();
    }
  });

  it('never opens on focus where it stands outside every focusable element', async () => {
    render(ScoreMeter, { props });
    const tip = screen.getByRole('tooltip', { hidden: true });
    document.body.focus();
    await tick();
    expect(tip).not.toBeVisible();
  });
});

describe('Sheet', () => {
  it('renders status, record and margin once, in source order, while narrow', () => {
    const { container } = render(Sheet, {
      children: textSnippet('Record'),
      margin: textSnippet('History'),
      status: textSnippet('Saved'),
      marginLabel: 'Register',
      testId: 'sheet',
    });
    const parts = [...container.querySelector('.sheet')!.children].map((child) => child.className);
    expect(parts.map((name) => name.split(' ')[0])).toEqual([
      'sheet__status',
      'sheet__record',
      'sheet__margin',
    ]);
    expect(screen.getByRole('complementary', { name: 'Register' })).toHaveTextContent('History');
    expect(screen.getByTestId('sheet')).toHaveClass('sheet-frame');
  });

  it('asks its frame, not a measured width: no width class and no margin grid without a margin', () => {
    const { container } = render(Sheet, { children: textSnippet('Record') });
    const sheet = container.querySelector('.sheet')!;
    expect(sheet.parentElement).toHaveClass('sheet-frame');
    expect(sheet).not.toHaveClass('sheet--margin');
    expect(sheet.className).not.toMatch(/sheet--(narrow|wide)/);
    expect(container.querySelector('aside')).toBeNull();
  });

  it('lays out a margin beside the record with the same elements', () => {
    const { container } = render(Sheet, {
      children: textSnippet('Record'),
      margin: textSnippet('History'),
      status: textSnippet('Saved'),
      marginLabel: 'Register',
    });
    expect(container.querySelector('.sheet')).toHaveClass('sheet--margin', 'sheet--status');
    expect(container.querySelectorAll('.sheet__status')).toHaveLength(1);
    expect(screen.getByRole('complementary', { name: 'Register' })).toHaveTextContent('History');
  });

  it('takes the margin grid with a status alone, and with a margin alone', () => {
    const first = render(Sheet, { children: textSnippet('Record'), status: textSnippet('Saved') });
    expect(first.container.querySelector('.sheet')).toHaveClass('sheet--margin', 'sheet--status');
    expect(first.container.querySelector('.sheet__margin')).toBeNull();
    const second = render(Sheet, {
      children: textSnippet('Record'),
      margin: textSnippet('History'),
    });
    expect(second.container.querySelector('.sheet')).toHaveClass('sheet--margin');
    expect(second.container.querySelector('.sheet')).not.toHaveClass('sheet--status');
    expect(second.container.querySelector('.sheet__status')).toBeNull();
  });
});

describe('SheetHead', () => {
  it('shows kind, state, title, lede, acts and facts', () => {
    const { container } = render(SheetHead, {
      kind: 'assessment',
      kindLabel: 'Assessment',
      title: 'Payments 2026 Q4',
      lede: 'The fourth quarter.',
      state: textSnippet('Draft'),
      actions: textSnippet('Submit'),
      facts: [
        { term: 'Scope', value: 'Payments' },
        { term: 'Model', value: 'v2.2.0' },
      ],
      size: 'title',
    });
    expect(container.querySelector('header')).toHaveClass('sheet-head--title');
    expect(screen.getByRole('heading', { level: 1, name: 'Payments 2026 Q4' })).toBeInTheDocument();
    expect(screen.getByText('The fourth quarter.')).toBeInTheDocument();
    expect(container.querySelector('.sheet-head__line')).toHaveTextContent('Assessment Draft');
    expect(container.querySelector('.sheet-head__actions')).toHaveTextContent('Submit');
    expect(container.querySelectorAll('.sheet-head__fact')).toHaveLength(2);
  });

  it('leaves out what it is not given', () => {
    const { container } = render(SheetHead, { kind: 'scope', kindLabel: 'Scope', title: 'Shop' });
    expect(container.querySelector('header')).toHaveClass('sheet-head--display');
    expect(container.querySelector('.sheet-head__lede')).toBeNull();
    expect(container.querySelector('.sheet-head__actions')).toBeNull();
    expect(container.querySelector('dl')).toBeNull();
  });
});

describe('Stepper', () => {
  const steps = [
    { id: 'project', title: 'The service' },
    { id: 'zones', title: 'Trust zones' },
    { id: 'threats', title: 'Threats' },
  ];
  const props = {
    label: 'Steps of the recipe',
    steps,
    count: 'Step 2 of 3',
    doneLabel: '(done)',
    testId: 'stepper',
  };

  it('marks the current step and offers the steps already reached as acts', async () => {
    const onselect = vi.fn();
    render(Stepper, { ...props, current: 1, furthest: 2, onselect });
    expect(screen.getByRole('navigation', { name: 'Steps of the recipe' })).toBeInTheDocument();
    expect(screen.getByTestId('stepper-count')).toHaveTextContent('Step 2 of 3');
    expect(screen.getByTestId('stepper-1')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByTestId('stepper-0')).not.toHaveAttribute('aria-current');
    // The first step is behind the person, the third was reached before: both can be gone to, and both say they are done.
    const first = screen.getByRole('button', { name: 'The service (done)' });
    const third = screen.getByRole('button', { name: 'Threats (done)' });
    expect(within(screen.getByTestId('stepper-1')).queryByRole('button')).toBeNull();
    await fireEvent.click(first);
    expect(onselect).toHaveBeenLastCalledWith(0);
    await fireEvent.click(third);
    expect(onselect).toHaveBeenLastCalledWith(2);
  });

  it('shows a step not yet reached as plain text', () => {
    render(Stepper, { ...props, current: 0, furthest: 0, onselect: () => {} });
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getByTestId('stepper-2')).toHaveTextContent('Threats');
    expect(screen.getByTestId('stepper-2').querySelector('[data-icon="state.check"]')).toBeNull();
    expect(screen.getByTestId('stepper-0').querySelector('.stepper__marker')).toHaveTextContent(
      '1',
    );
  });
});

describe('StatusLabel', () => {
  it('is neutral by default and carries its tone', () => {
    render(StatusLabel, { label: 'Draft', testId: 'plain' });
    render(StatusLabel, { label: 'Released', tone: 'sealed', testId: 'sealed' });
    expect(screen.getByTestId('plain')).toHaveAttribute('data-tone', 'neutral');
    expect(screen.getByTestId('sealed')).toHaveClass('status--sealed');
    expect(screen.getByTestId('sealed')).toHaveTextContent('Released');
  });

  it('wraps a sentence beside its dot only when asked to', () => {
    render(StatusLabel, { label: 'Short', testId: 'one-line' });
    render(StatusLabel, { label: 'A long reason', wrap: true, testId: 'wrapping' });
    expect(screen.getByTestId('one-line')).not.toHaveClass('status--wrap');
    expect(screen.getByTestId('wrapping')).toHaveClass('status--wrap');
  });
});

describe('TrendLine', () => {
  const points = [
    { label: '2025 Q4', value: 1, text: '1.00' },
    { label: '2026 Q2', value: 1.5, text: '1.50' },
    { label: '2026 Q4', value: 2, text: '2.00' },
  ];

  it('draws the line and the grid, labels every point, and tabulates them', () => {
    const { container } = render(TrendLine, { points, max: 3, label: 'Overall score' });
    expect(screen.getByRole('img', { name: 'Overall score' })).toBeInTheDocument();
    expect(container.querySelectorAll('.trend__grid')).toHaveLength(4);
    expect(container.querySelector('.trend__line')?.getAttribute('d')).toMatch(
      /^M28 \S+ L\S+ \S+ L504 /,
    );
    expect(
      [...container.querySelectorAll('.trend__value')].map((text) => text.textContent),
    ).toEqual(['1.00', '1.50', '2.00']);
    expect(container.querySelector('table caption')).toHaveTextContent('Overall score');
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
    // The table is clipped by a wrapper: a positioned table ignores `width: 1px` and widens the page on a phone.
    expect(container.querySelector('table')?.parentElement).toHaveClass('sr-only');
  });

  it('keeps the first and the last axis label inside the figure', () => {
    const { container } = render(TrendLine, { points, max: 3, label: 'Overall score' });
    const axis = [...container.querySelectorAll('.trend__axis')];
    expect(axis.map((text) => text.getAttribute('text-anchor'))).toEqual([
      'start',
      'middle',
      'end',
    ]);
    expect(axis[0].getAttribute('x')).toBe('0');
    expect(axis[2].getAttribute('x')).toBe('560');
  });

  it('marks a point under the pointer; its value stands without it', async () => {
    const { container } = render(TrendLine, { points, max: 3, label: 'Overall score' });
    const first = container.querySelectorAll('.trend__point')[0];
    await fireEvent.mouseEnter(first);
    expect(first).toHaveClass('trend__point--active');
    await fireEvent.mouseLeave(first);
    expect(first).not.toHaveClass('trend__point--active');
    expect(first.querySelector('.trend__value')).toHaveTextContent('1.00');
  });

  it('draws a scale without range from 0 to 1', () => {
    const { container } = render(TrendLine, { points, max: 0, label: 'Flat' });
    expect(container.querySelectorAll('.trend__grid')).toHaveLength(2);
    expect(container.querySelector('.trend__line')?.getAttribute('d')).not.toContain('NaN');
  });

  it('places a single point at the left edge', () => {
    const { container } = render(TrendLine, { points: [points[0]], max: 3, label: 'One' });
    expect(container.querySelector('.trend__line')?.getAttribute('d')).toMatch(/^M28 /);
  });
});

describe('MaturitySeal geometry', () => {
  it('maps the 0 to 3 scale between hub and edge, clamped', () => {
    expect(radiusOf(0)).toBe(GEOMETRY.hub);
    expect(radiusOf(3)).toBe(GEOMETRY.max);
    expect(radiusOf(-1)).toBe(GEOMETRY.hub);
    expect(radiusOf(9)).toBe(GEOMETRY.max);
  });

  it('draws a lobe only beyond the hub', () => {
    expect(lobePath(0, 10, GEOMETRY.hub)).toBe('');
    const lobe = lobePath(0, 10, 120);
    expect(lobe.startsWith('M')).toBe(true);
    expect(lobe).toContain(' Q');
    expect(lobe.endsWith('Z')).toBe(true);
  });

  it('draws arcs and the scalloped ring', () => {
    expect(arcPath(100, 0, 90)).toBe('M100.00 0.00 A100 100 0 0 1 0.00 100.00');
    const ring = sealPath(200, 214, 4);
    expect(ring.match(/Q/g)).toHaveLength(4);
    expect(ring.endsWith(' Z')).toBe(true);
  });

  it('lays out two lobes per practice with gaps between functions', () => {
    const cells = layout([{ practices: [1, 2] }, { practices: [3] }]);
    expect(cells.map((cell) => [cell.fn, cell.practice])).toEqual([
      [0, 0],
      [0, 1],
      [1, 0],
    ]);
    const start = -90 + GEOMETRY.functionGap / 2;
    expect(cells[0].streams[0]).toEqual([start, start + GEOMETRY.lobe]);
    const afterPractice = cells[0].streams[1][1] + GEOMETRY.practiceGap;
    expect(cells[1].streams[0][0]).toBeCloseTo(afterPractice);
    expect(cells[2].streams[0][0]).toBeCloseTo(cells[1].streams[1][1] + GEOMETRY.functionGap);
    expect(cells[0].middle).toBeCloseTo((cells[0].streams[0][0] + cells[0].streams[1][1]) / 2);
  });
});

describe('ReleaseSeal', () => {
  it('shows the version in a scalloped ring of gold, named for assistive technology', () => {
    render(ReleaseSeal, {
      version: 'v2',
      caption: 'Released',
      label: 'Seal of the release of Access review cadence: v2',
      testId: 'seal',
    });
    const seal = screen.getByTestId('seal');
    expect(seal).toHaveAttribute('data-sealed', 'v2');
    expect(seal).not.toHaveClass('release-seal--pressing');
    expect(screen.getByRole('img')).toHaveAccessibleName(
      'Seal of the release of Access review cadence: v2',
    );
    expect(seal.querySelector('.release-seal__version')).toHaveTextContent('v2');
    expect(seal.querySelector('.release-seal__caption')).toHaveTextContent('Released');
    expect(seal.querySelector('.release-seal__rim')?.getAttribute('d')).toMatch(/^M/);
  });

  it('is pressed in once when the release was just made', () => {
    render(ReleaseSeal, {
      version: 'v1',
      caption: 'Released',
      label: 'Seal',
      pressing: true,
      testId: 'seal',
    });
    expect(screen.getByTestId('seal')).toHaveClass('release-seal--pressing');
  });
});

describe('MaturitySeal', () => {
  const functions: SealFunction[] = [
    {
      id: 'governance',
      name: 'Governance',
      scoreText: '1.50',
      tip: 'The lobes of Governance are drawn in this colour.',
      practices: [
        {
          id: 'sm',
          shortName: 'SM',
          name: 'Strategy and Metrics',
          streams: [2, 1],
          score: 1.5,
          target: 2,
          href: '/samm/scope/payments/assessment/payments-2026-q4/practice/sm',
          label: 'Strategy and Metrics, 1.5 of 3, target 2',
          tip: 'Strategy and Metrics, business function Governance.\nTarget 2.',
        },
        {
          id: 'pc',
          shortName: 'PC',
          name: 'Policy and Compliance',
          streams: [0, 0],
          score: 0,
          target: null,
          href: null,
          label: 'Policy and Compliance, 0 of 3',
          tip: 'Policy and Compliance, business function Governance.\nNo target set.',
        },
      ],
    },
  ];

  function renderSeal(sealed: string | null = null, lang?: string) {
    return render(MaturitySeal, {
      lang,
      functions,
      overallText: '0.75',
      overallLabel: 'Overall',
      scaleLabel: 'of 3',
      hubTip: 'Overall score 0.75 of 3.',
      label: 'Maturity',
      legendLabel: 'Business functions',
      sealed,
      pressing: sealed !== null,
      format: (value: number) => value.toFixed(2),
      testId: 'seal',
    });
  }

  it('links the practices, names the rest and states the overall score', () => {
    const { container } = renderSeal();
    expect(screen.getByRole('group', { name: 'Maturity' })).toBeInTheDocument();
    const linked = container.querySelector('a[data-practice="sm"]');
    expect(linked).toHaveAttribute('aria-label', 'SM, Strategy and Metrics, 1.5 of 3, target 2');
    expect(linked).toHaveAccessibleDescription(functions[0].practices[0].tip);
    const plain = screen.getByRole('img', { name: 'PC, Policy and Compliance, 0 of 3' });
    expect(plain).toHaveAccessibleDescription(functions[0].practices[1].tip);
    expect(container.querySelectorAll('.seal__target')).toHaveLength(1);
    expect(container.querySelector('.seal__hub')).toHaveTextContent('0.75of 3Overall');
    expect(screen.getByTestId('seal-tip-hub')).toHaveTextContent('Overall score 0.75 of 3.');
    const legend = screen.getByRole('list', { name: 'Business functions' });
    expect(legend).toHaveTextContent('Governance 1.50');
    expect(within(legend).getByTestId('seal-legend-tip-governance')).toHaveTextContent(
      'The lobes of Governance are drawn in this colour.',
    );
    expect(screen.getByTestId('seal')).not.toHaveAttribute('data-sealed');
    expect(container.querySelector('.seal__impression')).toBeNull();
  });

  it('states the practice under the pointer or the focus in the hub', async () => {
    const { container } = renderSeal();
    const hub = container.querySelector('.seal__hub') as Element;
    const linked = container.querySelector('a[data-practice="sm"]') as Element;
    await fireEvent.focus(linked);
    expect(hub).toHaveTextContent('SM1.50');
    expect(linked).toHaveClass('seal__practice--active');
    await fireEvent.blur(linked);
    expect(hub).toHaveTextContent('0.75');
    await fireEvent.mouseEnter(linked);
    expect(hub).toHaveTextContent('SM');
    await fireEvent.mouseLeave(linked);
    const plain = container.querySelector('g[data-practice="pc"]') as Element;
    await fireEvent.mouseEnter(plain);
    expect(hub).toHaveTextContent('PC0.00');
    await fireEvent.mouseLeave(plain);
    expect(hub).toHaveTextContent('Overall');
  });

  it('states the overall score in the hub while the pointer is on it, whatever practice holds the focus', async () => {
    vi.useFakeTimers();
    try {
      const { container } = renderSeal();
      const hub = container.querySelector('.seal__hub') as Element;
      const linked = container.querySelector('a[data-practice="sm"]') as Element;
      await fireEvent.focus(linked);
      expect(hub).toHaveTextContent('SM1.50');
      // The hub's tooltip says the overall score: the hub says it too, not the focused practice's score.
      await fireEvent.mouseEnter(hub);
      expect(screen.getByTestId('seal-tip-hub')).toBeVisible();
      expect(hub).toHaveTextContent('0.75of 3Overall');
      expect(hub).not.toHaveTextContent('SM');
      expect(linked).toHaveClass('seal__practice--active');
      // Once the pointer has left and the grace is over, only the focus is active: its practice is stated again.
      await fireEvent.mouseLeave(hub);
      await vi.advanceTimersByTimeAsync(1000);
      expect(hub).toHaveTextContent('SM1.50');
    } finally {
      vi.useRealTimers();
    }
  });

  it('rings a released assessment with the seal and its version', () => {
    const { container } = renderSeal('v1');
    const seal = screen.getByTestId('seal');
    expect(seal).toHaveAttribute('data-sealed', 'v1');
    expect(seal).toHaveClass('seal--sealed', 'seal--pressing');
    expect(container.querySelector('.seal__version-text')).toHaveTextContent('v1');
  });

  it('sets the language of the model on its names only: the lobe labels, the hub name and the legend', async () => {
    const { container } = renderSeal(null, 'de');
    await fireEvent.focus(container.querySelector('a[data-practice="sm"]') as Element);
    const marked = [...container.querySelectorAll('[lang]')];
    expect(marked.map((element) => element.getAttribute('class')?.split(' ')[0])).toEqual(
      expect.arrayContaining(['seal__label', 'seal__hub-name', 'seal__legend-name']),
    );
    for (const element of marked) {
      expect(element).toHaveAttribute('lang', 'de');
      const names = [...element.classList];
      expect(names.some((name) => /^seal__(label|hub-name|legend-name)$/.test(name))).toBe(true);
    }
    // The accessible names and the tooltips are sentences of the interface: none of them carries the model's language.
    expect(container.querySelector('a[data-practice="sm"]')).not.toHaveAttribute('lang');
    expect(screen.getByTestId('seal-tip-hub').closest('[lang]:not(html)')).toBeNull();
  });

  it('sets no language without one', async () => {
    const { container } = renderSeal();
    await fireEvent.focus(container.querySelector('a[data-practice="sm"]') as Element);
    expect(container.querySelector('.seal__hub-name')).not.toBeNull();
    expect(container.querySelector('[lang]')).toBeNull();
  });
});

describe('EmptyState', () => {
  it('is a section with its title as a heading, the sentence and the act', () => {
    render(EmptyState, {
      title: 'Nothing is due',
      body: 'Every document is up to date.',
      actions: textSnippet('Act'),
    });
    const block = screen.getByTestId('empty-state');
    expect(block.tagName).toBe('SECTION');
    expect(within(block).getByRole('heading', { level: 2 })).toHaveTextContent('Nothing is due');
    expect(block).toHaveTextContent('Every document is up to date.');
    expect(block.querySelector('.empty__actions')).toHaveTextContent('Act');
  });

  it('goes without a title where the heading of the page names the answer: no heading, no section', () => {
    render(EmptyState, { icon: 'state.alert', body: 'Nothing here.', testId: 'quiet' });
    const block = screen.getByTestId('quiet');
    expect(block.tagName).toBe('DIV');
    expect(block).toHaveClass('empty');
    expect(screen.queryByRole('heading')).toBeNull();
    expect(block).toHaveTextContent('Nothing here.');
    expect(block.querySelector('.empty__actions')).toBeNull();
  });
});
