<script lang="ts">
  import Select, { type SelectOption } from '../components/Select.svelte';
  import TextField from '../components/TextField.svelte';
  import type { PersonSummary } from '../api/types';
  import { t } from '../i18n';
  import { announce } from '../shell/announcer.svelte';
  import { parseCatalogRef, useLookup } from './lookup.svelte';
  import ResolvedValue from './ResolvedValue.svelte';
  import { personName, useFormServices } from './services';

  /**
   * The pick of a person from the directory (AUN-WEB-4, The Pickers). The document stores the pseudonym, never a
   * name (AUN-DP-5). The list holds the bound entries and the prefilled ones that no login has bound yet (marked *not
   * yet bound*; they may be referenced all the same). An erased person is a former member: the held value shows the
   * mark and the team and role the entry held, and the list does not offer such a person. A pseudonym that resolves to
   * nobody is shown as an unknown person.
   *
   * A list of more than a few people comes with a field that narrows it by name; with more than the server lists, the
   * server narrows it (`?q=`) and the field says so. Once the list for a typed name is known, how many people it offers,
   * or that nobody matches, is announced politely through the shell's announcer.
   */
  interface Props {
    /** The label. */
    label: string;
    /** The held pseudonym, or nothing. */
    value?: string;
    /** The field error. */
    error?: string | null;
    /** The word that says the field is mandatory. */
    mark?: string;
    /** The lines of help. */
    hint?: string | string[];
    /** Called with the new pseudonym, or `undefined` when the choice was emptied. */
    onchange: (next: string | undefined) => void;
    /** A test id. */
    testId?: string;
  }

  let { label, value, error = null, mark, hint, onchange, testId }: Props = $props();

  /** The list from which a field to narrow it is offered. */
  const NARROW_FROM = 8;
  /** The pause after the last typed letter before the server is asked. */
  const NARROW_DELAY_MS = 300;

  const services = useFormServices();
  const everyone = useLookup(() => services.persons());
  const teams = useLookup(() => services.catalog('team'));

  let filter = $state('');
  let query = $state('');
  $effect(() => {
    const typed = filter.trim();
    const timer = setTimeout(() => (query = typed), typed === '' ? 0 : NARROW_DELAY_MS);
    return () => clearTimeout(timer);
  });

  let truncated = $derived(everyone.current.state === 'found' && everyone.current.value.truncated);
  const narrowed = useLookup(() => (truncated && query !== '' ? services.persons(query) : null));

  let held = $derived(typeof value === 'string' && value !== '' ? value : '');
  let listed = $derived.by((): PersonSummary[] => {
    const answer = narrowed.current.state === 'found' ? narrowed.current : everyone.current;
    return answer.state === 'found' ? answer.value.persons : [];
  });
  let shown = $derived.by(() => {
    const needle = query.toLowerCase();
    // The server's answer to a narrowed query is shown as it is; only the whole list is narrowed here.
    return needle === '' || narrowed.current.state === 'found'
      ? listed
      : listed.filter((person) => personName(person).toLowerCase().includes(needle));
  });
  const holder = useLookup(() => {
    return held !== '' && !listed.some((person) => person.pseudonym === held)
      ? services.person(held)
      : null;
  });

  /**
   * @param person a person of the directory
   * @returns the text of its option: the name, the team, and the mark of an entry no login has bound yet
   */
  function optionLabel(person: PersonSummary): string {
    const team = person.memberships[0]?.team;
    const parts = team ? parseCatalogRef(team) : null;
    const teamName =
      parts && teams.current.state === 'found'
        ? (teams.current.value.find((entry) => entry.id === parts.id)?.name ?? parts.id)
        : null;
    const name = personName(person);
    const text = teamName ? $t('form.person.option', { name, team: teamName }) : name;
    return person.state === 'unbound'
      ? $t('form.person.option-marked', { option: text, mark: $t('form.mark.unbound') })
      : text;
  }

  let options = $derived.by((): SelectOption[] => {
    const offered = shown.map((person) => ({
      value: person.pseudonym,
      label: optionLabel(person),
    }));
    if (held === '' || offered.some((option) => option.value === held)) return offered;
    const known = listed.find((person) => person.pseudonym === held);
    let heldLabel = held;
    if (known) heldLabel = optionLabel(known);
    else if (holder.current.state === 'found') {
      const person = holder.current.value;
      heldLabel = person.state === 'former' ? $t('form.mark.former') : optionLabel(person);
    } else if (holder.current.state === 'missing') heldLabel = $t('form.mark.unknown-person');
    return [{ value: held, label: heldLabel }, ...offered];
  });

  /** Whether the server could not narrow a cut-off list: the local filter of that list is no answer. */
  let searchFailed = $derived(truncated && query !== '' && narrowed.current.state === 'failed');
  /** Whether the list is known to hold nobody for the typed name: a cut-off list says so only after the server did. */
  let nobody = $derived(
    query !== '' &&
      shown.length === 0 &&
      !searchFailed &&
      (!truncated || narrowed.current.state === 'found'),
  );
  let narrowable = $derived(
    truncated || (everyone.current.state === 'found' && listed.length >= NARROW_FROM),
  );

  /**
   * What the list holds for the typed name, once it is known: the count of the people offered, or that nobody matches.
   * Nothing while the name is empty, while a cut-off list waits for the server, or when the server could not narrow it.
   */
  let outcome = $derived.by((): string | null => {
    if (query === '' || searchFailed) return null;
    if (nobody) return $t('form.person.none');
    if (truncated && narrowed.current.state !== 'found') return null;
    return $t('form.person.count', { count: shown.length });
  });

  // The name is already narrowed after a pause (`query`); the outcome is said politely once, not again for the same text
  // while the search goes on. Once there is no outcome (the name cleared, the server asked again or not reachable), the
  // next one is a new answer and is said, even with the same words as the last.
  let said: string | null = null;
  $effect(() => {
    const text = outcome;
    if (text === null) {
      said = null;
      return;
    }
    if (text === said) return;
    said = text;
    announce(text);
  });
</script>

<Select
  {label}
  {options}
  value={held}
  placeholder={$t('form.choose')}
  {error}
  {mark}
  {hint}
  onchange={(next) => onchange(next === '' ? undefined : next)}
  {testId}
>
  {#snippet after()}
    {#if everyone.current.state === 'failed'}
      <p class="picker__note">{$t('form.picker.unavailable')}</p>
    {/if}
    {#if held !== ''}
      <ResolvedValue kind="person" value={held} marksOnly />
    {/if}
    {#if narrowable}
      <div class="picker__narrow">
        <TextField
          label={$t('form.person.narrow')}
          hint={truncated ? $t('form.person.truncated') : undefined}
          bind:value={filter}
          testId={testId ? `${testId}-narrow` : undefined}
        />
        {#if searchFailed}
          <p class="picker__note">{$t('form.picker.unavailable')}</p>
        {:else if nobody}
          <p class="picker__note">{$t('form.person.none')}</p>
        {/if}
      </div>
    {/if}
  {/snippet}
</Select>

<style>
  .picker__note {
    color: var(--color-text-muted);
  }

  .picker__narrow {
    margin-block-start: var(--space-2);
  }
</style>
