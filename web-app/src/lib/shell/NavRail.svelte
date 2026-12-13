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
  import type { Lens } from '../routes';
  import { allItems, RAIL_FOOT, railGroups, type NavItem } from './nav';

  /**
   * The navigation rail: the mark with the name, the lenses in two groups, Settings at the foot.
   * Collapsible to icons, where the kit `Tooltip` shows each entry's name under the pointer and the focus; hidden on the
   * phone, where the bottom bar takes over.
   *
   * The rail holds the registry's go-to-lens sequence (`shortcuts.ts`): G, then the digit of an entry's place in the rail,
   * 1 to 9, counted over the rail's configured items (`allItems`), so the keys follow the rail and are the same in English
   * and German; an entry past the ninth has none. Each entry with a sequence names it in a tooltip, while the general
   * switch has the single-key shortcuts on. The sequence holds while the rail is hidden on the phone as well.
   */
  interface Props {
    /** The lens of the current view, or `null`. */
    activeLens: Lens | null;
    /** Whether the rail shows icons only. */
    collapsed: boolean;
    /** Turns the rail between full and icon width. */
    onToggle: () => void;
    /** Whether the generic documents lens exists, which adds its entry between ISMS and Catalogs. */
    documents?: boolean;
    /** Opens an address inside the app, for the go-to-lens sequence. */
    onnavigate?: (href: string) => void;
  }

  let { activeLens, collapsed, onToggle, documents = false, onnavigate }: Props = $props();

  /** The rail's entries in their order, which the digit of the go-to-lens sequence counts. */
  let items = $derived(allItems(documents));
  const goToLens = binding('go-to-lens');

  /** @returns the digit of the entry's go-to-lens sequence, its place in the rail, or `null` past the ninth */
  function digitOf(item: NavItem): number | null {
    const place = items.findIndex((other) => other.lens === item.lens) + 1;
    const [first, last] = goToLens.keys[1].digits ?? [1, 9];
    return place >= first && place <= last ? place : null;
  }

  /** @returns the entry's sequence as the keyboard names it ("G then 2"), or `null` while it has none */
  function keysOf(item: NavItem): string | null {
    const digit = digitOf(item);
    if (digit === null || !$characterKeys) return null;
    return `${strokeText(goToLens.keys[0], $t)} ${$t(SEQUENCE_JOIN_KEY)} ${digit}`;
  }

  $effect(() =>
    shortcutScope('global', {
      'go-to-lens': (_event, digit) => {
        const item = items[(digit ?? 0) - 1];
        if (item) onnavigate?.(item.href);
      },
    }),
  );
</script>

{#snippet link(item: NavItem, describedby: string | undefined)}
  <a
    class={['rail__item', item.lens === activeLens && 'rail__item--active']}
    href={item.href}
    aria-current={item.lens === activeLens ? 'page' : undefined}
    aria-describedby={describedby}
    data-testid={item.testId}
  >
    <Icon name={item.icon} size={20} />
    <!-- Collapsed, the label is still the link's name for assistive technology; only the drawing drops it. -->
    <span class={['rail__label', collapsed && 'sr-only']}>{$t(item.labelKey)}</span>
  </a>
{/snippet}

{#snippet entry(item: NavItem)}
  {@const keys = keysOf(item)}
  <li>
    {#if collapsed && keys}
      <!-- The name the drawing dropped and the keys of the entry; with the keys it is more than the name, a description. -->
      <Tooltip text={`${$t(item.labelKey)}\n${keys}`} testId="rail-tip-{item.testId}">
        {#snippet children(id)}
          {@render link(item, id)}
        {/snippet}
      </Tooltip>
    {:else if collapsed}
      <!-- The tooltip shows the eye the name the drawing dropped; it repeats the link's name, so it is no description. -->
      <Tooltip text={$t(item.labelKey)} repeatsName testId="rail-tip-{item.testId}">
        {#snippet children()}
          {@render link(item, undefined)}
        {/snippet}
      </Tooltip>
    {:else if keys}
      <!-- The keys of the entry describe the link its words name. -->
      <Tooltip text={keys} fill testId="rail-keys-{item.testId}">
        {#snippet children(id)}
          {@render link(item, id)}
        {/snippet}
      </Tooltip>
    {:else}
      {@render link(item, undefined)}
    {/if}
  </li>
{/snippet}

<nav class={['rail', collapsed && 'rail--collapsed']} aria-label={$t('shell.rail.label')}>
  <div class="rail__head">
    <a class="rail__brand" href="/" aria-label={collapsed ? $t('shell.home') : undefined}>
      <Wordmark compact={collapsed} />
    </a>
  </div>
  <div class="rail__groups">
    {#each railGroups(documents) as group (group.titleKey)}
      <section class="rail__group">
        {#if !collapsed}
          <h2 class="rail__group-title">{$t(group.titleKey)}</h2>
        {/if}
        <ul class="rail__list">
          {#each group.items as item (item.lens)}
            {@render entry(item)}
          {/each}
        </ul>
      </section>
    {/each}
  </div>
  <div class="rail__foot">
    <ul class="rail__list">
      {@render entry(RAIL_FOOT)}
    </ul>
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
