<script lang="ts">
  import Chip from '../components/Chip.svelte';
  import TextField from '../components/TextField.svelte';
  import { t } from '../i18n';
  import {
    browserTimeZone,
    instantToLocalInput,
    localInputStatus,
    localInputToInstant,
  } from './dateTime';
  import { isDate } from './validate';

  /**
   * A date and a time, or a date alone (AUN-WEB-4, Values). A `date-time` is stored as an RFC 3339 instant in UTC to
   * the second (`2026-11-24T09:30:00Z`), and shown and entered in the time zone of the browser. The form names that zone
   * once, in a line above its first field, and the field refers to the line (`zoneNote`); a field that stands in no such
   * form names the zone in its own hint. A value the person did not touch is stored back unchanged, whatever its offset, and an entry that still names the
   * held value's wall time keeps its instant, also in the hour the clocks show twice. A local time the zone's clocks skip
   * when they are put forward is refused: the value stays as it was and the field says why, unless the form has an
   * error of its own for the field. A `date` is stored as `YYYY-MM-DD` and is not converted. A held value that is no
   * date shows empty, with the text as it is stored beside it.
   */
  interface Props {
    /** The label. */
    label: string;
    /** `date-time`, or `date` for the date-only mode. */
    format: 'date-time' | 'date';
    /** The held value, or nothing. */
    value?: unknown;
    /** The field error. */
    error?: string | null;
    /** The word that says the field is mandatory. */
    mark?: string;
    /** The lines of help. */
    hint?: string | string[];
    /**
     * The id of the line with which the form names the time zone once for all its date-and-time fields. With it the field
     * describes itself by that line (`aria-describedby`) and does not repeat the sentence; without it the field says the
     * sentence in its own hint. A `date` is not converted and refers to nothing.
     */
    zoneNote?: string;
    /** Called with the new value, or `undefined` when the field was emptied. */
    onchange: (next: string | undefined) => void;
    /** A test id. */
    testId?: string;
  }

  let {
    label,
    format,
    value,
    error = null,
    mark,
    hint,
    zoneNote,
    onchange,
    testId,
  }: Props = $props();

  let held = $derived(typeof value === 'string' ? value : '');
  let shown = $derived(
    format === 'date' ? (isDate(held) ? held : '') : (instantToLocalInput(held) ?? ''),
  );
  let unreadable = $derived(value !== undefined && value !== null && value !== '' && shown === '');

  const zone = browserTimeZone();
  /**
   * Whether the last entry names a local time the browser's zone skips. An entry sets it; a change of the held value ends
   * it, because the value it was refused against is no longer the one shown, while the same value told again keeps it.
   */
  let skipped = $derived.by(() => {
    void held;
    return false;
  });
  /**
   * The input that holds a refused entry, until that entry ends. When the held value is replaced, the error ends and the
   * field shows the held value again: a replacement that reads the same in the zone (the same instant in another
   * offset) leaves the shown text as it was, so the input is told it, or the refused entry would stay in it.
   */
  let refused: HTMLInputElement | null = null;
  $effect(() => {
    void held;
    const input = refused;
    refused = null;
    if (input && input.value !== shown) input.value = shown;
  });
  let hints = $derived.by(() => {
    const own = (Array.isArray(hint) ? hint : [hint]).filter((line): line is string => !!line);
    return format === 'date' || zoneNote ? own : [...own, $t('form.date.zone', { zone })];
  });
  let fieldError = $derived(
    error ?? (skipped && format === 'date-time' ? $t('form.date.nonexistent', { zone }) : null),
  );

  /**
   * @param typed the value of the input
   * @param input the input itself
   */
  function handle(typed: string, input: HTMLInputElement): void {
    if (typed === '') {
      // An empty or half-typed entry names no skipped time, so the error of an earlier entry ends either way.
      skipped = false;
      refused = null;
      // A half-typed entry reads as empty; clearing the value then would wipe what the person is typing.
      if (!input.validity.badInput) onchange(undefined);
    } else if (format === 'date') {
      onchange(typed);
    } else {
      // The input drops zero seconds (`09:30` for `09:30:00`): compare the instants, not the texts. A value that
      // stays as it was is not rewritten, so its offset stays the document's. An entry that names the wall time of the
      // held value keeps that instant, also the later of the two the clocks show twice when they are put back.
      const status = localInputStatus(typed, held);
      skipped = status.kind === 'nonexistent';
      refused = skipped ? input : null;
      if (status.kind === 'instant' && status.instant !== localInputToInstant(shown, held)) {
        onchange(status.instant);
      }
    }
  }
</script>

<TextField
  {label}
  type={format === 'date' ? 'date' : 'datetime-local'}
  step={format === 'date' ? undefined : '1'}
  value={shown}
  error={fieldError}
  {mark}
  hint={hints}
  describedby={format === 'date-time' ? zoneNote : undefined}
  oninput={handle}
  {testId}
>
  {#snippet after()}
    {#if unreadable}
      <span class="stored">{$t('form.date.as-stored')} <Chip value={String(value)} /></span>
    {/if}
  {/snippet}
</TextField>

<style>
  .stored {
    color: var(--color-text-muted);
  }
</style>
