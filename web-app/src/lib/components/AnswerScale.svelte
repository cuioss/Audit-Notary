<script lang="ts" module>
  /** One answer of the scale: its value in the model and its text. */
  export interface ScaleOption {
    value: number;
    text: string;
  }
</script>

<script lang="ts">
  import { uniqueId } from './uniqueId';

  /**
   * The answer of one SAMM question: the model's answers as one row of choices, from "No" to the fullest answer.
   * Native radio buttons, so the arrow keys move between the answers and a screen reader names the group by its
   * question. Each choice shows how much of the answer it is as a small gauge, so the row reads as a scale at a
   * glance; the text says it. With `hints`, the number of each answer stands in its corner: the view around the
   * scale maps the number keys to the answers (the practice sheet does, for the question in focus); the scale itself
   * handles no keys but those of its radio buttons.
   */
  interface Props {
    /** The id of the element that names the group, the question's text. */
    labelledby: string;
    /** The model's answers, lowest first. */
    options: ScaleOption[];
    /** The chosen value, or `null` while unanswered. */
    value: number | null;
    /** Called with the chosen value. */
    onchange: (value: number) => void;
    /** Whether the answer can be changed. */
    readonly?: boolean;
    /** Whether the number keys are shown. */
    hints?: boolean;
    /** The field error: the server refused the answer. */
    error?: string | null;
    /** A test id prefix; each answer gets `<testId>-<index>`. */
    testId?: string;
    /**
     * The language of the answers' texts when it differs from the interface (`bindingLang`); set on each text, not on
     * the group or the label, so the rest of the scale keeps the language of the interface.
     */
    lang?: string;
  }

  let {
    labelledby,
    options,
    value,
    onchange,
    readonly = false,
    hints = false,
    error = null,
    testId,
    lang,
  }: Props = $props();

  const name = uniqueId('answer');
  const errorId = uniqueId('answer-error');
  const max = $derived(Math.max(...options.map((option) => option.value), 1));
</script>

<div class="scale-frame">
  <div
    class={['scale', readonly && 'scale--readonly']}
    role="radiogroup"
    aria-labelledby={labelledby}
    aria-readonly={readonly ? 'true' : undefined}
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={error ? errorId : undefined}
    data-testid={testId}
  >
    {#each options as option, index (option.value)}
      <label class={['scale__option', option.value === value && 'scale__option--chosen']}>
        <input
          class="sr-only"
          type="radio"
          {name}
          value={option.value}
          checked={option.value === value}
          disabled={readonly && value !== null && option.value !== value}
          onclick={(event) => {
            // A read-only scale keeps its answer: the click (and the arrow key, which clicks) checks nothing.
            if (readonly) event.preventDefault();
          }}
          onchange={() => {
            if (!readonly) onchange(option.value);
          }}
          data-testid={testId ? `${testId}-${index}` : undefined}
        />
        <span class="scale__gauge" aria-hidden="true">
          <span class="scale__gauge-fill" style:--gauge={`${(option.value / max) * 100}%`}></span>
        </span>
        <span class="scale__text" {lang}>{option.text}</span>
        {#if hints && !readonly}
          <kbd class="scale__key" aria-hidden="true">{index + 1}</kbd>
        {/if}
      </label>
    {/each}
  </div>
  {#if error}
    <p class="scale__error" id={errorId}>{error}</p>
  {/if}
</div>

<style>
  .scale-frame {
    container-type: inline-size;
  }

  .scale {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-2);
  }

  .scale__error {
    margin-block-start: var(--space-2);
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  .scale__option {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    min-block-size: 64px;
    padding: var(--space-2) var(--space-3) var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background-color: var(--color-bg-surface);
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    cursor: pointer;
    transition:
      border-color var(--duration-fast) var(--ease-standard),
      background-color var(--duration-fast) var(--ease-standard);
  }

  .scale__option:hover {
    border-color: var(--color-border-field);
    color: var(--color-text-primary);
  }

  .scale__option--chosen,
  .scale__option--chosen:hover {
    border-color: var(--color-brand);
    background-color: var(--color-brand-subtle);
    color: var(--color-text-primary);
    box-shadow: inset 0 0 0 1px var(--color-brand);
  }

  /* The transparent outline stays for forced colours, which drop the ring and paint the outline in the system colour. */
  .scale__option:has(input:focus-visible) {
    outline: 2px solid transparent;
    outline-offset: 2px;
    box-shadow: var(--focus-ring);
  }

  .scale--readonly .scale__option {
    cursor: default;
  }

  /*
   * A released scale draws the answers that were not given in the muted text and the quiet border, never faded as a
   * whole: a fade would take the text below its contrast.
   */
  .scale--readonly .scale__option:not(.scale__option--chosen) {
    border-color: var(--color-border);
    background-color: var(--color-bg-subtle);
    color: var(--color-text-muted);
  }

  .scale__gauge {
    position: relative;
    display: block;
    inline-size: 100%;
    block-size: 4px;
    border-radius: var(--radius-full);
    background-color: var(--color-bg-sunken);
    overflow: hidden;
  }

  .scale__gauge-fill {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    inline-size: var(--gauge);
    background-color: var(--color-text-muted);
  }

  .scale__option--chosen .scale__gauge-fill {
    background-color: var(--color-brand);
  }

  .scale__key {
    position: absolute;
    inset-block-start: var(--space-2);
    inset-inline-end: var(--space-2);
    min-inline-size: 18px;
    padding: 0 4px;
    border: 1px solid var(--color-border-strong);
    border-radius: 4px;
    background-color: var(--color-bg-subtle);
    color: var(--color-text-muted);
    font-family: var(--font-sans);
    font-size: var(--text-2xs);
    line-height: var(--line-height-xs);
    text-align: center;
  }

  .scale__text {
    padding-inline-end: var(--space-5);
  }

  /* A touch screen has no number keys to hint at. */
  @media (hover: none) and (pointer: coarse) {
    .scale__key {
      display: none;
    }

    .scale__text {
      padding-inline-end: 0;
    }
  }

  @container (max-width: 540px) {
    .scale {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  /*
   * Forced colours: the chosen answer is marked by a thick border in the highlight, not by an outline, so that it stays
   * apart from the focus outline of the same answer. The padding gives back what the wider border takes.
   */
  @media (forced-colors: active) {
    .scale__option--chosen,
    .scale__option--chosen:hover {
      border: 3px solid Highlight;
      padding: calc(var(--space-2) - 2px) calc(var(--space-3) - 2px) calc(var(--space-3) - 2px);
    }

    .scale__gauge-fill {
      background-color: CanvasText;
    }
  }
</style>
