<script lang="ts" module>
  import type { ApiError } from '../../api/errors';
  import type { Category } from '../../api/types';
  import type { ReleaseRefusal } from './ReleaseFlow.svelte';

  /**
   * A lens that has a category and addresses of its own for the release of its documents (the ISMS): the review and the
   * release are the generic ones, drawn on its addresses.
   */
  export interface DocumentLens {
    /** The category, known to the lens; the generic lens reads it from the categories. */
    category: Category;
    /** The id of the document. */
    document: string;
    /** The document type the address names, when it names one: a document of another type is not found. */
    kind?: string;
    /** The address of the document. */
    documentAddress: string;
    /** The address of its release page. */
    releaseAddress: string;
    /** The breadcrumb up to, not including, the document. */
    crumbs: { label: string; href: string }[];
    /** Whether the fields of the type have short labels and long values. */
    shortLabels?: boolean;
    /**
     * The words of a document type that is no "document" in the sense of the generic lens (a risk), as catalogue keys: the
     * way back, the way on to the released one, the name of the fact that names it and the refusal of a release that
     * somebody made first. What a key leaves out is the generic lens's.
     */
    words?: { back?: string; open?: string; fact?: string; releasedMeanwhile?: string };
    /** The refusal of a release that only this document type knows (a risk whose transfer is not written yet). */
    explain?: (error: ApiError) => ReleaseRefusal | null;
  }
</script>

<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import ReleaseSeal from '../../components/ReleaseSeal.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError } from '../../api/errors';
  import type { CategorySchema, DocumentDiff, DocumentRead } from '../../api/types';
  import { actionsOn, fieldLabel, findDocument } from '../../documents/categories';
  import { groupDiff } from '../../documents/diff';
  import { versionOfTag } from '../../documents/history';
  import { fieldLabels } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { createFormServices, provideFormServices } from '../../forms/services';
  import { missingRequired } from '../../forms/validate';
  import { formatDate, formatDateTime } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { formatAddress } from '../../routes';
  import { unseenElement } from '../../shell/place';
  import { session } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import { elementName } from '../../stores/rail';
  import NotFoundView from '../NotFoundView.svelte';
  import DiffValue from './DiffValue.svelte';
  import ReleaseFlow, {
    type ReleaseChange,
    type ReleaseCheck,
    type ReleaseDone,
    type ReleaseGroup,
    type ReleaseTexts,
  } from './ReleaseFlow.svelte';

  /**
   * The review and release of a document of the generic lens (UC-DOC-7, UC-DOC-8; AUN-WEB-6): the address
   * `/{category}/{type}/{document}/release`, for every category without a lens of its own. It reads the document, its
   * schema and the structured diff against the last release, hands them to the generic `ReleaseFlow`, and draws what
   * belongs to a document of this lens: the facts of the document and the request of the agent that asked for the release
   * as the stage, the seal of the release once it is made, the values of the diff as the form reads them.
   *
   * An address of a category this lens does not show, or of a document that does not exist, is the not-found view; a
   * switched-off category stays readable and offers no release.
   */
  interface Props {
    /** The values of the address: `category`, `type` and `document`. */
    params: Record<string, string>;
    /** What a lens with addresses of its own hands in; without it the address names the category and the document. */
    lens?: DocumentLens;
  }

  let { params, lens }: Props = $props();

  /** The id of the document: the lens's or the address's. */
  let documentId = $derived(lens?.document ?? params.document);

  // One reading of references for the whole record: the names of people and the titles of documents are asked once.
  provideFormServices(createFormServices());

  let category = $state<Category | null>(null);
  /**
   * The labels the server serves for the values of a module's kept `enum`s, so that a changed value reads as the form
   * shows it; a custom category is no element of the labels request (rest-api.adoc, `GET /api/v1/labels/{element}`).
   */
  const labels = servedLabels(() => (category === null || category.generic ? null : category.id));
  let doc = $state<DocumentRead | null>(null);
  let schemas = $state<CategorySchema | null>(null);
  let diff = $state<DocumentDiff | null>(null);
  let failure = $state<string | null>(null);
  let missing = $state(false);

  /** The number of the latest read; the answer of an older one is dropped. */
  let latest = 0;

  /** Reads the document and its record: the second is what the approver reviews, so it is read after the first. */
  async function readRecord(current: Category) {
    const read = ++latest;
    try {
      const loaded = await findDocument(apiClient, current, documentId);
      if (read !== latest) return;
      // A document of another type than the one the address names is no address of this lens: that is decided
      // before the further reads, so that a failure of one of them does not stand in its place.
      if (
        lens ? lens.kind !== undefined && loaded.kind !== lens.kind : loaded.kind !== params.type
      ) {
        missing = true;
        return;
      }
      const [loadedSchemas, loadedDiff] = await Promise.all([
        schemas?.category === current.id ? schemas : apiClient.getCategorySchema(current.id),
        // A released document has nothing to release: its record is the release it was made from, unchanged.
        loaded.state === 'released'
          ? Promise.resolve<DocumentDiff>({
              repository: loaded.repository,
              id: loaded.id,
              from: loaded.release?.tag ?? null,
              to: 'working',
              sections: [],
            })
          : apiClient.getDiff(loaded.repository, loaded.id),
      ]);
      if (read !== latest) return;
      // A document type whose schema the server does not serve is not an address of this lens.
      if (!loadedSchemas.kinds.some((entry) => entry.id === loaded.kind)) {
        missing = true;
        return;
      }
      doc = loaded;
      schemas = loadedSchemas;
      diff = loadedDiff;
      failure = null;
    } catch (error) {
      if (read !== latest) return;
      if (isApiError(error) && (error.outcome === 'NOT_FOUND' || error.outcome === 'VALIDATION')) {
        missing = true;
      } else {
        failure = errorMessageKey(error);
      }
    }
  }

  /**
   * Reads the category and the record. A failure stands until the read answers: a retry keeps its notice and its busy act
   * where the focus is (UA-007); a new address clears it before (see the effect below).
   */
  async function load() {
    if (lens) {
      category = lens.category;
      await readRecord(lens.category);
      return;
    }
    latest += 1;
    const read = latest;
    try {
      const list = await apiClient.listCategories();
      // An answer for a view that is gone, or for an address that is no longer the one shown, tells the shell nothing.
      if (read !== latest) return;
      const found = list.categories.find((entry) => entry.id === params.category);
      // A category that is not generic is no address of this lens. The shell answers such an address as an unknown
      // one, as it does below the documents view: the title and the rail tell no element the person cannot see apart.
      if (!found || !found.generic) {
        missing = true;
        unseenElement.set(params.category ?? null);
        return;
      }
      unseenElement.set(null);
      category = found;
      await readRecord(found);
    } catch (error) {
      failure = errorMessageKey(error);
    }
  }

  /** Reads the record again; when the category list itself failed there is no category yet, so everything is read again. */
  async function reload() {
    if (category) await readRecord(category);
    else await load();
  }

  $effect(() => {
    void params.category;
    void documentId;
    untrack(() => {
      // Another address: the flow of the last one and its failure go at once, so neither stands under the new address.
      doc = null;
      diff = null;
      failure = null;
      void load();
    });
  });

  onDestroy(() => {
    latest += 1;
    if (!lens) unseenElement.set(null);
    breadcrumb.set([]);
  });

  let documentAddress = $derived(
    lens?.documentAddress ??
      formatAddress({
        route: 'categories.document',
        params: { category: params.category, type: params.type, document: params.document },
      }),
  );
  let releaseAddress = $derived(
    lens?.releaseAddress ??
      formatAddress({
        route: 'categories.release',
        params: { category: params.category, type: params.type, document: params.document },
      }),
  );

  $effect(() => {
    breadcrumb.set(
      !missing && category && doc
        ? [
            ...(lens?.crumbs ?? [
              {
                label: $elementName(category.id),
                href: `/${category.id}`,
              },
            ]),
            { label: doc.title, href: documentAddress },
            { label: $t('lens.release'), href: releaseAddress },
          ]
        : [],
    );
  });

  let rights = $derived(doc ? actionsOn($session, doc.repository) : []);
  let schema = $derived(schemas?.kinds.find((entry) => entry.id === doc?.kind)?.schema ?? null);
  let part = $derived(doc ? doc.parts[Object.keys(doc.parts)[0] ?? 'data'] : undefined);
  let submitted = $derived(doc?.history.find((line) => line.kind === 'submit') ?? null);
  let from = $derived(diff?.from ? versionOfTag(diff.from) : null);

  let unavailable = $derived.by(() => {
    if (!doc) return null;
    if (category?.enabled === false) return $t('documents.read-only.switched-off');
    if (doc.state === 'released') return $t('documents.release.state.released');
    if (!rights.includes('approve')) return $t('release.no-right');
    // The workflow decides, not a state: the release is the transition it marks `release` (rest-api.adoc, `DocumentRead`).
    if (!doc.transitions.some((transition) => transition.release)) {
      return doc.state === 'draft'
        ? $t('documents.release.state.draft')
        : $t('documents.release.state.not-offered');
    }
    return null;
  });

  let texts: ReleaseTexts = $derived({
    title: $t('release.title', { title: doc?.title ?? $t('common.loading') }),
    intro: $t('documents.release.intro'),
    doneTitle: $t('release.done.title', { title: doc?.title ?? '' }),
    doneIntro: $t('documents.release.done.intro'),
    recordLede:
      diff === null
        ? ''
        : from === null
          ? $t('documents.release.record.first')
          : diff.sections.length === 0
            ? $t('documents.release.record.none', { version: from })
            : $t('documents.release.record.since', { version: from }),
    back: $t(lens?.words?.back ?? 'documents.release.back'),
    open: $t(lens?.words?.open ?? 'documents.release.open'),
    passwordLede: $t('release.password.lede', { title: doc?.title ?? '' }),
    releasedMeanwhile: lens?.words?.releasedMeanwhile ?? 'documents.release.released-meanwhile',
    count: (count) => $t('documents.release.record.count', { count }),
  });

  let groups: ReleaseGroup[] = $derived(
    doc && diff
      ? groupDiff(diff, $messagesStore, doc.category, doc.kind, $t).map((group) => ({
          key: group.key,
          title: group.title,
          changes: group.rows.map((row) => ({ ...row })),
        }))
      : [],
  );

  let emptyFields = $derived(schema && part ? missingRequired(schema, part.value) : []);
  let checks: ReleaseCheck[] = $derived([
    emptyFields.length === 0
      ? { key: 'fields', text: $t('documents.release.check.fields'), icon: 'state.done' }
      : {
          key: 'fields',
          text: $t('documents.release.check.fields-open', { count: emptyFields.length }),
          icon: 'state.open',
          open: true,
        },
    ...(submitted
      ? [
          {
            key: 'submitted',
            text: $t('release.check.submitted', {
              name: submitted.by.name,
              time: formatDateTime(submitted.at, $currentLocale),
            }),
            icon: 'state.done' as const,
          },
        ]
      : []),
    // What the release will do is told only while it can be taken; a released document, a draft or a person without the
    // right is told why by the act, and the margin does not promise a release that will not happen.
    ...(unavailable === null
      ? [{ key: 'tag', text: $t('documents.release.check.tag'), icon: 'state.seal' as const }]
      : []),
  ]);

  /** @returns the words of a field the server found empty */
  function labelOf(pointer: string): string {
    return doc ? fieldLabel($messagesStore, doc.category, doc.kind, pointer) : pointer;
  }
</script>

{#snippet stage(released: ReleaseDone | null)}
  {#if doc && released}
    <ReleaseSeal
      version={versionOfTag(released.tag)}
      caption={$t('release.sealed')}
      label={$t('documents.release.seal', {
        title: doc.title,
        version: versionOfTag(released.tag),
      })}
      pressing
      testId="release-seal"
    />
  {:else if doc}
    <div class="facts-stage">
      <dl class="facts" data-testid="release-facts">
        <div>
          <dt>{$t(lens?.words?.fact ?? 'documents.release.fact.document')}</dt>
          <dd class="facts__title">{doc.title}</dd>
        </div>
        <div>
          <dt>{$t('documents.fact.version')}</dt>
          <dd>{doc.version}</dd>
        </div>
        {#if part}
          <div>
            <dt>{$t('documents.fact.saved')}</dt>
            <dd>
              {$t('documents.fact.saved.value', {
                name: part.savedBy.name,
                when: formatDateTime(part.savedAt, $currentLocale),
              })}
            </dd>
          </div>
        {/if}
      </dl>
      {#if doc.releaseRequest}
        <section class="request" data-testid="release-request">
          <h3 class="request__title">{$t('documents.margin.request')}</h3>
          <p class="request__by">
            {$t('documents.request.by', {
              name: doc.releaseRequest.by.name,
              date: formatDate(doc.releaseRequest.at, $currentLocale),
            })}
          </p>
          <p class="request__comment">{doc.releaseRequest.comment}</p>
        </section>
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet value(change: ReleaseChange, side: 'before' | 'after')}
  {#if doc && schema}
    <DiffValue
      {schema}
      category={doc.category}
      kind={doc.kind}
      labels={fieldLabels(labels.current, doc.kind)}
      pointer={change.pointer}
      value={side === 'before' ? change.before : change.after}
    />
  {/if}
{/snippet}

{#if missing}
  <NotFoundView />
{:else}
  <ReleaseFlow
    repository={doc?.repository ?? ''}
    id={doc?.id ?? ''}
    {texts}
    ready={!!doc && !!schema && !!diff}
    {failure}
    {groups}
    {unavailable}
    {checks}
    shortLabels={lens?.shortLabels ?? false}
    explain={lens?.explain}
    backHref={documentAddress}
    openHref={documentAddress}
    fieldLabel={labelOf}
    onreload={reload}
    {stage}
    {value}
  />
{/if}

<style>
  .facts-stage {
    display: flex;
    flex-direction: column;
    gap: var(--space-6);
    inline-size: 100%;
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4) var(--space-8);
  }

  .facts dt {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .facts dd {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  .facts__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .request {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-inline-size: var(--measure);
  }

  .request__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .request__by {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-secondary);
  }

  .request__comment {
    padding-inline-start: var(--space-3);
    border-inline-start: 3px solid var(--color-border-strong);
    font-family: var(--font-serif);
    font-size: var(--text-md);
    overflow-wrap: anywhere;
  }
</style>
