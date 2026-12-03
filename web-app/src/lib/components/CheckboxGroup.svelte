<script lang="ts" module>
  /** One option of the group. */
  export interface CheckboxOption {
    value: string;
    label: string;
  }
</script>

<script lang="ts">
  import { uniqueId } from './uniqueId';

  /**
   * A set of options of which any number may be chosen, shown at once: native checkboxes in a fieldset whose legend names
   * the set, so a screen reader says the group and the state of each box. The target is the whole label, at least
   * `--target-min` high (44 px under the phone trigger), never the small glyph of the box alone. Under forced colours the
   * box keeps the system's own drawing and the focus the transparent outline of `base.css`. A refusal is said by the
   * fieldset's description and marked on every box (`aria-invalid`), since the group role takes no invalid state.
   */
  interface Props {
    /** The legend: what the options are a choice of. */
    legend: string;
    /** The options, in the order they are shown. */
    options: CheckboxOption[];
    /** The values chosen. */
    values: string[];
    /** Called with the values chosen after a change, in the order of the options. */
    onchange: (values: string[]) => void;
    /** A line of help under the legend. */
    hint?: string;
    /** The field error, the text of a refusal for the set. */
    error?: string | null;
    /** Whether the choice can be changed. */
    disabled?: boolean;
    /** A test id prefix; the group gets `<testId>`, each option `<testId>-<value>`. */
    testId?: string;
  }

  let {
    legend,
    options,
    values,
    onchange,
    hint,
    error = null,
    disabled = false,
    testId,
  }: Props = $props();

  const id = uniqueId('checkboxes');
  let described = $derived(
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') ||
      undefined,
  );

  function toggle(value: string, checked: boolean) {
    const chosen = new Set(values);
    if (checked) chosen.add(value);
    else chosen.delete(value);
    onchange(options.map((option) => option.value).filter((option) => chosen.has(option)));
  }
</script>

<fieldset class="checkboxes" aria-describedby={described} {disabled} data-testid={testId}>
  <legend class="checkboxes__legend">{legend}</legend>
  {#if hint}
    <p class="checkboxes__hint" id="{id}-hint">{hint}</p>
  {/if}
  <div class="checkboxes__options">
    {#each options as option (option.value)}
      <label class="checkboxes__option">
        <input
          type="checkbox"
          value={option.value}
          checked={values.includes(option.value)}
          aria-invalid={error ? 'true' : undefined}
          onchange={(event) => toggle(option.value, event.currentTarget.checked)}
          data-testid={testId ? `${testId}-${option.value}` : undefined}
        />
        <span>{option.label}</span>
      </label>
    {/each}
  </div>
  {#if error}
    <p class="checkboxes__error" id="{id}-error">{error}</p>
  {/if}
</fieldset>

<style>
  .checkboxes {
    border: none;
  }

  .checkboxes__legend {
    font-weight: var(--weight-medium);
    margin-block-end: var(--space-1);
  }

  .checkboxes__hint {
    margin-block-end: var(--space-2);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .checkboxes__options {
    display: flex;
    flex-direction: column;
  }

  /* The label is the target: as high as the smallest target, the box and its text one row (tokens.css, `--target-min`). */
  .checkboxes__option {
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: var(--space-2);
    min-block-size: max(32px, var(--target-min));
    padding-inline-end: var(--space-2);
    border-radius: var(--radius-sm);
    cursor: pointer;
  }

  .checkboxes__option input {
    flex: none;
    inline-size: 1rem;
    block-size: 1rem;
    margin: 0;
    accent-color: var(--color-brand);
  }

  .checkboxes__option:hover {
    color: var(--color-text-primary);
  }

  /* The ring is drawn around the whole label, the target; the transparent outline stays for forced colours. */
  .checkboxes__option:has(input:focus-visible) {
    outline: 2px solid transparent;
    outline-offset: 2px;
    box-shadow: var(--focus-ring);
  }

  /* The ring of the label is the one ring; the box keeps only the transparent outline of `base.css`. */
  .checkboxes__option input:focus-visible {
    box-shadow: none;
  }

  .checkboxes[disabled] .checkboxes__option {
    color: var(--color-text-muted);
    cursor: default;
  }

  .checkboxes__error {
    margin-block-start: var(--space-1);
    color: var(--color-danger);
    font-size: var(--text-sm);
  }

  /*
   * Forced colours: the box is drawn by the system in its own colours (no accent colour reaches it), the focus of the
   * label by its outline in the highlight, since the ring of a box shadow is gone there.
   */
  @media (forced-colors: active) {
    .checkboxes__option:has(input:focus-visible) {
      outline-color: Highlight;
    }
  }
</style>
