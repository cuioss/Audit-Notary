<script lang="ts">
  import { onDestroy, tick, untrack } from 'svelte';
  import GridTable from '../../components/GridTable.svelte';
  import Select, { type SelectOption } from '../../components/Select.svelte';
  import TextField from '../../components/TextField.svelte';
  import type { SammModel, SammTarget } from '../../api/types';
  import { errorKey } from '../../forms/fieldErrors';
  import { isDate } from '../../forms/validate';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { bindingLang } from '../../samm/language';
  import { formatScore } from '../../samm/scores';
  import {
    parseTarget,
    targetOptions,
    targetText,
    withTarget,
    type TargetErrors,
  } from '../../samm/targets';

  /**
   * The targets of a scope, practice by practice, grouped by business function (UC-SAMM-1, AUN-SAMM-6): the maturity a
   * practice should reach, 0 to 3 in steps of 0.5, and optionally the day by which it should be reached. A practice
   * without a target has none, and no gap against it; choosing "no target" removes the entry and its day. Read, the same
   * table shows the values as text.
   *
   * The editor holds nothing: it reports the whole map of the targets with every change.
   */
  interface Props {
    /** The model whose practices are listed. */
    model: SammModel;
    /** The targets as they stand. */
    targets: Record<string, SammTarget>;
    /** Called with the targets after a change. */
    onchange?: (targets: Record<string, SammTarget>) => void;
    /** Whether the table shows its values and offers no control. */
    readonly?: boolean;
    /** Called with whether a due day is half typed: it is no change yet, but it is lost when the page is left. */
    onincomplete?: (incomplete: boolean) => void;
    /** The codes of the errors of a refusal, per practice and field. */
    errors?: TargetErrors;
    /** A test id prefix. */
    testId?: string;
  }

  let {
    model,
    targets,
    onchange,
    onincomplete,
    readonly = false,
    errors = {},
    testId = 'targets',
  }: Props = $props();

  let steps = $derived(targetOptions($currentLocale));
  /** The `lang` of the model's texts: set where they differ from the interface, else none. */
  let modelLang = $derived(bindingLang(model.language, $currentLocale));

  /** @returns the options of the target of a practice: the steps, and the held value when it is none of them */
  function optionsOf(entry: SammTarget | undefined): SelectOption[] {
    const held = targetText(entry);
    return held === '' || steps.some((step) => step.value === held)
      ? steps
      : [{ value: held, label: formatScore(Number(held), $currentLocale) }, ...steps];
  }

  /**
   * @param practice a practice id
   * @param field a field of its target
   * @returns the text of the error of the field, or `null`
   */
  function errorOf(practice: string, field: 'target' | 'due'): string | null {
    const code = errors[practice]?.[field] ?? errors[practice]?.entry;
    return code ? $t(errorKey(code)) : null;
  }

  /** The practices whose due date is half typed, each with the day the field held when the typing began. */
  const incomplete: Record<string, string> = {};
  /** Per practice, how often its due field was drawn again to drop what was typed in it. */
  const redrawn: Record<string, number> = $state({});

  /** Tells the owner whether a due date of a practice that has a target is half typed, after the person's input. */
  function reportIncomplete() {
    onincomplete?.(
      !readonly && Object.keys(incomplete).some((practice) => targets[practice] !== undefined),
    );
  }

  // The state is told again whenever what it depends on changes from outside, and on mount: a replaced roadmap or a
  // read-only one has no half-typed day to wait for, and a new editor starts with none.
  $effect(() => {
    const locked = readonly;
    const current = targets;
    for (const practice of Object.keys(incomplete)) {
      const entry = current[practice];
      // Read only, or without the target, there is no date field: nothing typed is left.
      if (locked || entry === undefined) {
        delete incomplete[practice];
      } else if ((entry.due ?? '') !== incomplete[practice]) {
        // A roadmap that brings another day for a practice, or none, draws the field again with it, and what was typed
        // there is gone (an input whose typing reads as empty keeps it when only its value is set to empty).
        delete incomplete[practice];
        const field = dueField(practice);
        const focused = field !== null && field === document.activeElement;
        untrack(() => (redrawn[practice] = (redrawn[practice] ?? 0) + 1));
        // The field the person is in is drawn again: the focus goes on to the new one, so it is not dropped to the page.
        if (focused) void tick().then(() => dueField(practice)?.focus());
      }
    }
    untrack(reportIncomplete);
  });

  /** The table's element; read only to find a field, so not reactive. */
  let root: HTMLDivElement | undefined;

  /** @returns the due field of a practice as it is drawn now, or `null` */
  function dueField(practice: string): HTMLInputElement | null {
    return (
      root?.querySelector<HTMLInputElement>(`input[data-testid="${testId}-${practice}-due"]`) ??
      null
    );
  }

  // An editor that is gone holds nothing half typed: the owner's save is not kept waiting for it.
  onDestroy(() => onincomplete?.(false));

  function setTarget(practice: string, text: string) {
    // Without a target there is no due date to finish.
    if (parseTarget(text) === null) delete incomplete[practice];
    reportIncomplete();
    onchange?.(withTarget(targets, practice, parseTarget(text), targets[practice]?.due));
  }

  function setDue(practice: string, typed: string, input: HTMLInputElement) {
    const entry = targets[practice];
    if (!entry) return;
    // A half-typed date reads as empty; clearing the day then would wipe what the person is typing. It is no change, so
    // the owner is told it is pending instead: leaving asks, and saving waits until it is finished or cleared.
    if ((typed === '' && input.validity.badInput) || (typed !== '' && !isDate(typed))) {
      incomplete[practice] = entry.due ?? '';
      reportIncomplete();
      return;
    }
    delete incomplete[practice];
    reportIncomplete();
    onchange?.(withTarget(targets, practice, entry.target, typed));
  }
</script>

<div class="targets" data-testid={testId} bind:this={root}>
  {#each model.functions as fn (fn.id)}
    <section class="group" aria-labelledby="{testId}-{fn.id}">
      <h3 class="group__title" id="{testId}-{fn.id}" lang={modelLang}>{fn.name}</h3>
      <GridTable
        caption={$t('samm.targets.caption', { name: fn.name })}
        heads={[$t('kind.practice'), $t('samm.target'), $t('samm.target.due')]}
        testId="{testId}-{fn.id}-table"
      >
        {#each fn.practices as practice (practice.id)}
          {@const entry = targets[practice.id]}
          <tr data-practice={practice.id}>
            <th scope="row" lang={modelLang}>{practice.name}</th>
            <td data-label={$t('samm.target')}>
              {#if readonly}
                <span class="row__value"
                  >{entry ? formatScore(entry.target, $currentLocale) : $t('samm.targets.none')}</span
                >
              {:else}
                <Select
                  label={$t('samm.targets.of', { name: practice.name })}
                  labelHidden
                  options={optionsOf(entry)}
                  value={targetText(entry)}
                  placeholder={$t('samm.targets.none')}
                  error={errorOf(practice.id, 'target')}
                  onchange={(text) => setTarget(practice.id, text)}
                  testId="{testId}-{practice.id}-target"
                />
              {/if}
            </td>
            <td data-label={$t('samm.target.due')}>
              {#if readonly}
                <span class="row__value"
                  >{entry?.due
                    ? formatDate(entry.due, $currentLocale)
                    : $t('samm.targets.no-due')}</span
                >
              {:else if entry}
                {#key redrawn[practice.id] ?? 0}
                  <TextField
                    label={$t('samm.targets.due-of', { name: practice.name })}
                    labelHidden
                    type="date"
                    value={entry.due ?? ''}
                    error={errorOf(practice.id, 'due')}
                    oninput={(typed, input) => setDue(practice.id, typed, input)}
                    testId="{testId}-{practice.id}-due"
                  />
                {/key}
              {:else}
                <span class="row__value">{$t('samm.targets.no-due')}</span>
              {/if}
            </td>
          </tr>
        {/each}
      </GridTable>
    </section>
  {/each}
</div>

<style>
  .targets {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    max-inline-size: 44rem;
  }

  .group__title {
    margin-block-end: var(--space-1);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  /* The rows are a `GridTable`: on a narrow column each row stands as a block of lines labelled by their column. */
  .row__value {
    font-feature-settings: 'tnum' 1;
  }
</style>
