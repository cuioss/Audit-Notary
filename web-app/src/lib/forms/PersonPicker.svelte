<script lang="ts">
  import Combobox, { type ComboboxHeld, type ComboboxOption } from '../components/Combobox.svelte';
  import StatusLabel from '../components/StatusLabel.svelte';
  import type { CatalogEntry, Membership, PersonSummary } from '../api/types';
  import { catalogTitle, entryName, localText } from '../catalogs/catalogs';
  import { personInitials, personMatches } from '../directory/directory';
  import { currentLocale, t } from '../i18n';
  import { announce } from '../shell/announcer.svelte';
  import { parseCatalogRef, useLookup } from './lookup.svelte';
  import { personName, useFormServices } from './services';

  /**
   * The pick of a person from the directory (AUN-WEB-4, The Pickers): a combobox that finds a person by part of the name
   * or by the initials, upper and lower case and diacritics alike, or by choosing a team or a tag first. The document
   * stores the pseudonym, never a name, and the pseudonym is never shown (AUN-DP-5): every held value is handed to the
   * combobox with its words, and a person without a name is a former member.
   *
   * With nothing typed and no team or tag chosen, the teams come first as options that narrow the list, in the order of
   * their hierarchy and named by their path ("Platform › Payments"); a chosen team keeps its members and those of the
   * teams below it. Beside them stand the tags of the tag catalogs that apply to persons, one group per catalog, each tag
   * with its icon, colour and description; a chosen tag keeps the persons who carry it ("every person of `company:gip`").
   * The persons stand under the team they belong to, once per team, with their initials and their role in that team; an
   * entry no login has bound yet is marked *not yet bound* and may be referenced all the same. An erased person is a
   * former member: the held value shows the team and the role the entry held and the mark, and the list does not offer
   * such a person. A pseudonym that resolves to nobody is an unknown person.
   *
   * A list cut off by the server is narrowed by the server after a pause in the typing (`?q=`, `?team=`, `?tagAll=`);
   * until it has answered, the local filter of the cut-off list is not said to be the whole answer. Once the list for the
   * typed text or the chosen team or tag is known, how many people it offers, or that nobody matches, is announced
   * politely through the shell's announcer.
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
    /** A test id, on the input. */
    testId?: string;
  }

  let { label, value, error = null, mark, hint, onchange, testId }: Props = $props();

  /** The pause after the last typed letter before the server is asked. */
  const NARROW_DELAY_MS = 300;

  const services = useFormServices();
  const everyone = useLookup(() => services.persons());
  const teamCatalog = useLookup(() => services.catalog('team'));
  const roleCatalog = useLookup(() => services.catalog('role'));
  const tagCatalogs = useLookup(() => services.personTags());

  let text = $state('');
  let narrowing = $state<ComboboxOption | null>(null);
  let typed = $derived(text.trim());
  /** The typed text once the typing has paused; at once when it is emptied. */
  let query = $state('');
  $effect(() => {
    const pending = typed;
    const timer = setTimeout(() => (query = pending), pending === '' ? 0 : NARROW_DELAY_MS);
    return () => clearTimeout(timer);
  });

  /** The prefix of the value of a narrowing option of a tag; a team's value is its catalog reference. */
  const TAG_PREFIX = 'tag:';

  /** The chosen team, a catalog reference (`team:payments`), or empty. */
  let team = $derived(
    narrowing && !narrowing.value.startsWith(TAG_PREFIX) ? narrowing.value : '',
  );
  /** The chosen tag, a tag reference (`company:gip`), or empty. */
  let tag = $derived(
    narrowing?.value.startsWith(TAG_PREFIX) ? narrowing.value.slice(TAG_PREFIX.length) : '',
  );
  /** Whether a team or a tag narrows the list. */
  let chosenNarrow = $derived(team !== '' || tag !== '');

  let teams = $derived(teamCatalog.current.state === 'found' ? teamCatalog.current.value : []);
  let teamsById = $derived(new Map(teams.map((entry) => [entry.id, entry])));
  let roleNames = $derived(
    new Map(
      (roleCatalog.current.state === 'found' ? roleCatalog.current.value : []).map((entry) => [
        entry.id,
        nameOf(entry),
      ]),
    ),
  );

  /**
   * @param entry an entry of the team or the role catalog
   * @returns its name in the user's language
   */
  function nameOf(entry: CatalogEntry): string {
    return entryName(entry.name, $currentLocale, entry.id);
  }

  /**
   * @param reference a catalog reference
   * @returns its id, or the reference itself when it has the form of none
   */
  function idOf(reference: string): string {
    return parseCatalogRef(reference)?.id ?? reference;
  }

  /**
   * @param entry a team
   * @returns the id of the team above it, or null for a team at the top
   */
  function parentOf(entry: CatalogEntry): string | null {
    return entry.parent ? idOf(entry.parent) : null;
  }

  /** The teams in the order of their hierarchy: each followed by the teams below it, siblings by name. */
  let teamOrder = $derived.by((): string[] => {
    const children = new Map<string | null, CatalogEntry[]>();
    for (const entry of teams) {
      const parent = parentOf(entry);
      const above = parent !== null && teamsById.has(parent) ? parent : null;
      children.set(above, [...(children.get(above) ?? []), entry]);
    }
    const order: string[] = [];
    const seen = new Set<string>();
    const visit = (parent: string | null) => {
      const below = [...(children.get(parent) ?? [])].sort((left, right) =>
        nameOf(left).localeCompare(nameOf(right)),
      );
      for (const entry of below) {
        if (seen.has(entry.id)) continue;
        seen.add(entry.id);
        order.push(entry.id);
        visit(entry.id);
      }
    };
    visit(null);
    // A team whose parents loop is reached from no top; it follows the others.
    for (const entry of teams) if (!seen.has(entry.id)) order.push(entry.id);
    return order;
  });
  let teamRank = $derived(new Map(teamOrder.map((id, index) => [id, index])));

  /**
   * @param id the id of a team
   * @returns the path of names from the top down to the team, "Platform › Payments"; the id for a team the catalog does
   * not know
   */
  function teamPath(id: string): string {
    const names: string[] = [];
    const seen = new Set<string>();
    let current: string | null = id;
    while (current !== null && !seen.has(current)) {
      seen.add(current);
      const entry = teamsById.get(current);
      names.unshift(entry ? nameOf(entry) : current);
      current = entry ? parentOf(entry) : null;
    }
    return names.reduce((path, name) => $t('form.person.team-path', { parent: path, team: name }));
  }

  /**
   * @param id the id of a team
   * @returns the team and every team below it
   */
  function teamAndBelow(id: string): Set<string> {
    const found = new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const entry of teams) {
        const parent = parentOf(entry);
        if (parent !== null && found.has(parent) && !found.has(entry.id)) {
          found.add(entry.id);
          grew = true;
        }
      }
    }
    return found;
  }

  let truncated = $derived(everyone.current.state === 'found' && everyone.current.value.truncated);
  /**
   * The server is asked only for a list it cut off, after the pause in the typing or at once for a chosen team or tag;
   * `team` goes as the id without its prefix, the tag as `tagAll` (rest-api.adoc, the row of
   * `GET /api/v1/directory/persons` and The Tag Filter).
   */
  const narrowed = useLookup(() =>
    truncated && (query !== '' || chosenNarrow)
      ? services.persons(
          query === '' ? undefined : query,
          team === '' ? undefined : idOf(team),
          tag === '' ? undefined : tag,
        )
      : null,
  );
  let asking = $derived(truncated && (query !== '' || chosenNarrow));

  /** The answer the options are taken from: the server's answer to the narrowed question, else the whole list. */
  let answer = $derived(
    asking && narrowed.current.state === 'found' ? narrowed.current : everyone.current,
  );
  let listed = $derived.by((): PersonSummary[] =>
    answer.state === 'found' ? answer.value.persons : [],
  );
  /** Whether that answer is itself cut off by the server: more people match than it lists. */
  let cutOff = $derived(answer.state === 'found' && answer.value.truncated);

  /** The teams the chosen team keeps, or null while none is chosen. */
  let kept = $derived(team === '' ? null : teamAndBelow(idOf(team)));

  /** One option per person and team: the person once under each team they belong to, the role in that team its detail. */
  interface PersonRow {
    person: PersonSummary;
    team: string | null;
    roles: string[];
  }

  let rows = $derived.by((): PersonRow[] => {
    const result: PersonRow[] = [];
    for (const person of listed) {
      if (person.state === 'former' || !personMatches(person, typed)) continue;
      if (tag !== '' && !(person.tags ?? []).includes(tag)) continue;
      const byTeam = new Map<string | null, string[]>();
      for (const membership of person.memberships) {
        const id = membership.team ? idOf(membership.team) : null;
        if (kept !== null && (id === null || !kept.has(id))) continue;
        byTeam.set(id, [...(byTeam.get(id) ?? []), membership.role]);
      }
      if (byTeam.size === 0 && kept === null) byTeam.set(null, []);
      for (const [id, roles] of byTeam) result.push({ person, team: id, roles });
    }
    const rank = (id: string | null) =>
      id === null ? Number.MAX_SAFE_INTEGER : (teamRank.get(id) ?? teamOrder.length);
    return result.sort(
      (left, right) =>
        rank(left.team) - rank(right.team) ||
        (left.team ?? '').localeCompare(right.team ?? '') ||
        personName(left.person).localeCompare(personName(right.person)),
    );
  });

  /**
   * @param row a person under a team
   * @returns the detail line of its option: the role in that team, and the mark of an entry no login has bound yet
   */
  function detailOf(row: PersonRow): string | undefined {
    const roles = row.roles.map((role) => roleNames.get(idOf(role)) ?? idOf(role)).join(', ');
    const detail = roles === '' ? '' : $t('form.person.role', { role: roles });
    if (row.person.state !== 'unbound') return detail === '' ? undefined : detail;
    return detail === ''
      ? $t('form.mark.unbound')
      : $t('form.person.option-marked', { option: detail, mark: $t('form.mark.unbound') });
  }

  /** The teams offered to narrow the list: with nothing typed and no team or tag chosen, every team not retired. */
  let teamOptions = $derived.by((): ComboboxOption[] => {
    if (typed !== '' || chosenNarrow) return [];
    return teamOrder
      .filter((id) => teamsById.get(id)?.retired !== true)
      .map((id) => ({
        value: `team:${id}`,
        label: teamPath(id),
        group: $t('form.person.group.teams'),
        kind: 'narrow' as const,
      }));
  });

  /**
   * The tags offered to narrow the list beside the teams: with nothing typed and no team or tag chosen, every tag not
   * retired of the tag catalogs that apply to persons, one group per catalog in declared order, each with its
   * descriptor. Nothing when the tag catalogs could not be read: the teams still narrow.
   */
  let tagOptions = $derived.by((): ComboboxOption[] => {
    if (typed !== '' || chosenNarrow || tagCatalogs.current.state !== 'found') return [];
    return tagCatalogs.current.value.flatMap((tagCatalog) =>
      tagCatalog.entries
        .filter((entry) => !entry.retired)
        .map((entry) => ({
          value: `${TAG_PREFIX}${tagCatalog.catalog.id}:${entry.id}`,
          label: nameOf(entry),
          group: $t('form.person.group.tags', {
            catalog: catalogTitle(tagCatalog.catalog, $currentLocale),
          }),
          descriptor: {
            icon: entry.icon ?? null,
            color: entry.color ?? null,
            description: localText(entry.description, $currentLocale),
          },
          kind: 'narrow' as const,
        })),
    );
  });

  let options = $derived.by((): ComboboxOption[] => [
    ...teamOptions,
    ...tagOptions,
    ...rows.map((row) => ({
      value: row.person.pseudonym,
      label: personName(row.person),
      group: row.team === null ? undefined : teamPath(row.team),
      detail: detailOf(row),
      initials: personInitials(row.person),
    })),
  ]);

  /** The number of persons offered, each counted once however many teams they stand under. */
  let count = $derived(new Set(rows.map((row) => row.person.pseudonym)).size);

  let held = $derived(value ?? '');
  /**
   * The person last chosen from the list, as the list answered it. A choice ends the narrowing, and a cut-off list may not
   * hold the person a narrowed answer offered: the chosen person stays known all the same, without a reading of its own.
   */
  let chosen = $state<PersonSummary | null>(null);
  let heldListed = $derived(
    listed.find((person) => person.pseudonym === held) ??
      (chosen !== null && chosen.pseudonym === held ? chosen : null),
  );
  const holder = useLookup(() =>
    held !== '' && heldListed === null ? services.person(held) : null,
  );
  /** The held person as far as it is known: from the list, else from its own reading. */
  let heldPerson = $derived(
    heldListed ?? (holder.current.state === 'found' ? holder.current.value : null),
  );

  /**
   * @param membership a membership of a former member
   * @returns the team and the role the entry held, in words
   */
  function membershipText(membership: Membership): string {
    return $t('form.person.membership', {
      team: teamPath(idOf(membership.team)),
      role: roleNames.get(idOf(membership.role)) ?? idOf(membership.role),
    });
  }

  /** How the held value is shown: never by its pseudonym (AUN-DP-5). */
  let heldEntries = $derived.by((): ComboboxHeld[] => {
    if (held === '') return [];
    if (heldPerson?.state === 'former') {
      const text = heldPerson.memberships.map(membershipText).join('; ');
      return [{ value: held, label: text === '' ? $t('form.mark.former') : text, mark: 'former' }];
    }
    if (heldPerson) return [{ value: held, label: personName(heldPerson) }];
    if (holder.current.state === 'missing') {
      return [{ value: held, label: $t('form.person.held-unknown'), mark: 'unknown' }];
    }
    if (holder.current.state === 'failed') {
      return [{ value: held, label: $t('form.person.held-unresolved') }];
    }
    return [{ value: held, label: $t('common.loading') }];
  });

  /** Whether the server could not narrow a cut-off list: the local filter of that list is no answer. */
  let searchFailed = $derived(asking && narrowed.current.state === 'failed');
  /** Whether the answer for the typed text and the chosen team is known: a cut-off list waits for the server. */
  let settled = $derived(
    everyone.current.state === 'found' &&
      query === typed &&
      !searchFailed &&
      (!asking || narrowed.current.state === 'found'),
  );
  /** Whether the list is known to hold nobody for the typed text or the chosen team. */
  let nobody = $derived(settled && (typed !== '' || chosenNarrow) && count === 0);

  /**
   * What the list holds for the typed text or the chosen team, once it is known: the count of the people offered, or
   * that nobody matches. Nothing while nothing is typed or chosen, while the typing goes on, while a cut-off list waits
   * for the server, or when the server could not narrow it.
   */
  let outcome = $derived.by((): string | null => {
    if ((typed === '' && !chosenNarrow) || !settled) return null;
    return nobody ? $t('form.person.none') : $t('form.person.count', { count });
  });

  /** Whether the typing goes on: a text is typed and the pause after it has not yet come. */
  let pausing = $derived(typed !== '' && query !== typed);

  // The outcome is said politely once, not again for the same words while the search goes on: a pause in the typing is
  // no new search. Once there is no outcome for another reason (the text cleared, the server asked again or not
  // reachable), the next one is a new answer and is said, even with the same words as the last.
  let said: string | null = null;
  $effect(() => {
    const next = outcome;
    if (next === null) {
      if (!pausing) said = null;
      return;
    }
    if (next === said) return;
    said = next;
    announce(next);
  });
</script>

<Combobox
  {label}
  {options}
  value={held}
  held={heldEntries}
  bind:text
  bind:narrowing
  {error}
  {mark}
  {hint}
  onchange={(next) => {
    // A person chosen within a team ends the narrowing: the field holds the person, not the search that found them. The
    // person is kept as the answer offered them, so the held value stays resolved once the list is no longer narrowed.
    if (next !== '') {
      chosen = listed.find((person) => person.pseudonym === next) ?? null;
      narrowing = null;
    }
    onchange(next === '' ? undefined : next);
  }}
  {testId}
>
  {#snippet after()}
    {#if everyone.current.state === 'failed' || searchFailed}
      <p class="picker__note">{$t('form.picker.unavailable')}</p>
    {:else if nobody}
      <p class="picker__note">{$t('form.person.none')}</p>
    {:else if cutOff}
      <p class="picker__note">{$t('form.person.truncated')}</p>
    {/if}
    {#if heldPerson?.state === 'unbound'}
      <StatusLabel tone="neutral" label={$t('form.mark.unbound')} />
    {/if}
  {/snippet}
</Combobox>

<style>
  .picker__note {
    margin: 0;
    color: var(--color-text-muted);
  }
</style>
