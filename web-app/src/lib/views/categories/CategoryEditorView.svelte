<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
  import Disclosure from '../../components/Disclosure.svelte';
  import GridTable from '../../components/GridTable.svelte';
  import HistoryList, { type HistoryEntry } from '../../components/HistoryList.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import SaveState, { type SaveStateKind } from '../../components/SaveState.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import { apiClient } from '../../api/client';
  import { isApiError, readFailureKey } from '../../api/errors';
  import {
    CATEGORY_EVENTS,
    type ActiveVersion,
    type DefinitionFile,
    type JsonObject,
  } from '../../api/types';
  import { DefinitionEditor } from '../../categories/editor.svelte';
  import {
    activateAddress,
    currentFile,
    editAddress,
    fileWords,
    isChangeable,
    parseSchema,
    previewKind,
    versionOfSummary,
  } from '../../categories/model';
  import { countProblems, problemLines, problemsOf } from '../../categories/problems';
  import { parseProperties } from '../../categories/properties';
  import { categoryName, kindName } from '../../documents/categories';
  import LeaveGuard from '../../documents/LeaveGuard.svelte';
  import SchemaForm from '../../forms/SchemaForm.svelte';
  import { createFormServices, provideFormServices } from '../../forms/services';
  import { formatDateTime, formatList } from '../../format';
  import { currentLocale, hasMessage, messagesStore, t } from '../../i18n';
  import { breadcrumb } from '../../stores/breadcrumb';
  import DashboardPage from '../../templates/DashboardPage.svelte';
  import NotFoundView from '../NotFoundView.svelte';
  import FileEditor from './FileEditor.svelte';
  import FileList, { type FileEntry } from './FileList.svelte';
  import NewCategoryDialog from './NewCategoryDialog.svelte';
  import OutputPreview from './OutputPreview.svelte';

  /**
   * The definition of a category and its editor (UC-KND-2, UC-KND-3; `/categories/{category}/edit`): the document types and
   * the files of the category as text, each with the problems of the check at its line, the form the typed fields make
   * with sample data that is never saved, and the output the typed template makes of that data. A delivered category, which
   * can be read and copied but never changed, shows the same files read-only.
   *
   * The draft is the person's own and is kept with every check, after a second of rest and on *Keep and check* (decided
   * provisionally, point 107); the page has no act that discards it. What the person typed and the server has not kept yet
   * is asked about before the page is left. The way on is the review of the activation (`/categories/{category}/activate`).
   */
  interface Props {
    /** The values of the address: `category`. */
    params: Record<string, string>;
    /** The admitted query of the address: `file`, the path of the file shown. */
    query?: Record<string, string>;
    /** Opens an address inside the app. */
    onnavigate: (href: string, options?: { replace?: boolean }) => void;
  }

  let { params, query = {}, onnavigate }: Props = $props();

  const id = untrack(() => params.category);
  const editor = new DefinitionEditor(id);
  // One reading of references for the whole form: the catalogs and persons its fields offer are asked once.
  provideFormServices(createFormServices());

  /** The address names a category that does not exist, or one the user may not see. */
  let missing = $state(false);
  let failure = $state<string | null>(null);
  /** Another administrator activated a new version while this page was open. */
  let activatedMeanwhile = $state<ActiveVersion | null>(null);
  let copying = $state(false);
  /** The commit of the active version the page started from. */
  let knownCommit: string | null = null;

  let definition = $derived(editor.definition);
  let changeable = $derived(definition ? isChangeable(definition) : false);

  /** The texts the draft has typed: the form and the names of the editor read these before the catalogue. */
  let typedMessages = $derived.by(() => {
    const files = definition?.files.filter((file) => file.type === 'messages') ?? [];
    const own = files.find((file) => file.language === $currentLocale) ?? files[0];
    return own ? parseProperties(editor.texts[own.path] ?? own.content) : {};
  });
  let words = $derived({ ...$messagesStore, ...typedMessages });

  let file = $derived(definition ? currentFile(definition.files, query.file) : null);
  let counts = $derived(countProblems(editor.problems));
  const languageName = (code: string) =>
    hasMessage(`definition.language.${code}`) ? $t(`definition.language.${code}`) : code;

  /** The words of a file: what it is for, never its format. The names of the document types are those of the draft. */
  function titleOf(candidate: DefinitionFile): string {
    const named = fileWords(candidate, (kind) => kindName(words, id, kind), languageName);
    return $t(named.key, named.params);
  }

  let entries: FileEntry[] = $derived(
    (definition?.files ?? []).map((candidate) => ({
      path: candidate.path,
      label: titleOf(candidate),
      errors: editor.problems.filter(
        (problem) => problem.file === candidate.path && problem.severity === 'error',
      ).length,
    })),
  );

  let kindId = $derived(definition ? previewKind(definition, file) : null);
  let schemaFile = $derived(
    definition?.files.find((candidate) => candidate.type === 'schema' && candidate.kind === kindId),
  );
  let schema = $derived(schemaFile ? parseSchema(editor.texts[schemaFile.path]) : null);
  /**
   * The sample data of the form of the document type shown: typed into the form, never saved. Another document type is
   * another form, so the sample starts empty again with it.
   */
  let sample: JsonObject = $derived.by(() => {
    void kindId;
    return {};
  });

  function addressOf(path: string): string {
    const first = definition?.files[0]?.path;
    return editAddress(id, path === first ? null : path);
  }

  let history: HistoryEntry[] = $derived(
    (definition?.history ?? []).map((entry) => {
      const version = versionOfSummary(entry.summary);
      return {
        key: entry.commit,
        who: entry.by.name,
        what: version === null ? entry.summary : $t('definition.history.activated', { version }),
        when: formatDateTime(entry.at, $currentLocale),
        datetime: entry.at,
      };
    }),
  );

  let saveKind: SaveStateKind = $derived.by(() => {
    if (!changeable) return 'read-only';
    switch (editor.phase) {
      case 'changed':
        return 'changed';
      case 'keeping':
        return 'drafting';
      case 'kept':
        return 'draft';
      case 'failed':
        return 'failed';
      default:
        return 'clean';
    }
  });
  let saveLabel = $derived.by(() => {
    if (!changeable) return $t('definition.save.read-only');
    switch (editor.phase) {
      case 'changed':
        return $t('save.changed');
      case 'keeping':
        return $t('save.drafting');
      case 'kept':
        return $t('definition.save.kept', {
          time: formatDateTime(editor.keptAt ?? '', $currentLocale),
        });
      case 'failed':
        return $t(editor.failure ?? 'error.unexpected');
      default:
        return $t('definition.save.clean');
    }
  });

  /** Why the review of the activation cannot be taken now; `null` when it can. */
  let reviewBlocked = $derived.by(() => {
    if (counts.errors > 0) return $t('definition.act.fix-first', { count: counts.errors });
    if (!definition?.draft && editor.keptAt === null) return $t('definition.act.nothing');
    return null;
  });

  async function read() {
    try {
      const read = await apiClient.getDefinition(id);
      editor.load(read);
      knownCommit = read.active?.commit ?? null;
    } catch (error) {
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'FORBIDDEN')) {
        missing = true;
      } else {
        failure = readFailureKey(error, 'page');
      }
    }
  }

  async function reviewMeanwhile() {
    try {
      const read = await apiClient.getDefinition(id);
      editor.refresh(read);
      if (read.active && read.active.commit !== knownCommit) activatedMeanwhile = read.active;
    } catch {
      // The page keeps what it has; the next event or the next visit reads again.
    }
  }

  onMount(() => {
    void read();
    const stop = apiClient.subscribeEvents((event, data) => {
      if (!(CATEGORY_EVENTS as readonly string[]).includes(event)) return;
      const named = data as { category?: string } | null;
      if (event === 'category-activated' && named?.category !== id) return;
      void reviewMeanwhile();
    });
    return stop;
  });

  onDestroy(() => {
    editor.dispose();
    breadcrumb.set([]);
  });

  $effect(() => {
    breadcrumb.set(
      missing || !definition ? [] : [{ label: categoryName(words, id), href: editAddress(id) }],
    );
  });

  /**
   * Keeps what was typed, then opens the review: a step acts on the kept draft, never on what only this page has. The page
   * stays when the check of what was kept marks an error: the review is for a draft that can be activated.
   */
  async function keepAndReview() {
    if ((await editor.keep()) && countProblems(editor.problems).errors === 0) {
      onnavigate(activateAddress(id));
    }
  }

  const kindNames = $derived(
    (definition?.kinds ?? []).map((kind) => ({ ...kind, name: kindName(words, id, kind.id) })),
  );
</script>

{#if missing}
  <NotFoundView />
{:else}
  <!-- Another file of this editor is the same page: what was typed stays in it. -->
  <LeaveGuard dirty={() => editor.unkept} stays={(to) => to.pathname === editAddress(id)} />
  <DashboardPage
    title={categoryName(words, id)}
    intro={definition
      ? changeable
        ? $t('definition.intro.custom')
        : $t('definition.intro.delivered')
      : ''}
    testId="definition-view"
  >
    {#if failure}
      <Notice tone="danger" title={$t(failure)} live />
    {:else if !definition}
      <p class="muted">{$t('common.loading')}</p>
    {:else}
      {#if activatedMeanwhile}
        <div data-testid="definition-activated-meanwhile">
          <Notice
            tone="attention"
            title={$t('definition.activated-meanwhile.title', {
              name: activatedMeanwhile.by.name,
              time: formatDateTime(activatedMeanwhile.at, $currentLocale),
            })}
            body={$t('definition.activated-meanwhile.body')}
            live
          />
        </div>
      {/if}
      <Sheet marginLabel={$t('definition.margin')} testId="definition-sheet">
        <section class="section" aria-labelledby="definition-kinds">
          <h2 class="section__title" id="definition-kinds">{$t('definition.kinds.title')}</h2>
          <GridTable
            caption={$t('definition.kinds.caption')}
            heads={[
              $t('definition.kinds.kind'),
              $t('definition.kinds.repository'),
              $t('definition.kinds.state'),
              $t('definition.kinds.requires'),
              $t('definition.kinds.documents'),
            ]}
            testId="definition-kinds"
          >
            {#each kindNames as kind (kind.id)}
              <tr data-testid="definition-kind-{kind.id}">
                <th scope="row">{kind.name}</th>
                <td data-label={$t('definition.kinds.repository')}>{kind.repository}</td>
                <td data-label={$t('definition.kinds.state')}>
                  <span class="cell">
                    <StatusLabel
                      tone={kind.enabled ? 'success' : 'neutral'}
                      label={$t(kind.enabled ? 'definition.state.on' : 'definition.state.off')}
                    />
                  </span>
                </td>
                <td data-label={$t('definition.kinds.requires')}>
                  {kind.requires.length === 0
                    ? $t('definition.kinds.none')
                    : formatList(
                        kind.requires.map((required) => kindName(words, id, required)),
                        $currentLocale,
                      )}
                </td>
                <td data-label={$t('definition.kinds.documents')}>{kind.documents}</td>
              </tr>
            {/each}
          </GridTable>
        </section>

        {#if file}
          <section class="section" aria-labelledby="definition-files">
            <h2 class="section__title" id="definition-files">{$t('definition.files.title')}</h2>
            <FileList
              files={entries}
              current={file.path}
              {addressOf}
              label={$t('definition.files.list')}
            />
            {#key file.path}
              <FileEditor
                title={titleOf(file)}
                value={editor.texts[file.path] ?? file.content}
                readonly={!changeable}
                problems={problemLines(problemsOf(editor.problems, file.path), $t, hasMessage)}
                problemsLabel={$t('definition.problems.list', { file: titleOf(file) })}
                onedit={(text) => editor.edit(file!.path, text)}
              />
            {/key}
          </section>
        {/if}

        {#if kindId}
          <section class="section" aria-labelledby="definition-form">
            <!-- Folded: the form of a document type is long, and the output it feeds comes next. It stays drawn, so the
                 sample data typed into it is kept while it is folded. Its title is a section heading like the others,
                 so the outline of the page keeps it. -->
            <Disclosure heading={2} testId="definition-form-fold">
              {#snippet summary()}
                <span class="section__title section__title--fold" id="definition-form">
                  {$t('definition.form.title', { kind: kindName(words, id, kindId) })}
                </span>
              {/snippet}
              <p class="section__lede">{$t('definition.form.lede')}</p>
              {#if schema}
                {#key kindId}
                  <svelte:boundary>
                    <SchemaForm
                      {schema}
                      category={id}
                      kind={kindId}
                      messages={words}
                      bind:value={sample}
                      headingLevel={3}
                      testId="definition-form-preview"
                    />
                    {#snippet failed()}
                      <div data-testid="definition-form-failed">
                        <Notice tone="attention" title={$t('definition.form.failed')} />
                      </div>
                    {/snippet}
                  </svelte:boundary>
                {/key}
              {:else}
                <div data-testid="definition-form-waiting">
                  <Notice tone="info" title={$t('definition.form.waiting')} />
                </div>
              {/if}
            </Disclosure>
          </section>

          {#if changeable}
            <section class="section" aria-labelledby="definition-output">
              <h2 class="section__title" id="definition-output">
                {$t('definition.output.title', { kind: kindName(words, id, kindId) })}
              </h2>
              <OutputPreview
                category={id}
                kind={kindId}
                {sample}
                keep={() => editor.keep()}
                keptAt={editor.keptAt}
              />
            </section>
          {/if}
        {/if}

        {#snippet status()}
          <div class="acts" data-testid="definition-status">
            <SaveState state={saveKind} label={saveLabel} testId="definition-save" />
            {#if changeable}
              {#if reviewBlocked}
                <Button
                  variant="primary"
                  fill
                  wrap
                  reasonAlign="start"
                  reasonSize="sm"
                  disabledReason={reviewBlocked}
                  data-testid="definition-review"
                >
                  {$t('definition.act.review')}
                </Button>
              {:else if editor.unkept}
                <Button
                  variant="primary"
                  fill
                  wrap
                  reasonAlign="start"
                  reasonSize="sm"
                  busy={editor.working}
                  onclick={() => void keepAndReview()}
                  data-testid="definition-review"
                >
                  {$t('definition.act.review')}
                </Button>
              {:else}
                <Link
                  href={activateAddress(id)}
                  look="primary"
                  fill
                  wrap
                  data-testid="definition-review"
                >
                  {$t('definition.act.review')}
                </Link>
              {/if}
              <Button
                fill
                wrap
                reasonAlign="start"
                reasonSize="sm"
                busy={editor.working}
                onclick={() => void editor.keep(true)}
                data-testid="definition-keep"
              >
                {$t('definition.act.keep')}
              </Button>
              <Button
                variant="ghost"
                fill
                wrap
                reasonAlign="start"
                reasonSize="sm"
                onclick={() => (copying = true)}
                data-testid="definition-copy"
              >
                {$t('definition.act.copy')}
              </Button>
            {:else}
              <Button
                variant="primary"
                fill
                wrap
                reasonAlign="start"
                reasonSize="sm"
                onclick={() => (copying = true)}
                data-testid="definition-copy"
              >
                {$t('definition.act.copy')}
              </Button>
            {/if}
          </div>
        {/snippet}

        {#snippet margin()}
          <div class="margin">
            <section class="margin__block">
              <h2 class="margin__title">{$t('definition.facts.title')}</h2>
              <dl class="facts">
                <dt>{$t('definition.facts.origin')}</dt>
                <dd>{$t(`definition.origin.${definition!.origin}`)}</dd>
                <dt>{$t('definition.facts.state')}</dt>
                <dd>
                  <StatusLabel
                    tone={definition!.enabled ? 'success' : 'neutral'}
                    label={$t(definition!.enabled ? 'definition.state.on' : 'definition.state.off')}
                  />
                  {#if changeable && !definition!.enabled}
                    <span class="facts__note">{$t('definition.facts.off-note')}</span>
                  {/if}
                </dd>
                {#if changeable}
                  <dt>{$t('definition.facts.active')}</dt>
                  <dd>
                    {#if definition!.active}
                      {$t('definition.facts.active-by', {
                        name: definition!.active.by.name,
                        time: formatDateTime(definition!.active.at, $currentLocale),
                      })}
                    {:else}
                      {$t('definition.facts.never')}
                    {/if}
                  </dd>
                {/if}
              </dl>
            </section>
            {#if changeable}
              <section class="margin__block" data-testid="definition-check">
                <h2 class="margin__title">{$t('definition.check.title')}</h2>
                {#if !editor.checked}
                  <p class="margin__text">{$t('definition.check.not-yet')}</p>
                {:else if editor.problems.length === 0}
                  <p class="margin__text">{$t('definition.check.clean')}</p>
                {:else}
                  <ul class="margin__list">
                    {#if counts.errors > 0}
                      <li data-testid="check-errors">
                        {$t('definition.check.errors', { count: counts.errors })}
                      </li>
                    {/if}
                    {#if counts.warnings > 0}
                      <li data-testid="check-warnings">
                        {$t('definition.check.warnings', { count: counts.warnings })}
                      </li>
                    {/if}
                  </ul>
                {/if}
              </section>
            {/if}
            {#if changeable}
              <section class="margin__block">
                <h2 class="margin__title">{$t('definition.history.title')}</h2>
                {#if history.length === 0}
                  <p class="margin__text">{$t('definition.history.none')}</p>
                {:else}
                  <HistoryList
                    entries={history}
                    label={$t('definition.history.list')}
                    testId="definition-history"
                  />
                {/if}
              </section>
            {/if}
          </div>
        {/snippet}
      </Sheet>
    {/if}
  </DashboardPage>
  <NewCategoryDialog
    bind:open={copying}
    copyOf={id}
    copyName={categoryName(words, id)}
    {onnavigate}
  />
{/if}

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .section + .section {
    margin-block-start: var(--space-10);
  }

  .section__title {
    margin-block-end: var(--space-3);
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .section__title--fold {
    display: block;
    margin-block-end: 0;
    color: var(--color-text-primary);
  }

  .section__lede {
    max-inline-size: var(--measure);
    margin-block-end: var(--space-4);
    color: var(--color-text-secondary);
  }

  .section :global(.files) {
    margin-block-end: var(--space-4);
  }

  .acts {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .margin {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
  }

  .margin__block {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .margin__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .margin__list {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    list-style: none;
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  .margin__text {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  /* The margin is narrow: a term stands over its value, so a long value (who activated, when) keeps the whole line. */
  .facts {
    display: flex;
    flex-direction: column;
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  .facts dt {
    color: var(--color-text-secondary);
  }

  .facts dd {
    margin: 0 0 var(--space-3);
  }

  .facts dd:last-child {
    margin-block-end: 0;
  }

  .facts__note {
    display: block;
    margin-block-start: var(--space-1);
    color: var(--color-text-muted);
  }

  .cell {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }
</style>
