<script lang="ts" module>
  import type { Kind } from '../components/KindMark.svelte';

  /** One level of the chain a page shows: SAMM › scope › assessment › practice. */
  export interface Level {
    /** The level's identity, the key of its column. */
    key: string;
    /** The level's kind, for its mark in the strip and its column head. */
    kind: Kind;
    /** The word of the kind. */
    kindLabel: string;
    /** The level's title. */
    title: string;
    /**
     * Whether the title is a placeholder because the level is still read (*Loading…*). The crumb and the strip show it;
     * the page announces such an object only once its title is there.
     */
    pending?: boolean;
    /** The level's own address: opening it closes the levels to its right. */
    href: string;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { tick } from 'svelte';
  import { provideObjectHref } from '../components/ColumnHead.svelte';
  import { takeOpeningByPage } from '../focus';
  import GapStrip from '../components/GapStrip.svelte';
  import Icon from '../components/Icon.svelte';
  import Link from '../components/Link.svelte';
  import { announceOwned } from '../shell/announcer.svelte';
  import { MEASURE_FALLBACK, pageInset, windowFor } from './columnWindow';

  /**
   * The column template of the lenses with a chain of levels (doc/concepts/web-app.adoc, Structure of the App): one
   * column per level, the selected object on the right, as many as the template's own width admits
   * (`columnWindow.ts`, taken over from pm-web-app).
   *
   * The visual language is the register's (doc/concepts/visual-design.adoc, Columns as a File Drawer): the list
   * columns lie on the desk, the object column holds the sheet, raised above them. Levels the window hides to the left
   * stand in a strip — with their names, or their marks where room is short; selecting one peeks at it without
   * changing the address, and a return strip on the right goes back. With one column there is no strip: an "Up" link
   * opens the parent level.
   *
   * When the object changes, focus moves to its heading, so a keyboard or screen reader user lands where the content is
   * and hears its name there. The change is announced (through the shell's announcer) only when the object has no
   * heading to take the focus: a heading that takes it is read out, and a second announcement would say it twice. An object
   * that the page opens by itself (`openingByPage`: a lens that opens its first object on a visit) takes neither: nobody
   * acted, and the Tab key still starts at the top of the page.
   *
   * An object that is still read has no heading and no name yet (`Level.pending`). Its announcement waits for the name
   * and is made once, when the lens hands the level over with its title: only an end state is announced, never
   * *Loading…*. The focus stays where the person left it meanwhile. An object the person leaves before it is read is
   * not announced.
   */
  interface Props {
    /** The chain, left to right; the last level is the object. */
    levels: Level[];
    /** Renders one level's column; `object` is true for the object column. */
    column: Snippet<[Level, { object: boolean; width: number }]>;
    /** The object column's minimum width (`columnWindow.ts`, `objectMin`). */
    objectMin?: number;
    /** The accessible name of the strip of hidden levels. */
    stripLabel: string;
    /** The label of the return strip. */
    returnLabel: string;
    /** The label of the "Up" link with one column; `{title}` is the parent. */
    upLabel: (parent: Level) => string;
    /** The announcement of a new object that has no heading to take the focus; `{title}` is its title. */
    announce: (object: Level) => string;
    /** A test id. */
    testId?: string;
  }

  let { levels, column, objectMin, stripLabel, returnLabel, upLabel, announce, testId }: Props =
    $props();

  let width = $state(0);
  let peek: number | null = $state(null);
  let root: HTMLDivElement | undefined = $state();

  let measured = $derived(width > 0 ? width : MEASURE_FALLBACK);
  let win = $derived(windowFor({ container: measured, depth: levels.length, peek, objectMin }));
  let visible = $derived(levels.slice(win.start, win.start + win.columns));
  let hiddenLeft = $derived(levels.slice(0, win.hiddenLeft));
  let hiddenRight = $derived(levels.slice(win.start + win.columns));
  let objectKey = $derived(levels.at(-1)?.key ?? '');
  let parent = $derived(win.columns === 1 && levels.length > 1 ? levels[levels.length - 2] : null);

  // A chain that ends at a list has no sheet with an `h1`: the list's head is the page's `h1` then (`ColumnHead`).
  provideObjectHref(() => levels.at(-1)?.href ?? '');

  // A new object ends a peek and takes the focus.
  let lastObject = '';
  // Whether an object was ever shown: an empty chain in between does not make the next object the first again.
  let shownBefore = false;
  // The key of the object whose announcement waits for its title; empty when none waits.
  let owed = '';
  // Takes back the announcement of the object while it still waits for the pause of the announcer; no state.
  let takeBack: (() => void) | undefined;

  /** Says the object, and keeps the way to take the sentence back when the person leaves it before it is said. */
  function announceObject(text: string) {
    takeBack?.();
    takeBack = announceOwned(text);
  }

  // The page that goes takes the announcement of its object with it.
  $effect(() => () => takeBack?.());
  $effect(() => {
    const key = objectKey;
    if (key === lastObject) return;
    lastObject = key;
    // The announcement owed to the object that was left is dropped with it, and one that still waits to be said too.
    owed = '';
    takeBack?.();
    takeBack = undefined;
    if (key === '') return;
    const first = !shownBefore;
    shownBefore = true;
    peek = null;
    const object = levels.at(-1);
    // Taking a mark forgets the others, so it is taken on every object, the first one included.
    const openedByPage = object !== undefined && takeOpeningByPage(object.href);
    if (first || !object || openedByPage) return;
    void tick().then(() => {
      // The object as it stands now: its title may have arrived, or the person may have moved on, since the effect ran.
      const shown = levels.at(-1);
      if (shown?.key !== key) return;
      const heading = root?.querySelector<HTMLElement>('[data-object-column] h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: false });
      } else if (shown.pending) {
        owed = key;
      } else {
        announceObject(announce(shown));
      }
    });
  });

  // The title of the object that waits for it has arrived: the object is announced, once.
  $effect(() => {
    const object = levels.at(-1);
    if (!object || object.pending || object.key !== owed) return;
    owed = '';
    announceObject(announce(object));
  });

  /**
   * Where the focus goes when an act above the columns goes away (`FailedReads`): the heading of the object now shown, or
   * what stands nearest to it while it has none, because a sheet that is still read is a line of text. That is the head of
   * the column beside it (the last heading the columns show), where the page has room for the object only the link one level
   * up, else the column of the object itself.
   *
   * @returns that element, ready to take the focus from a script; `undefined` while the template is not drawn
   */
  export function objectPlace(): HTMLElement | undefined {
    const heading =
      root?.querySelector<HTMLElement>('[data-object-column] h1') ??
      [...(root?.querySelectorAll<HTMLElement>(':is(h1, h2)') ?? [])].at(-1);
    if (!heading) {
      const up = root?.querySelector<HTMLElement>('[data-testid="triage-up"]');
      if (up) return up;
    }
    const place = heading ?? root?.querySelector<HTMLElement>('[data-object-column]') ?? undefined;
    if (place) place.tabIndex = -1;
    return place;
  }

  /**
   * Peeks at a hidden level, or returns from a peek. The strip button that was pressed goes away, so focus moves on:
   * to the heading of the first column now shown, or back to the object's heading.
   */
  async function peekAt(index: number | null) {
    peek = index;
    await tick();
    const target =
      index === null
        ? root?.querySelector<HTMLElement>('[data-object-column] h1')
        : root?.querySelector<HTMLElement>('.triage__column h1, .triage__column h2');
    if (target) {
      target.tabIndex = -1;
      target.focus();
    }
  }
</script>

<div
  class="triage"
  bind:this={root}
  bind:clientWidth={width}
  style:--triage-inset={`${pageInset(measured)}px`}
  data-testid={testId}
  data-columns={win.columns}
  data-strip={win.strip}
>
  {#if parent}
    <span class="triage__up">
      <Link href={parent.href} quiet touchTarget="always" data-testid="triage-up">
        <Icon name="act.back" size={16} />
        {upLabel(parent)}
      </Link>
    </span>
  {/if}
  <div class="triage__window">
    {#if hiddenLeft.length > 0 && win.strip !== 'none'}
      <div class="triage__strip" style:--strip-width={`${win.stripWidth}px`}>
        <GapStrip
          side="left"
          levels={hiddenLeft}
          names={win.strip === 'names'}
          label={stripLabel}
          onselect={(index) => peekAt(index)}
        />
      </div>
    {/if}

    {#each visible as level, index (level.key)}
      {@const object = win.start + index === levels.length - 1}
      {@const columnWidth = win.columnWidths[index] ?? 0}
      <section
        class={['triage__column', object ? 'triage__column--object' : 'triage__column--list']}
        style:--column-width={win.columns > 1 ? `${columnWidth}px` : undefined}
        aria-label={object ? undefined : `${level.kindLabel}: ${level.title}`}
        data-object-column={object ? '' : undefined}
        data-level={level.key}
      >
        {@render column(level, { object, width: columnWidth })}
      </section>
    {/each}

    {#if win.returnStrip}
      <div class="triage__return">
        <GapStrip
          side="right"
          levels={hiddenRight}
          label={returnLabel}
          onselect={() => peekAt(null)}
        />
      </div>
    {/if}
  </div>
</div>

<style>
  .triage {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    min-inline-size: 0;
    padding: var(--space-5) var(--triage-inset) var(--space-10);
  }

  .triage__window {
    display: flex;
    align-items: flex-start;
    min-inline-size: 0;
  }

  .triage__column {
    flex: 0 0 calc(var(--column-width, 100%) + var(--ring-room, 0px));
    min-inline-size: 0;
    max-inline-size: calc(var(--column-width, 100%) + var(--ring-room, 0px));
  }

  /*
   * A list column lies on the desk; it stays in view while the sheet beside it scrolls. It scrolls by itself, so it clips
   * what stands past its edges on both axes: with `overflow-y: auto`, a visible `overflow-x` computes to `auto` (CSS
   * Overflow Module Level 3, the computed value of `overflow-x` and `overflow-y`,
   * https://www.w3.org/TR/css-overflow-3/#overflow-properties). The focus ring of a row reaches 4 px past its control
   * (the spread of the shadow of `--focus-ring`; under forced colours the outline of 2 px at its offset of 2 px,
   * `base.css`), so the column keeps twice that room on both sides: the ring stands clear of the edge, not on it.
   * At the start the room (`--ring-room`) is taken back by a margin and added to the width, so the rows keep the line of
   * the page and the columns beside keep their place; the margin reaches into the inset of the page, or into the padding
   * at the end of the strip of hidden levels, never over a control. The last row of a list ends where the column ends, so
   * the column keeps the same room under it.
   */
  .triage__column--list {
    --ring-room: var(--space-2);

    position: sticky;
    inset-block-start: calc(var(--top-bar-height) + var(--space-5));
    max-block-size: calc(100dvh - var(--top-bar-height) - var(--space-10));
    overflow-y: auto;
    margin-inline-start: calc(-1 * var(--ring-room));
    padding-block-end: var(--space-2);
    padding-inline: var(--ring-room) var(--space-3);
    scrollbar-gutter: stable;
  }

  /* A second list column has the room of its own padding, after the hairline that parts it from the first. */
  .triage__column--list + .triage__column--list {
    --ring-room: 0px;

    padding-inline-start: var(--space-3);
    border-inline-start: 1px solid var(--color-border);
  }

  /* The object column holds the sheet, raised above the list beside it. */
  .triage__column--object {
    position: relative;
    z-index: var(--layer-sticky);
  }

  .triage__column--list + .triage__column--object {
    padding-inline-start: var(--space-2);
  }

  .triage__strip {
    position: sticky;
    inset-block-start: calc(var(--top-bar-height) + var(--space-5));
    flex: 0 0 var(--strip-width);
    /* A long name of a hidden level is clipped in the strip; it never widens the strip past the window's measure. */
    min-inline-size: 0;
    padding-inline-end: var(--space-3);
  }

  .triage__return {
    position: sticky;
    inset-block-start: calc(var(--top-bar-height) + var(--space-5));
    flex: 0 0 44px;
    padding-inline-start: var(--space-2);
  }

  .triage__up {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    min-block-size: 44px;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }
</style>
