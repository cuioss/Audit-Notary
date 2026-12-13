<script lang="ts" module>
  /** The variants of a button. One `primary` act per screen (pm-web-app components.adoc). */
  export const BUTTON_VARIANTS = ['primary', 'secondary', 'danger', 'ghost'] as const;
  /** A variant of a button. */
  export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { t } from '../i18n';
  import Icon from './Icon.svelte';
  import Tooltip from './Tooltip.svelte';
  import { ariaKeyshortcuts, bindAct, bindingOn, bindingText, characterKeys } from './shortcuts';
  import { uniqueId } from './uniqueId';

  /**
   * An act: a button of the closed vocabulary. Its label says exactly what it does.
   *
   * A busy button keeps its label beside the spinner, stays focusable and says that it cannot be taken now
   * (`aria-disabled`), and ignores clicks until the act has run.
   *
   * What a caller may change is a prop, never a reach into the button's classes: `inline` sets the act like the plain
   * text beside it (a step already reached in a `Stepper`), `reasonAlign` places the button and its reason at the start
   * of their line (the act under a list in a `DataTable`), `fill` lets the act fill the width of its column (the act in
   * the status of a sheet; `fill="reason"` only while it says why it cannot be taken), `wrap` lets a long label take
   * further lines inside its room, `reasonSize` sets the reason as large as the text beside it, and `row` sets the act
   * as a row of a list of places to jump to.
   *
   * `shortcut` names a binding of the registry (`shortcuts.ts`): while mounted the act is that binding's act, so its keys
   * run it as a click does, or only move the focus to it while it cannot be taken now (its reason stands beside it). It
   * carries the binding's `aria-keyshortcuts` and a kit `Tooltip` naming the keys in the notation of the person's
   * platform, which describes the act its label already names. While the general switch has the single-key shortcuts off,
   * an act of such a binding carries neither.
   */
  interface Props extends Omit<HTMLButtonAttributes, 'children'> {
    /** The variant. */
    variant?: ButtonVariant;
    /** The icon left of the label. */
    icon?: string;
    /** Whether the act is running. */
    busy?: boolean;
    /**
     * Why the act cannot be taken now. The button stays focusable (`aria-disabled`), ignores clicks and says the
     * reason beneath itself, so a person learns what is missing instead of meeting a dead control.
     */
    disabledReason?: string | null;
    /**
     * Where the button and the reason beneath it stand in their line: at its end (the default, an act that closes a
     * line) or at its start (an act at the start of the line under a list).
     */
    reasonAlign?: 'start' | 'end';
    /**
     * Sets the act like the plain text beside it: no inline padding, the colour of its surroundings and a compact
     * height of 36 px, for an act among words of the same kind (a reached step of a `Stepper`). Meant for `ghost`.
     */
    inline?: boolean;
    /**
     * Fills the width of the column: the button takes the whole width, and with a reason the frame stretches so that the
     * reason stands under the whole button (an act in the status of a sheet). The reason keeps the alignment of
     * `reasonAlign`. `reason` fills only while a reason is shown: the frame stretches the button and its reason over the
     * room the reason needs, and the act that can be taken keeps its own width, so an act beside it stays on its line
     * (the acts of a wizard).
     */
    fill?: boolean | 'reason';
    /**
     * Lets a long label take further lines inside the room of the button instead of leaving it: the words read from
     * the start, or centred together with `fill`.
     */
    wrap?: boolean;
    /**
     * The size of the reason beneath the button: `xs` (the default, a quiet note) or `sm` (as large as the text beside
     * it, where the reason is the sentence of the status).
     */
    reasonSize?: 'xs' | 'sm';
    /**
     * Sets the act as a row of a list of places to jump to: the whole width, the words from the start and wrapping like
     * a sentence. `text` in the ink of the text; `link` in the ink of links, underlined, for a row that names a place
     * (a section). Meant for `ghost`, which gives the row its quiet ground under the pointer.
     */
    row?: false | 'text' | 'link';
    /** The id of the registry's binding whose act this is (`save`, `create`). */
    shortcut?: string;
    /** The label. */
    children: Snippet;
  }

  let {
    variant = 'secondary',
    icon,
    busy = false,
    disabledReason = null,
    reasonAlign = 'end',
    inline = false,
    fill = false,
    wrap = false,
    reasonSize = 'xs',
    row = false,
    shortcut,
    type = 'button',
    disabled = false,
    onclick,
    children,
    ...rest
  }: Props = $props();

  const reasonId = uniqueId('reason');

  /** Whether the act's binding acts now: a binding the general switch turns off has no keys while it is off. */
  let keysOn = $derived(shortcut ? bindingOn(shortcut, $characterKeys) : false);
  let keyshortcuts = $derived(
    shortcut && keysOn ? (ariaKeyshortcuts(shortcut) ?? undefined) : undefined,
  );
  /** The text of the tooltip: the binding's keys as the person's keyboard names them. */
  let hint = $derived(shortcut && keysOn ? bindingText(shortcut, $t) : null);

  /** Makes the button its binding's act while it is mounted. */
  const actBinding: Attachment<HTMLButtonElement> = (element) => {
    if (shortcut) return bindAct(shortcut, element);
  };

  /**
   * @param tooltipId the id of the tooltip that names the keys, if one wraps the button
   * @returns the caller's own description, kept, with the keys and the reason appended while there are some
   */
  function describedBy(tooltipId: string | undefined): string | undefined {
    return (
      [rest['aria-describedby'], tooltipId, disabledReason ? reasonId : null]
        .filter(Boolean)
        .join(' ') || undefined
    );
  }

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }) {
    if (busy || disabledReason) {
      event.preventDefault();
      return;
    }
    onclick?.(event);
  }
</script>

{#snippet act(tooltipId: string | undefined)}
  <button
    {...rest}
    {@attach actBinding}
    {type}
    class={[
      'btn',
      `btn--${variant}`,
      disabledReason && 'btn--unavailable',
      inline && 'btn--inline',
      fill === true && 'btn--fill',
      wrap && 'btn--wrap',
      row && 'btn--row',
      row === 'link' && 'btn--row-link',
    ]}
    disabled={disabled || undefined}
    aria-disabled={busy || disabledReason ? 'true' : undefined}
    aria-describedby={describedBy(tooltipId)}
    aria-keyshortcuts={keyshortcuts ?? rest['aria-keyshortcuts']}
    data-busy={busy ? 'true' : undefined}
    onclick={handleClick}
  >
    {#if busy}
      <span class="btn__spinner" aria-hidden="true"></span>
    {:else if icon}
      <Icon name={icon} size={16} />
    {/if}
    <span>{@render children()}</span>
  </button>
{/snippet}

<!--
  One structure whether or not a reason is shown, so the button is never rebuilt when the reason comes or goes and
  keeps the keyboard focus.
-->
<span
  class={[
    'btn-frame',
    disabledReason && 'btn-with-reason',
    disabledReason && reasonAlign === 'start' && 'btn-with-reason--start',
    disabledReason && fill && 'btn-with-reason--fill',
  ]}
>
  {#if hint}
    <!-- The keys describe the act its label names (Tooltip.svelte); the tooltip is placed at the button it wraps. -->
    <Tooltip text={hint} fill={fill === true} testId={rest['data-testid'] ? `${rest['data-testid']}-keys` : undefined}>
      {#snippet children(id)}
        {@render act(id)}
      {/snippet}
    </Tooltip>
  {:else}
    {@render act(undefined)}
  {/if}
  {#if disabledReason}
    <span class={['btn__reason', reasonSize === 'sm' && 'btn__reason--sm']} id={reasonId}
      >{disabledReason}</span
    >
  {/if}
</span>

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    min-height: var(--control-height);
    padding: var(--space-2) var(--space-4);
    font-size: var(--text-sm);
    font-weight: var(--weight-medium);
    line-height: 1.25;
    border: 1px solid transparent;
    border-radius: var(--control-radius);
    transition:
      background-color var(--duration-fast) var(--ease-standard),
      color var(--duration-fast) var(--ease-standard);
    white-space: nowrap;
  }

  .btn:disabled {
    background-color: var(--color-bg-subtle);
    color: var(--color-text-muted);
    border-color: var(--color-border);
    cursor: not-allowed;
  }

  .btn.btn--unavailable,
  .btn.btn--unavailable:hover {
    background-color: var(--color-bg-subtle);
    color: var(--color-text-muted);
    border-color: var(--color-border);
    cursor: not-allowed;
  }

  .btn-frame {
    display: contents;
  }

  .btn-frame.btn-with-reason {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--space-1);
    max-inline-size: 22rem;
  }

  .btn__reason {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-muted);
    text-align: end;
  }

  .btn-frame.btn-with-reason--start {
    align-items: flex-start;
  }

  .btn-with-reason--start .btn__reason {
    text-align: start;
  }

  /*
   * An act that fills its column (`fill`, and `fill="reason"` while a reason is shown). The frame stretches the button
   * and the reason under it to one width; it comes after the `--start` frame so that it wins its `align-items`, while the
   * reason keeps the `text-align` of `reasonAlign`. Only `fill` sets the button to the whole width of the column.
   */
  .btn-frame.btn-with-reason--fill {
    max-inline-size: none;
    align-items: stretch;
  }

  .btn.btn--fill {
    inline-size: 100%;
  }

  /* A reason as large as the text beside it (`reasonSize="sm"`). */
  .btn__reason.btn__reason--sm {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  /* A long label that wraps inside the room of the button (`wrap`): from the start, centred when it fills. */
  .btn.btn--wrap {
    max-inline-size: 100%;
    white-space: normal;
    text-align: start;
  }

  .btn.btn--wrap.btn--fill {
    text-align: center;
  }

  /* An act set as a row of a list of places (`row`); the quiet ground under the pointer is that of `ghost`. */
  .btn.btn--row {
    justify-content: flex-start;
    inline-size: 100%;
    line-height: var(--line-height-sm);
    color: var(--color-text-primary);
    white-space: normal;
    text-align: start;
  }

  .btn.btn--row-link {
    color: var(--color-brand);
    text-decoration: underline;
  }

  /* An act set like the plain text beside it (`inline`). */
  .btn.btn--inline {
    min-block-size: 36px;
    padding-inline: 0;
    color: inherit;
  }

  .btn--primary {
    background-color: var(--color-brand);
    color: var(--color-on-brand);
  }

  /*
   * The hover of a variant is for an act that can be taken: a button that is busy or says why it cannot be taken
   * (`aria-disabled`, not `:disabled`) keeps its own look, which a later hover rule of equal weight would replace.
   */
  .btn--primary:hover:not(:disabled, [aria-disabled='true']) {
    background-color: var(--color-brand-hover);
  }

  .btn--secondary {
    background-color: var(--color-bg-surface);
    color: var(--color-text-primary);
    border-color: var(--color-border-strong);
  }

  .btn--secondary:hover:not(:disabled, [aria-disabled='true']) {
    background-color: var(--color-bg-subtle);
  }

  .btn--danger {
    background-color: var(--color-danger);
    color: var(--color-on-brand);
  }

  .btn--danger:hover:not(:disabled, [aria-disabled='true']) {
    background-color: var(--color-danger-hover);
  }

  .btn--ghost {
    background-color: transparent;
    color: var(--color-text-secondary);
  }

  .btn--ghost:hover:not(:disabled, [aria-disabled='true']) {
    background-color: var(--color-bg-subtle);
    color: var(--color-text-primary);
  }

  .btn__spinner {
    inline-size: 1em;
    block-size: 1em;
    border: 2px solid currentcolor;
    border-right-color: transparent;
    border-radius: 50%;
    animation: spin 0.75s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .btn__spinner {
      animation: none;
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
