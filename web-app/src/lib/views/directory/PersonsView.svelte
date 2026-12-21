<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
  import CatalogLabel from '../../components/CatalogLabel.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import GridTable from '../../components/GridTable.svelte';
  import Notice from '../../components/Notice.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import TextField from '../../components/TextField.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError, type FieldError } from '../../api/errors';
  import { focusAfter } from '../../focus';
  import type {
    CatalogEntry,
    Membership,
    PersonDraft,
    PersonList,
    PersonSummary,
  } from '../../api/types';
  import { canAdminister } from '../../catalogs/catalogs';
  import {
    emptyTagFilter,
    errorKeysByPointer,
    filterOutcome,
    hasName,
    loadPersonTagCatalogs,
    loadTeamsAndRoles,
    MAX_PERSONS_PER_REQUEST,
    membershipsComplete,
    membershipText,
    nameKey,
    namesOf,
    narrowPersons,
    orderTags,
    PERSONS_ADDRESS,
    personMatchesTags,
    personStateKey,
    tagCatalogOf,
    tagErrors,
    tagFilterErrors,
    tagFilterParameters,
    tagFilterSet,
    type TagCatalog,
    type TagFilter as TagFilterState,
    type TagFilterField,
  } from '../../directory/directory';
  import { currentLocale, t } from '../../i18n';
  import { announce } from '../../shell/announcer.svelte';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import DashboardPage from '../../templates/DashboardPage.svelte';
  import MembershipsEditor from './MembershipsEditor.svelte';
  import TagFilter from './TagFilter.svelte';
  import TagsEditor from './TagsEditor.svelte';

  /**
   * The person directory (UC-CAT-4, UC-CAT-5, `/directory/persons`): the table of the persons with their team, their
   * role, their tags as labels with icon, colour and description, and their state, a search by name and a filter by tags
   * (all of, any of, none of; rest-api.adoc, The Tag Filter, PROVISIONAL), whose outcome is announced once the server
   * answered and whose refusal is shown at its field, never as an empty table, the entry of several persons at once before they ever log in, each with
   * their tags (one field per tag catalog that applies to persons), and the erasure behind a confirmation that says it
   * cannot be undone. Every user with a right reads the table; adding and
   * erasing need `administer-catalogs` (the page says so once and offers no act). Neither needs a step-up.
   *
   * A person directory of the organisation's own source answers `MANAGED_BY_SOURCE`; the page then says that persons are
   * kept there and that nothing was changed here.
   */

  /** The pause after the last typed letter before the server is asked. */
  const SEARCH_DELAY_MS = 300;

  /** One person being entered. */
  interface Row {
    key: number;
    name: string;
    memberships: Membership[];
    /** The tag references of the person. */
    tags: string[];
  }

  let nextKey = 0;
  const blank = (): Row => ({
    key: nextKey++,
    name: '',
    memberships: [{ team: '', role: '' }],
    tags: [],
  });

  let administer = $derived(canAdminister($session));
  let list = $state<PersonList | null>(null);
  let teams = $state<CatalogEntry[]>([]);
  let roles = $state<CatalogEntry[]>([]);
  /** The refusal of an act (adding, erasing): a read that succeeds later does not take it away. */
  let failure = $state<string | null>(null);
  /** The table could not be read; kept apart from `failure`, so that each is cleared only by what it belongs to. */
  let readFailure = $state<string | null>(null);
  /** The teams and roles could not be read: the entry of persons cannot be completed. Kept apart from `failure` and `readFailure`, which a read clears. */
  let catalogFailure = $state<string | null>(null);
  /** The tag catalogs that apply to persons; `null` while not read, or when they could not be read (no tag fields then). */
  let tagCatalogs = $state.raw<TagCatalog[] | null>(null);
  /** The tag catalogs could not be read: the persons are entered without tags, and the page says so. */
  let tagFailure = $state<string | null>(null);
  let typed = $state('');
  let query = $state('');
  /** The tag filter of the table. */
  let filter = $state<TagFilterState>(emptyTagFilter());
  /** The server's refusals of the tag filter, by field; the table is not shown while the filter is refused. */
  let filterErrors = $state<Partial<Record<TagFilterField, string>>>({});
  let filterRefused = $state(false);
  /** The directory is kept in the organisation's own source: nothing was changed here. */
  let managed = $state(false);
  /** The confirmation of the last act (erased, added): it stays visible, and the announcer says it once. */
  let confirmation = $state('');

  let rows = $state<Row[]>([blank()]);
  /** The server's field errors of the last entry, by the key of the row and the pointer inside it. */
  let rowErrors = $state<Record<string, string>>({});
  /** The server's refusals of the tags of the last entry, by the key of the row and then by catalog. */
  let rowTagErrors = $state<Record<number, Record<string, string>>>({});
  let showMissing = $state(false);
  let adding = $state(false);

  let target = $state<(PersonSummary & { name: string }) | null>(null);
  let confirming = $state(false);
  let erasing = $state(false);
  /** The section of the table and the form of the entry: where the focus goes after an act removed its own control. */
  let tableSection: HTMLElement | undefined = $state();
  let addForm: HTMLFormElement | undefined = $state();
  /** The heading of the table: the last place for the focus after an erasure, when no row and no search is left. */
  let tableHeading: HTMLElement | undefined = $state();

  let teamNames = $derived(namesOf(teams, $currentLocale));
  let roleNames = $derived(namesOf(roles, $currentLocale));
  let filtering = $derived(tagFilterSet(filter));
  /** The persons the table lists: the server's answer, narrowed at once by the typed text and the tags meanwhile. */
  let shown = $derived(
    list
      ? narrowPersons(list.persons, typed).filter((person) => personMatchesTags(person, filter))
      : [],
  );
  /** The tag catalogs whose tags the table shows and filters by; none while not read or when none applies to persons. */
  let tagged = $derived(tagCatalogs !== null && tagCatalogs.length > 0 ? tagCatalogs : null);
  let known = $derived(new Set((list?.persons ?? []).filter(hasName).map((p) => nameKey(p.name))));
  /** A row counts when something was typed or picked in it. */
  const filled = (row: Row): boolean =>
    row.name.trim() !== '' ||
    row.memberships.some((m) => m.team !== '' || m.role !== '') ||
    row.tags.length > 0;
  let entered = $derived(rows.filter(filled));
  /** Whether the table is the last word: no search, nothing listed. */
  let empty = $derived(
    list !== null && list.persons.length === 0 && query === '' && typed === '' && !filtering,
  );

  onMount(() => {
    breadcrumb.set([{ label: $t('directory.persons.title'), href: PERSONS_ADDRESS }]);
    void loadTeamsAndRoles().then(
      (lists) => {
        teams = lists.teams;
        roles = lists.roles;
      },
      (error: unknown) => (catalogFailure = errorMessageKey(error)),
    );
    void loadPersonTagCatalogs().then(
      (catalogs) => (tagCatalogs = catalogs),
      (error: unknown) => (tagFailure = errorMessageKey(error)),
    );
    return () => breadcrumb.set([]);
  });

  // The search asks the server once the typing pauses; the table narrows by the typed text at once meanwhile.
  $effect(() => {
    const text = typed.trim();
    const timer = setTimeout(() => (query = text), text === '' ? 0 : SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  /** The number of the latest read; the answer of an older one is dropped. */
  let latest = 0;

  /**
   * Reads the table, by the search text and the tag filter. A refusal of the filter is placed at its fields and the
   * table is not shown meanwhile: a refused filter is never read as an empty list.
   *
   * @param text the search text; empty for every person
   * @param tags the tag filter
   * @param tell whether the outcome of the search and the filter is announced once the answer is applied (the count of
   *   the persons listed, or that nobody matches); not after an act, whose own confirmation is said
   * @returns whether the answer was applied: `true` when the list was replaced and the read failure cleared, `false`
   *   when the read failed (the previous list stays) or a newer read took its place
   */
  async function read(text: string, tags: TagFilterState, tell = false): Promise<boolean> {
    const number = ++latest;
    try {
      const answer = await apiClient.listPersons({
        query: text === '' ? undefined : text,
        ...tagFilterParameters(tags),
      });
      if (number !== latest) return false;
      list = answer;
      readFailure = null;
      filterErrors = {};
      filterRefused = false;
      const outcome = tell ? filterOutcome(text !== '', tags, answer.persons.length) : null;
      if (outcome) announce($t(outcome.key, { count: outcome.count }));
      return true;
    } catch (error) {
      if (number !== latest) return false;
      const refusals = isApiError(error) && error.outcome === 'VALIDATION' ? error.errors : [];
      const placed = tagFilterErrors(refusals);
      if (Object.keys(placed).length > 0) {
        filterErrors = placed;
        filterRefused = true;
        readFailure = null;
      } else {
        // A failure that refuses no tag says nothing of a refusal of an earlier request: the filter may have changed.
        filterErrors = {};
        filterRefused = false;
        readFailure = errorMessageKey(error);
      }
      return false;
    }
  }

  // The table is read again for every search the typing settled on and for every change of the tag filter.
  $effect(() => {
    const text = query;
    const tags = $state.snapshot(filter);
    untrack(() => void read(text, tags, true));
  });

  /**
   * @param person a person of the table
   * @returns the lines of their memberships, `Payments, Developer`
   */
  function places(person: PersonSummary): string[] {
    return person.memberships.map((membership) =>
      membershipText(membership, teamNames, roleNames, (team, role) =>
        $t('directory.membership.text', { team, role }),
      ),
    );
  }

  /**
   * @param person a person of the table
   * @param catalogs the tag catalogs that apply to persons
   * @returns the person's tags in the order of their labels, each with the entry it names; `null` for a tag the catalogs
   *   do not list, which is shown by its id
   */
  function tagsOf(
    person: PersonSummary,
    catalogs: TagCatalog[],
  ): { tag: string; id: string; entry: CatalogEntry | null }[] {
    return orderTags(person.tags ?? [], catalogs).map((tag) => {
      const id = tag.slice(tag.indexOf(':') + 1);
      const entry =
        catalogs
          .find((candidate) => candidate.catalog.id === tagCatalogOf(tag))
          ?.entries.find((candidate) => candidate.id === id) ?? null;
      return { tag, id, entry };
    });
  }

  /**
   * Shows the confirmation of an act and has the announcer say it: the end state, once.
   *
   * @param text the confirmation
   */
  function tellDone(text: string) {
    confirmation = text;
    announce(text);
  }

  function ask(person: PersonSummary) {
    if (!hasName(person)) return;
    target = person;
    confirming = true;
  }

  async function erase() {
    const person = target;
    confirming = false;
    if (!person || erasing) return;
    erasing = true;
    failure = null;
    managed = false;
    confirmation = '';
    const position = shown.findIndex((shownPerson) => shownPerson.pseudonym === person.pseudonym);
    try {
      await apiClient.erasePerson(person.pseudonym);
      tellDone($t('directory.persons.erased', { name: person.name }));
      const refreshed = await read(query, $state.snapshot(filter));
      focusAfterErasure(position, refreshed);
    } catch (error) {
      if (isApiError(error) && error.outcome === 'MANAGED_BY_SOURCE') {
        managed = true;
      } else if (isApiError(error) && error.outcome === 'NOT_FOUND') {
        // Erased by someone else meanwhile: the table is read again and no longer shows the person; a failed read
        // keeps its own notice beside this one.
        const refreshed = await read(query, $state.snapshot(filter));
        failure = 'directory.persons.gone';
        focusAfterErasure(position, refreshed);
      } else {
        failure = errorMessageKey(error);
      }
    } finally {
      erasing = false;
      target = null;
    }
  }

  /**
   * @param container where to look
   * @param testId the test id of the element
   * @returns the element of that test id in the container, if it stands there
   */
  function byTestId(container: HTMLElement | undefined, testId: string): HTMLElement | undefined {
    return [...(container?.querySelectorAll<HTMLElement>('[data-testid]') ?? [])].find(
      (element) => element.dataset.testid === testId,
    );
  }

  /**
   * The erased person's row is gone with its act: the act of the row now in its place takes the focus, else the act of
   * the row before it, else the search of the table, else the heading of the table, which stands also when the last
   * person was erased and the table and its search are gone. When the table could not be read again, it still shows the
   * erased person in their place, so no row is a candidate: the search of the table takes the focus, else its heading.
   *
   * @param position the place the erased person had in the table
   * @param refreshed whether the table was read again after the erasure and the new list applied
   */
  function focusAfterErasure(position: number, refreshed: boolean) {
    void focusAfter(
      [
        () => {
          if (!refreshed) return undefined;
          const next = position < 0 ? undefined : (shown[position] ?? shown[position - 1]);
          return next ? byTestId(tableSection, `erase-${next.pseudonym}`) : undefined;
        },
        () => byTestId(tableSection, 'persons-search'),
      ],
      () => tableHeading,
    );
  }

  /**
   * Splits the errors of the server into the rows they belong to.
   *
   * @param errors the field errors of the entry
   * @param sent the key of the row each person of the request came from, by position in the request
   * @returns the catalogue key of the text of each error, by the key of the row and the place in it (`1/name`); the key
   *   of a row does not move when a row before it is removed, so the error stays with the person it was said of
   */
  function placeErrors(errors: FieldError[], sent: number[]): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [pointer, key] of Object.entries(errorKeysByPointer(errors))) {
      const match = /^\/persons\/(\d+)(\/.+)$/.exec(pointer);
      if (match) result[`${sent[Number(match[1])]}${match[2]}`] = key;
    }
    return result;
  }

  async function add() {
    if (adding || !administer || entered.length === 0) return;
    if (entered.some((row) => row.name.trim() === '' || !membershipsComplete(row.memberships))) {
      showMissing = true;
      return;
    }
    adding = true;
    failure = null;
    managed = false;
    confirmation = '';
    rowErrors = {};
    rowTagErrors = {};
    const sent = entered.map((row) => row.key);
    // The tags are sent only when their fields stand; a person without tags sends none.
    const persons: PersonDraft[] = entered.map((row) => ({
      name: row.name.trim(),
      memberships: $state.snapshot(row.memberships),
      ...(tagCatalogs === null || row.tags.length === 0 ? {} : { tags: [...row.tags] }),
    }));
    // What was sent, to take out of the form afterwards only the rows that are still as they were sent.
    const sentText = new Map(entered.map((row) => [row.key, rowText(row)]));
    try {
      const answer = await apiClient.createPersons(persons);
      tellDone($t('directory.persons.added', { count: answer.persons.length }));
      // A row typed or changed while the request waited is not sent and stays.
      const rest = rows.filter((row) => sentText.get(row.key) !== rowText(row));
      rows = rest.length === 0 ? [blank()] : rest;
      showMissing = false;
      await read(query, $state.snapshot(filter));
    } catch (error) {
      if (isApiError(error) && error.outcome === 'VALIDATION') {
        const refusals = error.errors;
        rowErrors = placeErrors(refusals, sent);
        rowTagErrors = Object.fromEntries(
          persons.map((person, position) => [
            sent[position],
            tagErrors(refusals, `/persons/${position}/tags`, person.tags ?? []),
          ]),
        );
      }
      if (isApiError(error) && error.outcome === 'MANAGED_BY_SOURCE') managed = true;
      else failure = errorMessageKey(error);
    } finally {
      adding = false;
    }
  }

  /**
   * @param row a row being entered
   * @returns what is typed and picked in it, to tell whether it changed; the tags are a set, so their order is left out
   */
  const rowText = (row: Row): string =>
    JSON.stringify([
      row.name.trim(),
      $state.snapshot(row.memberships),
      [...$state.snapshot(row.tags)].sort(),
    ]);

  function addRow() {
    rows = [...rows, blank()];
  }

  /** Drops the errors of the memberships of a row: they were said of places that moved. */
  function forgetMembershipErrors(key: number) {
    rowErrors = Object.fromEntries(
      Object.entries(rowErrors).filter(([place]) => !place.startsWith(`${key}/memberships/`)),
    );
  }

  /**
   * Removes a person being entered. Its act goes with it: the row before takes the focus (its own act, else its name),
   * else "Add another person".
   */
  function removeRow(key: number) {
    const index = rows.findIndex((row) => row.key === key);
    rows = rows.length === 1 ? [blank()] : rows.filter((row) => row.key !== key);
    const previous = index - 1;
    void focusAfter(
      [
        () => (previous < 0 ? undefined : byTestId(addForm, `person-row-${previous}-remove`)),
        () => (previous < 0 ? undefined : byTestId(addForm, `person-row-${previous}-name`)),
      ],
      () => byTestId(addForm, 'persons-add-row'),
    );
  }

  /**
   * @param row a row being entered
   * @returns the catalogue key of the error of its name: the server's, or that it is empty after the entry was tried
   */
  function nameError(row: Row): string | null {
    const server = rowErrors[`${row.key}/name`];
    if (server) return server;
    return showMissing && filled(row) && row.name.trim() === '' ? 'form.error.required' : null;
  }

  /**
   * @param row a row being entered
   * @param at the position of the membership
   * @param field its field
   * @returns the catalogue key of the error of the field: the server's, or that it is empty after the entry was tried
   */
  function membershipError(row: Row, at: number, field: 'team' | 'role'): string | null {
    const server = rowErrors[`${row.key}/memberships/${at}/${field}`];
    if (server) return server;
    return showMissing && filled(row) && row.memberships[at]?.[field] === ''
      ? 'form.error.required'
      : null;
  }
</script>

<DashboardPage
  title={$t('directory.persons.title')}
  intro={$t('directory.persons.intro')}
  testId="persons-view"
>
  <div class="persons__notices">
    {#if failure}
      <Notice tone="danger" title={$t(failure)} live />
    {/if}
    {#if readFailure && readFailure !== failure}
      <Notice tone="danger" title={$t(readFailure)} live />
    {/if}
    {#if catalogFailure}
      <Notice tone="danger" title={$t(catalogFailure)} live />
    {/if}
    {#if tagFailure}
      <div data-testid="persons-tags-failed">
        <Notice
          tone="attention"
          title={$t(
            administer ? 'directory.persons.add.tags-failed' : 'directory.persons.tags-failed',
          )}
          body={$t(tagFailure)}
          live
        />
      </div>
    {/if}
    {#if filterRefused}
      <div data-testid="persons-filter-refused">
        <Notice tone="danger" title={$t('directory.persons.filter.refused')} live />
      </div>
    {/if}
    {#if managed}
      <div data-testid="managed-notice">
        <Notice
          tone="attention"
          title={$t('directory.managed.title')}
          body={$t('directory.managed.body')}
          live
        />
      </div>
    {/if}
    {#if !administer}
      <div data-testid="persons-read-only">
        <Notice tone="info" title={$t('directory.persons.read-only')} />
      </div>
    {/if}
  </div>
  {#if confirmation}
    <p class="persons__done" data-testid="persons-done">{confirmation}</p>
  {/if}

  <section class="persons__section" aria-labelledby="persons-table-title" bind:this={tableSection}>
    <h2
      id="persons-table-title"
      class="sr-only"
      tabindex="-1"
      bind:this={tableHeading}
      data-testid="persons-table-title"
    >
      {$t('directory.persons.table')}
    </h2>
    {#if list === null}
      {#if !failure && !readFailure}<p class="persons__muted">{$t('common.loading')}</p>{/if}
    {:else}
      {#if !empty}
        <div class="persons__search">
          <TextField
            label={$t('directory.persons.search')}
            bind:value={typed}
            testId="persons-search"
          />
        </div>
        {#if tagged}
          <TagFilter
            catalogs={tagged}
            bind:filter
            errors={filterErrors}
            testId="persons-filter"
          />
        {/if}
      {/if}
      {#if list.truncated && !filterRefused}
        <div data-testid="persons-truncated">
          <Notice
            tone="info"
            title={$t('directory.persons.truncated', { count: list.persons.length })}
          />
        </div>
      {/if}
      {#if filterRefused}
        <!-- The refusal stands in the notices and at its field: the table of an earlier filter is not shown under it. -->
      {:else if empty}
        <EmptyState
          icon="state.person"
          title={$t('directory.persons.empty.title')}
          body={administer
            ? $t('directory.persons.empty.admin')
            : $t('directory.persons.empty.read')}
        />
      {:else if shown.length === 0}
        <EmptyState
          icon="state.na"
          title={$t('directory.persons.none-match.title')}
          body={$t(
            filtering ? 'directory.persons.none-match.filter' : 'directory.persons.none-match.body',
          )}
        />
      {:else}
        <GridTable
          caption={$t('directory.persons.table')}
          heads={[
            $t('directory.persons.col.name'),
            $t('directory.persons.col.places'),
            ...(tagged ? [$t('directory.persons.col.tags')] : []),
            $t('directory.persons.col.state'),
            ...(administer ? [$t('directory.persons.col.act')] : []),
          ]}
          testId="persons-table"
        >
          {#each shown as person (person.pseudonym)}
            <tr data-testid="person-{person.pseudonym}">
              <th scope="row">{person.name ?? $t('form.mark.former')}</th>
              <td data-label={$t('directory.persons.col.places')}>
                <ul class="persons__places">
                  {#each places(person) as place, position (position)}
                    <li>{place}</li>
                  {/each}
                </ul>
              </td>
              {#if tagged}
                {@const labels = tagsOf(person, tagged)}
                <td
                  data-label={$t('directory.persons.col.tags')}
                  data-testid="person-{person.pseudonym}-tags"
                >
                  {#if labels.length === 0}
                    <span class="persons__muted">{$t('directory.persons.tags.none')}</span>
                  {:else}
                    <ul class="persons__tags">
                      {#each labels as label (label.tag)}
                        <li>
                          <CatalogLabel
                            name={label.entry?.name}
                            id={label.id}
                            description={label.entry?.description ?? null}
                            icon={label.entry?.icon ?? null}
                            color={label.entry?.color ?? null}
                            retired={label.entry?.retired === true}
                            testId="person-{person.pseudonym}-tag-{label.tag}"
                          />
                        </li>
                      {/each}
                    </ul>
                  {/if}
                </td>
              {/if}
              <td data-label={$t('directory.persons.col.state')}>
                <StatusLabel tone="neutral" label={$t(personStateKey(person.state))} />
              </td>
              {#if administer}
                <td data-label={$t('directory.persons.col.act')}>
                  <Button
                    variant="ghost"
                    icon="act.close"
                    disabledReason={hasName(person) ? null : $t('directory.persons.erase.former')}
                    aria-label={$t('directory.persons.erase.named', { name: person.name ?? '' })}
                    onclick={() => ask(person)}
                    data-testid="erase-{person.pseudonym}"
                  >
                    {$t('directory.persons.erase')}
                  </Button>
                </td>
              {/if}
            </tr>
          {/each}
        </GridTable>
      {/if}
    {/if}
  </section>

  {#if administer}
    <section class="persons__section" aria-labelledby="persons-add-title" data-testid="persons-add">
      <h2 id="persons-add-title" class="persons__heading">{$t('directory.persons.add.title')}</h2>
      <p class="persons__muted">{$t('directory.persons.add.lede')}</p>
      <form
        class="persons__form"
        bind:this={addForm}
        onsubmit={(event) => {
          event.preventDefault();
          void add();
        }}
        novalidate
      >
        {#each rows as row, index (row.key)}
          {@const nameFailure = nameError(row)}
          <fieldset class="person" data-testid="person-row-{index}">
            <legend class={rows.length > 1 ? 'person__legend' : 'sr-only'}>
              {$t('directory.persons.add.person', { n: index + 1 })}
            </legend>
            <TextField
              label={$t('directory.persons.add.name')}
              bind:value={row.name}
              required
              error={nameFailure ? $t(nameFailure) : null}
              testId="person-row-{index}-name"
            >
              {#snippet after()}
                {#if row.name.trim() !== '' && known.has(nameKey(row.name))}
                  <StatusLabel
                    tone="neutral"
                    label={$t('directory.persons.add.same-name')}
                    wrap
                    testId="person-row-{index}-same-name"
                  />
                {/if}
              {/snippet}
            </TextField>
            <MembershipsEditor
              bind:memberships={row.memberships}
              {teams}
              {roles}
              errorFor={(at, field) => membershipError(row, at, field)}
              onremove={() => forgetMembershipErrors(row.key)}
              testId="person-row-{index}-membership"
            />
            {#if tagCatalogs && tagCatalogs.length > 0}
              <TagsEditor
                bind:tags={row.tags}
                catalogs={tagCatalogs}
                errors={rowTagErrors[row.key] ?? {}}
                testId="person-row-{index}-tags"
              />
            {/if}
            <!-- The only row, while nothing is typed in it, has nothing to remove: the act is not offered then. -->
            {#if rows.length > 1 || filled(row)}
              <div class="person__act">
                <Button
                  variant="ghost"
                  icon="act.close"
                  onclick={() => removeRow(row.key)}
                  data-testid="person-row-{index}-remove"
                >
                  {$t('directory.persons.add.remove')}
                </Button>
              </div>
            {/if}
          </fieldset>
        {/each}
        <div class="persons__acts">
          <Button
            disabledReason={rows.length >= MAX_PERSONS_PER_REQUEST
              ? $t('directory.persons.add.limit', { count: MAX_PERSONS_PER_REQUEST })
              : null}
            reasonAlign="start"
            onclick={addRow}
            data-testid="persons-add-row"
          >
            {$t('directory.persons.add.another')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            busy={adding}
            disabledReason={entered.length === 0 ? $t('directory.persons.add.nothing') : null}
            reasonAlign="start"
            data-testid="persons-submit"
          >
            {$t('directory.persons.add.submit', { count: entered.length })}
          </Button>
        </div>
      </form>
    </section>
  {/if}
</DashboardPage>

{#if administer}
  <Dialog
    bind:open={confirming}
    title={$t('directory.persons.erase.title', { name: target?.name ?? '' })}
    closeLabel={$t('common.close')}
    onclose={() => {
      if (!erasing) target = null;
    }}
  >
    <p>{$t('directory.persons.erase.body')}</p>
    <div class="dialog__acts">
      <Button onclick={() => (confirming = false)} data-testid="erase-cancel">
        {$t('common.cancel')}
      </Button>
      <Button variant="danger" onclick={() => void erase()} data-testid="erase-confirm">
        {$t('directory.persons.erase')}
      </Button>
    </div>
  </Dialog>
{/if}

<style>
  .persons__section {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    max-inline-size: 64rem;
  }

  /* The notices stand in the width of the page's sections, not of the whole column. */
  .persons__notices {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    max-inline-size: 64rem;
  }

  .persons__notices:empty {
    display: none;
  }

  .persons__heading {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .persons__muted {
    max-inline-size: var(--measure);
    color: var(--color-text-muted);
  }

  .persons__done {
    color: var(--color-text-secondary);
  }

  .persons__search {
    max-inline-size: 24rem;
  }
  .persons__places {
    list-style: none;
    padding: 0;
  }

  .persons__tags {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    list-style: none;
    padding: 0;
  }

  .persons__form {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
  }

  .person {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    min-inline-size: 0;
    padding: 0 0 var(--space-6);
    border: none;
    border-block-end: 1px solid var(--color-border);
  }

  .person__legend {
    padding: 0;
    margin-block-end: var(--space-3);
    font-weight: var(--weight-medium);
    color: var(--color-text-secondary);
  }

  .person__act {
    display: flex;
    align-items: flex-start;
  }

  .persons__acts {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .dialog__acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-block-start: var(--space-5);
  }
</style>
