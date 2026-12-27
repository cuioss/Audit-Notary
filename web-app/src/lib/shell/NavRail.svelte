<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import IconButton from '../components/IconButton.svelte';
  import Tooltip from '../components/Tooltip.svelte';
  import {
    binding,
    characterKeys,
    SEQUENCE_JOIN_KEY,
    shortcutScope,
    strokeText,
  } from '../components/shortcuts';
  import Wordmark from '../brand/Wordmark.svelte';
  import { t } from '../i18n';
  import { railNav, type NavItem } from '../stores/rail';

  /**
   * The navigation rail: the mark with the name, the entries of the configuration in their groups, Settings at the foot
   * (`stores/rail.ts`). An entry is drawn with the name and the icon of its display descriptor; its tooltip, under the
   * pointer and the focus and beside the rail, so that it covers no other entry, shows the description, above it the name while the rail is collapsed to icons, and below it the
   * keys. Hidden on the phone, where the bottom bar takes over.
   *
   * The rail holds the registry's go-to-lens sequence (`shortcuts.ts`): G, then the digit of an entry's place in the rail,
   * 1 to 9, so the keys follow the configured order and are the same in English and German; an entry past the ninth has
   * none. The keys are named while the general switch has the single-key shortcuts on. The sequence holds while the rail is
   * hidden on the phone as well.
   */
  interface Props {
    /** The id of the entry the current address belongs to, or `null`. */
    activeEntry: string | null;
    /** Whether the rail shows icons only. */
    collapsed: boolean;
    /** Turns the rail between full and icon width. */
    onToggle: () => void;
    /** Opens an address inside the app, for the go-to-lens sequence. */
    onnavigate?: (href: string) => void;
  }

  let { activeEntry, collapsed, onToggle, onnavigate }: Props = $props();

  const goToLens = binding('go-to-lens');

  /** @returns the digit of the entry's go-to-lens sequence, its place in the rail, or `null` past the ninth */
  function digitOf(item: NavItem): number | null {
    const place = $railNav.items.findIndex((other) => other.id === item.id) + 1;
    const [first, last] = goToLens.keys[1].digits ?? [1, 9];
    return place >= first && place <= last ? place : null;
  }

  /** @returns the entry's sequence as the keyboard names it ("G then 2"), or `null` while it has none */
  function keysOf(item: NavItem): string | null {
    const digit = digitOf(item);
    if (digit === null || !$characterKeys) return null;
    return `${strokeText(goToLens.keys[0], $t)} ${$t(SEQUENCE_JOIN_KEY)} ${digit}`;
  }

  /** @returns the lines of the entry's tooltip: the name the collapsed rail does not draw, the description and the keys */
  function tipOf(item: NavItem): string[] {
    const lines = [collapsed ? item.name : null, item.description, keysOf(item)];
    return lines.filter((line) => line !== null);
  }

  $effect(() =>
    shortcutScope('global', {
      'go-to-lens': (_event, digit) => {
        const item = $railNav.items[(digit ?? 0) - 1];
        if (item) onnavigate?.(item.href);
      },
    }),
  );
</script>

{#snippet link(item: NavItem, describedby: string | undefined)}
  <a
    class={['rail__item', item.id === activeEntry && 'rail__item--active']}
    href={item.href}
    aria-current={item.id === activeEntry ? 'page' : undefined}
    aria-describedby={describedby}
    data-testid={item.testId}
  >
    <Icon name={item.icon} size={20} />
    <!-- Collapsed, the label is still the link's name for assistive technology; only the drawing drops it. -->
    <span class={['rail__label', collapsed && 'sr-only']}>{item.name}</span>
  </a>
{/snippet}

{#snippet entry(item: NavItem)}
  {@const lines = tipOf(item)}
  {@const repeatsName = collapsed && lines.length === 1}
  <li>
    <!-- An entry with nothing to explain keeps the tooltip, which then never shows: the link stays the same element, with
         the focus, when a later answer of the rail brings a description. A collapsed entry without description and keys:
         its tooltip repeats the link's name, so it is no description. -->
    <Tooltip
      text={lines.join('\n')}
      {repeatsName}
      fill={!collapsed}
      side="beside"
      testId="rail-tip-{item.testId}"
    >
      {#snippet children(id)}
        {@render link(item, repeatsName || lines.length === 0 ? undefined : id)}
      {/snippet}
    </Tooltip>
  </li>
{/snippet}

<nav class={['rail', collapsed && 'rail--collapsed']} aria-label={$t('shell.rail.label')}>
  <div class="rail__head">
    <a class="rail__brand" href="/" aria-label={collapsed ? $t('shell.home') : undefined}>
      <Wordmark compact={collapsed} />
    </a>
  </div>
  <div class="rail__groups">
    {#each $railNav.groups as group (group.id)}
      <section class="rail__group">
        {#if !collapsed && group.name}
          <h2 class="rail__group-title">{group.name}</h2>
        {/if}
        <ul class="rail__list">
          {#each group.items as item (item.id)}
            {@render entry(item)}
          {/each}
        </ul>
      </section>
    {/each}
  </div>
  <div class="rail__foot">
    {#if $railNav.foot}
      <ul class="rail__list">
        {@render entry($railNav.foot)}
      </ul>
    {/if}
    <!-- One fixed name and its pressed state: a name that changed with the state would say the state twice. -->
    <IconButton
      icon="act.back"
      label={$t('shell.rail.icons-only')}
      pressed={collapsed}
      onclick={onToggle}
      data-testid="rail-toggle"
    />
  </div>
</nav>

<style>
  /*
   * The rail is the register's spine: the navy of the notary's suit in both themes, the mark in its own colours on
   * it, the lenses in the rail's own text colours (tokens.css, `--color-rail-*`).
   */
  .rail {
    position: sticky;
    inset-block-start: 0;
    /* A sticky element is a stacking context: the tooltips of the entries lie over the page and the top bar only with it. */
    z-index: var(--layer-menu);
    display: flex;
    flex-direction: column;
    flex: 0 0 auto;
    inline-size: 232px;
    /* The dynamic viewport height, so the foot of the rail is never under the browser's own bars. */
    block-size: 100dvh;
    padding: var(--space-4) var(--space-3);
    gap: var(--space-6);
    background-color: var(--color-bg-rail);
    border-inline-end: 1px solid var(--color-rail-border);
    color: var(--color-rail-text);
    /* The rail is dark in both themes: its scroll bar and the browser's own controls on it are drawn dark too. */
    color-scheme: dark;
  }

  .rail--collapsed {
    inline-size: 64px;
    padding-inline: var(--space-2);
    align-items: center;
  }

  .rail__head {
    padding: var(--space-1) var(--space-2) 0;
  }

  .rail__brand {
    display: inline-flex;
    color: var(--color-rail-text-strong);
    text-decoration: none;
    border-radius: var(--radius-sm);
  }

  .rail__brand:hover {
    color: var(--color-rail-text-strong);
  }

  .rail__brand :global(.wordmark__name) {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    letter-spacing: 0;
  }

  .rail__groups {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    gap: var(--space-5);
    overflow-y: auto;
  }

  .rail__group-title {
    padding-inline: var(--space-3);
    margin-block-end: var(--space-1);
    font-size: var(--text-xs);
    font-weight: var(--weight-medium);
    color: var(--color-rail-text-muted);
  }

  .rail__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    list-style: none;
  }

  .rail__item {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-block-size: 38px;
    padding: var(--space-1) var(--space-3);
    border-radius: var(--radius-sm);
    color: var(--color-rail-text);
    text-decoration: none;
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  /* A name of the configuration wraps inside the rail, and a word longer than the rail breaks. */
  .rail__label:not(:global(.sr-only)) {
    min-inline-size: 0;
    overflow-wrap: anywhere;
    hyphens: auto;
  }

  .rail__item:hover {
    background-color: var(--color-rail-hover);
    color: var(--color-rail-text-strong);
  }

  .rail__item--active,
  .rail__item--active:hover {
    background-color: var(--color-rail-active);
    color: var(--color-rail-text-strong);
    font-weight: var(--weight-semibold);
  }

  .rail__item--active::before {
    content: '';
    position: absolute;
    inset-block: var(--space-2);
    inset-inline-start: 0;
    inline-size: 3px;
    border-radius: 0 2px 2px 0;
    background-color: var(--color-rail-focus);
  }

  .rail :global(a:focus-visible),
  .rail :global(button:focus-visible) {
    box-shadow: var(--focus-ring-rail);
  }

  .rail--collapsed .rail__item {
    justify-content: center;
    padding-inline: 0;
    inline-size: 44px;
  }

  .rail__foot {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--color-rail-border);
  }

  .rail__foot :global(.icon-btn) {
    color: var(--color-rail-text);
  }

  .rail__foot :global(.icon-btn:hover) {
    background-color: var(--color-rail-hover);
    color: var(--color-rail-text-strong);
  }

  .rail--collapsed .rail__foot :global(.icon-btn) {
    transform: scaleX(-1);
  }

  @media (forced-colors: active) {
    .rail__item--active {
      outline: 2px solid Highlight;
    }
  }

  @media (max-width: 767px) {
    .rail {
      display: none;
    }
  }
</style>
