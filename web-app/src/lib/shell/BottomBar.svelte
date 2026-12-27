<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  import Icon from '../components/Icon.svelte';
  import { t } from '../i18n';
  import { railNav } from '../stores/rail';
  import { publishBarHeight } from './barHeight';
  import { BOTTOM_COUNT } from './nav';

  /**
   * The phone's navigation below 768 px: the first four entries of the rail (`stores/rail.ts`) and "More" with the
   * rest, while there is one.
   */
  interface Props {
    /** The id of the entry the current address belongs to, or `null`. */
    activeEntry: string | null;
  }

  let { activeEntry }: Props = $props();

  let moreOpen = $state(false);
  let bottom = $derived($railNav.items.slice(0, BOTTOM_COUNT));
  let more = $derived($railNav.items.slice(BOTTOM_COUNT));
  let moreActive = $derived(more.some((item) => item.id === activeEntry));

  // The entries behind "More" go (a new list, the end of the session): its dialog goes with them and stays closed.
  $effect(() => {
    if (more.length === 0) moreOpen = false;
  });
</script>

<nav class="bottom-bar" aria-label={$t('shell.bottom.label')} {@attach publishBarHeight('bottom')}>
  {#each bottom as item (item.id)}
    <a
      class={['bottom-bar__item', item.id === activeEntry && 'bottom-bar__item--active']}
      href={item.href}
      aria-current={item.id === activeEntry ? 'page' : undefined}
      data-testid="bottom-{item.testId}"
    >
      <Icon name={item.icon} size={20} />
      <span>{item.name}</span>
    </a>
  {/each}
  {#if more.length > 0}<button
      class={['bottom-bar__item', moreActive && 'bottom-bar__item--active']}
      type="button"
      onclick={() => (moreOpen = true)}
      data-testid="bottom-more"
    >
      <Icon name="act.more" size={20} />
      <span>{$t('shell.more')}</span>
    </button>{/if}
</nav>

<Dialog bind:open={moreOpen} title={$t('shell.more')} closeLabel={$t('common.close')}>
  <ul class="more">
    {#each more as item (item.id)}
      <li>
        <a
          class="more__item"
          href={item.href}
          aria-current={item.id === activeEntry ? 'page' : undefined}
          onclick={() => (moreOpen = false)}
        >
          <Icon name={item.icon} size={20} />
          <span>{item.name}</span>
        </a>
      </li>
    {/each}
  </ul>
</Dialog>

<style>
  .bottom-bar {
    display: none;
  }

  @media (max-width: 767px) {
    .bottom-bar {
      position: sticky;
      inset-block-end: 0;
      z-index: var(--layer-bar);
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      /*
       * At least the height of the top bar; it grows where a label wraps to a second line (a narrow phone, a long word).
       * The scroll padding keeps a focused element clear of the height it really has, `--bottom-bar-height` (barHeight.ts).
       */
      min-block-size: var(--bar-height);
      background-color: var(--color-bg-rail);
      border-block-start: 1px solid var(--color-rail-border);
    }
  }

  .bottom-bar__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding-block: var(--space-1);
    font-size: var(--text-xs);
    color: var(--color-rail-text);
    text-decoration: none;
  }

  /* A name of the configuration wraps inside its place in the bar, and a word longer than that breaks. */
  .bottom-bar__item > span:last-child {
    max-inline-size: 100%;
    padding-inline: 1px;
    text-align: center;
    line-height: 1.25;
    overflow-wrap: anywhere;
    hyphens: auto;
  }

  .bottom-bar__item:focus-visible {
    box-shadow: var(--focus-ring-rail);
  }

  .bottom-bar__item--active {
    color: var(--color-rail-text-strong);
    font-weight: var(--weight-semibold);
    box-shadow: inset 0 3px 0 var(--color-rail-focus);
  }

  /* Forced colours drop the edge, a shadow: the active lens is outlined in the highlight, as in the rail. */
  @media (forced-colors: active) {
    .bottom-bar__item--active {
      outline: 2px solid Highlight;
    }
  }

  .more {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    list-style: none;
  }

  .more__item {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-block-size: var(--target-min);
    padding-inline: var(--space-2);
    border-radius: var(--radius-sm);
    color: var(--color-text-primary);
    text-decoration: none;
  }

  .more__item:hover {
    background-color: var(--color-bg-subtle);
  }
</style>
