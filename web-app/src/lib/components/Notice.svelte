<script lang="ts" module>
  /** The tones of a notice; a state always carries its word, never a colour alone. */
  export type NoticeTone = 'attention' | 'danger' | 'success' | 'info';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { announceOwned } from '../shell/announcer.svelte';
  import Icon from './Icon.svelte';

  /**
   * A notice above a view: the degraded state, a refused save, a finished step.
   */
  interface Props {
    /** The tone. */
    tone?: NoticeTone;
    /** The title, the word of the state. */
    title: string;
    /** The sentence below. */
    body?: string;
    /**
     * Announced to screen readers as it appears and whenever its text changes, through the shell's announcer
     * (assertive for `danger`, polite otherwise). The notice itself is no live region: a region that comes into the page
     * with its text is not read out.
     */
    live?: boolean;
    /** What stands under the title besides the sentence, such as the list of the reads that failed. */
    details?: Snippet;
    /** An optional act. */
    actions?: Snippet;
    /** Whether the act stands under the text at every width: for a row of acts rather than one. */
    stacked?: boolean;
    /**
     * Lets the acts shrink to the room of the notice instead of keeping their own width: for an act whose label may be
     * wider than a phone (it names a stage), together with a `Button` that has `wrap`.
     */
    actionsShrink?: boolean;
  }

  let {
    tone = 'info',
    title,
    body,
    live = false,
    details,
    actions,
    stacked = false,
    actionsShrink = false,
  }: Props = $props();

  const ICONS: Record<NoticeTone, string> = {
    attention: 'state.alert',
    danger: 'state.alert',
    success: 'state.check',
    info: 'state.dot',
  };

  // A notice that goes, or whose text changes, takes back its own sentences that still wait for the pause of the
  // announcer: they are not said on the page that took its place. A sentence another notice announced as well stays for
  // that one, and a sentence that is written already stays, as it is being read.
  $effect(() => {
    if (!live) return;
    return announceOwned([title, body ?? ''], { assertive: tone === 'danger' });
  });
</script>

<div class="notice notice--{tone}" data-testid="notice" data-tone={tone}>
  <span class="notice__icon"><Icon name={ICONS[tone]} size={20} /></span>
  <div class="notice__main">
    <div class={['notice__row', stacked && 'notice__row--stacked']}>
      <div class="notice__text">
        <strong class={['notice__title', !body && !details && 'notice__title--lone']}
          >{title}</strong
        >
        {@render details?.()}
        {#if body}
          <p>{body}</p>
        {/if}
      </div>
      {#if actions}
        <div class={['notice__actions', actionsShrink && 'notice__actions--shrink']}>
          {@render actions()}
        </div>
      {/if}
    </div>
  </div>
</div>

<style>
  .notice {
    display: flex;
    gap: var(--space-3);
    align-items: flex-start;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background-color: var(--color-bg-surface);
    color: var(--color-text-primary);
  }

  .notice--attention {
    background-color: var(--color-attention-subtle);
    border-color: var(--color-attention);
  }

  .notice--attention .notice__icon {
    color: var(--color-attention-text);
  }

  .notice--danger {
    background-color: var(--color-danger-subtle);
    border-color: var(--color-danger);
  }

  .notice--danger .notice__icon {
    color: var(--color-danger);
  }

  .notice--success {
    background-color: var(--color-success-subtle);
    border-color: var(--color-success);
  }

  .notice--success .notice__icon {
    color: var(--color-success);
  }

  /* The notice measures its own width: the act stands beside the text where there is room, under it where not. */
  .notice__main {
    container-type: inline-size;
    flex: 1 1 0;
    min-inline-size: 0;
  }

  .notice__row {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .notice__text {
    flex: 1 1 auto;
  }

  .notice__actions {
    flex: 0 0 auto;
    /* A link as the act of a notice is a target like a button (the custom properties of `Link`). */
    --link-display: inline-flex;
    --link-min-block-size: 44px;
  }

  /* Acts that shrink to the room of the notice (`actionsShrink`). */
  .notice__actions.notice__actions--shrink {
    flex: 0 1 auto;
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  @container (min-width: 30rem) {
    .notice__row:not(.notice__row--stacked) {
      flex-direction: row;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
    }
  }

  /* A title with no sentence below it is the sentence itself: it reads as text, not as a heading. */
  .notice__title--lone {
    font-weight: var(--weight-medium);
  }
</style>
