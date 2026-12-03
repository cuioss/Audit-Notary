<script lang="ts">
  /**
   * A setting that is on or off, said by its label: a switch (`role="switch"`), so assistive technology announces
   * "on" and "off".
   */
  interface Props {
    /** The label. */
    label: string;
    /** Whether it is on. */
    checked: boolean;
    /** Called with the new value. */
    onchange: (checked: boolean) => void;
    /** The ids of the elements that describe the setting: its help and its error. */
    describedby?: string;
    /** Whether the setting is in error. */
    invalid?: boolean;
    /** A test id. */
    testId?: string;
  }

  let { label, checked, onchange, describedby, invalid = false, testId }: Props = $props();
</script>

<button
  class="toggle"
  type="button"
  role="switch"
  aria-checked={checked}
  aria-describedby={describedby}
  aria-invalid={invalid ? 'true' : undefined}
  onclick={() => onchange(!checked)}
  data-testid={testId}
>
  <span class="toggle__track" aria-hidden="true"><span class="toggle__thumb"></span></span>
  <span class="toggle__label">{label}</span>
</button>

<style>
  .toggle {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    /* The whole switch with its label is the target: 44 px under the phone trigger (tokens.css, `--target-min`). */
    min-block-size: max(32px, var(--target-min));
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
    text-align: start;
    border-radius: var(--radius-sm);
  }

  .toggle__track {
    position: relative;
    flex: 0 0 auto;
    inline-size: 30px;
    block-size: 18px;
    border-radius: var(--radius-full);
    background-color: var(--color-bg-surface);
    border: 1px solid var(--color-border-field);
    transition: background-color var(--duration-fast) var(--ease-standard);
  }

  .toggle__thumb {
    position: absolute;
    inset-block-start: 2px;
    inset-inline-start: 2px;
    inline-size: 12px;
    block-size: 12px;
    border-radius: var(--radius-full);
    background-color: var(--color-text-muted);
    transition: transform var(--duration-fast) var(--ease-standard);
  }

  .toggle[aria-checked='true'] .toggle__track {
    background-color: var(--color-brand);
    border-color: var(--color-brand);
  }

  .toggle[aria-checked='true'] .toggle__thumb {
    transform: translateX(12px);
    background-color: var(--color-on-brand);
  }

  /* A switch in error draws the danger border like every other field, whether it is on or off. */
  .toggle[aria-invalid='true'] .toggle__track {
    border-color: var(--color-danger);
  }

  /*
   * Forced colours paint every background in the canvas colour, which would hide the thumb and the state: the thumb
   * is drawn in the text colour, and the track of a switch that is on is filled with the highlight, its thumb in the
   * highlight's text colour.
   */
  @media (forced-colors: active) {
    .toggle__track,
    .toggle__thumb {
      forced-color-adjust: none;
    }

    .toggle__track {
      background-color: Canvas;
      border-color: CanvasText;
    }

    .toggle__thumb {
      background-color: CanvasText;
    }

    .toggle[aria-checked='true'] .toggle__track {
      background-color: Highlight;
      border-color: Highlight;
    }

    .toggle[aria-checked='true'] .toggle__thumb {
      background-color: HighlightText;
    }
  }
</style>
