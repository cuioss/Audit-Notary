<script lang="ts">
  import { onDestroy, onMount, untrack } from 'svelte';
  import Button from '../../components/Button.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Icon from '../../components/Icon.svelte';
  import Notice from '../../components/Notice.svelte';
  import SaveState, { type SaveStateKind } from '../../components/SaveState.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import { apiClient } from '../../api/client';
  import { CATEGORY_EVENTS, type DefinitionRow } from '../../api/types';
  import { stepUpMethodOf } from '../../access/access';
  import { ConfigurationEditor } from '../../configuration/editor.svelte';
  import {
    CONFIGURATION_CATEGORY,
    CONFIGURATION_KIND,
    canConfigure,
    configurationAddress,
    headKindOf,
    violationLine,
    worded,
  } from '../../configuration/model';
  import { personOf, rememberEdit } from '../../configuration/pending';
  import { categoryName, kindName } from '../../documents/categories';
  import LeaveGuard from '../../documents/LeaveGuard.svelte';
  import SchemaForm from '../../forms/SchemaForm.svelte';
  import { messageKey } from '../../forms/schema';
  import { labelOf } from '../../forms/texts';
  import { formatDateTime, formatTime } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';
  import { StepUpHandler } from '../../stepup/stepUp';
  import StepUpDialog from '../../stepup/StepUpDialog.svelte';
  import { session, status } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import DashboardPage from '../../templates/DashboardPage.svelte';
  import CategoryOverview from './CategoryOverview.svelte';
  import ConfigurationHistory from './ConfigurationHistory.svelte';
  import HeadNotice from './HeadNotice.svelte';
  import RepositoryStates from './RepositoryStates.svelte';

  /**
   * The configuration editor (UC-OPS-1, UC-OPS-2, UC-OPS-6; `/settings/configuration`): the whole configuration as one form
   * generated from the schema the server sends with it, the state of the head in words (rejected, written by a newer version,
   * none yet), what the installation does with each repository, the categories at a glance and the history of the changes.
   * The first save of an installation without a configuration is this same page.
   *
   * The configuration has no draft. It is saved for everyone as one signed change on top of the head the page read; the
   * confirmation of the person's identity comes after the check of the value, when the server asks for it. A change by someone
   * else while the person edits is told in words, and what the person typed is carried over to the newer state.
   */
  interface Props {
    /** The query of the address: `at`, the change of the history whose differences are shown. */
    query?: Record<string, string>;
  }

  let { query }: Props = $props();

  /** The categories of the installation, for the names of the offered values and for the categories at a glance. */
  let definitions = $state<DefinitionRow[] | null>(null);

  /** The catalogue with the names of the categories and document types as the form offers them. */
  let messages = $derived.by(() => {
    const names: Record<string, string> = {};
    const prefix = messageKey(CONFIGURATION_CATEGORY, CONFIGURATION_KIND, ['categories']);
    for (const category of definitions ?? []) {
      names[`${prefix}.id.option.${category.id}`] = categoryName($messagesStore, category.id);
      for (const kind of category.kinds) {
        names[`${prefix}.exclude-kinds.option.${kind.id}`] = kindName(
          $messagesStore,
          category.id,
          kind.id,
        );
      }
    }
    return { ...$messagesStore, ...names };
  });

  const editor = new ConfigurationEditor(
    (violation, value) => worded(violation, value, messages, $t),
    apiClient,
    () => personOf($session),
  );

  // The confirmation of the identity comes last, after the check of the value: the request is sent without asking, and the
  // dialog opens only when the server asks. An app that leaves for the confirmation keeps what was typed for the return.
  const stepUp = new StepUpHandler(apiClient, undefined, async () => {
    editor.kept = rememberEdit(editor.head, editor.value, personOf($session));
  });
  const stepUpState = stepUp.state;

  let allowed = $derived(canConfigure($session));
  let confirms = $derived(stepUpMethodOf($status) !== 'off');
  let read = $derived(editor.read);
  let headKind = $derived(read ? headKindOf(read) : 'current');
  let at = $derived(query?.at);
  let saveBlocked = $derived.by(() => {
    if (editor.savable) return null;
    return headKind === 'empty' || headKind === 'empty-rejected'
      ? $t('configuration.save.nothing-yet')
      : $t('configuration.save.nothing');
  });

  async function readDefinitions(): Promise<void> {
    try {
      definitions = (await apiClient.listDefinitions()).categories;
    } catch {
      // The names of the offered values fall back to the ids and the overview is left out: what was read before is no longer
      // known to be true.
      definitions = null;
    }
  }

  /** The form, to take the person to the field a line of the notices is about. */
  let form: SchemaForm | undefined = $state();

  /** @param pointer the place in the form a violation or an overtaken section is about: it is shown and takes the focus */
  function jump(pointer: string): void {
    form?.focusField(pointer);
  }

  // The path below the lens is the one breadcrumb of the page: the way back to Settings (as the entry of the person has).
  $effect(() => {
    breadcrumb.set([{ label: $t('configuration.title'), href: configurationAddress() }]);
  });

  onMount(() => {
    if (!untrack(() => allowed)) return;
    void editor.open();
    void readDefinitions();
    return apiClient.subscribeEvents((event, data) => {
      if (event === 'configuration-applied') {
        const commit =
          data && typeof data === 'object' ? (data as { commit?: unknown }).commit : undefined;
        if (typeof commit === 'string') void editor.followed(commit);
        void readDefinitions();
      } else if ((CATEGORY_EVENTS as readonly string[]).includes(event)) {
        void readDefinitions();
      }
    });
  });
  onDestroy(() => {
    editor.dispose();
    stepUp.cancel();
    breadcrumb.set([]);
  });

  let saveKind = $derived<SaveStateKind>(
    editor.working
      ? 'saving'
      : editor.errors || editor.refusal?.kind === 'git' || editor.refusal?.kind === 'other'
        ? 'failed'
        : editor.dirty
          ? 'changed'
          : editor.saved
            ? 'saved'
            : 'clean',
  );
  let saveLabel = $derived.by(() => {
    if (editor.working) return $t('configuration.save.saving');
    if (editor.errors) return $t('configuration.save.invalid');
    if (editor.refusal?.kind === 'git' || editor.refusal?.kind === 'other') {
      return $t('configuration.save.failed');
    }
    if (editor.dirty) return $t('configuration.save.changed');
    if (editor.saved) {
      return $t('configuration.save.saved', { time: formatTime(editor.saved.at, $currentLocale) });
    }
    return headKind === 'empty' || headKind === 'empty-rejected'
      ? $t('configuration.save.clean-empty')
      : $t('configuration.save.clean');
  });

  /** The lines of the violations the last save was refused with, each with the place it leads to. */
  let violations = $derived(
    (editor.errors ?? []).map((error) => ({
      ...violationLine(error, messages, $t),
      pointer: error.pointer,
    })),
  );

  /** @returns the name of a section of the configuration, as the form labels it */
  function sectionName(name: string): string {
    return labelOf(messages, CONFIGURATION_CATEGORY, CONFIGURATION_KIND, [name], name);
  }
</script>

{#if !allowed || editor.forbidden}
  <DashboardPage title={$t('configuration.title')} testId="configuration-view">
    <div data-testid="configuration-no-right">
      <EmptyState
        icon="state.lock"
        title={$t('configuration.no-right.title')}
        body={$t('configuration.no-right.body')}
      />
    </div>
  </DashboardPage>
{:else}
  <LeaveGuard
    dirty={() => editor.unkept || (form?.holdsDraft() ?? false)}
    stays={(to) => to.pathname === configurationAddress()}
  />
  <DashboardPage
    title={$t('configuration.title')}
    intro={read ? $t('configuration.intro') : ''}
    testId="configuration-view"
  >
    <StepUpDialog
      handler={stepUp}
      lede={$t('configuration.password.lede')}
      actLabel={$t('configuration.save')}
      testId="configuration"
    />
    {#if editor.failure}
      <Notice tone="danger" title={$t(editor.failure)} live />
    {:else if !read}
      <p class="muted">{$t('common.loading')}</p>
    {:else}
      <div class="notices">
        <HeadNotice {read} {messages} />
        {#if editor.waited === 'restored'}
          <div data-testid="waited-notice">
            <Notice
              tone="info"
              title={$t('configuration.waited.restored.title')}
              body={$t('configuration.waited.restored.body')}
              live
            />
          </div>
        {:else if editor.waited === 'stale'}
          <div data-testid="waited-notice">
            <Notice
              tone="attention"
              title={$t('configuration.waited.stale.title')}
              body={$t('configuration.waited.stale.body')}
              live
            />
          </div>
        {/if}
        {#if editor.refusal?.kind === 'overtaken'}
          {@const refusal = editor.refusal}
          <div data-testid="refusal" data-kind="overtaken">
            <Notice
              tone="attention"
              title={refusal.head?.by
                ? $t('configuration.overtaken.title', {
                    name: refusal.head.by.name,
                    time: formatDateTime(refusal.head.at, $currentLocale),
                  })
                : $t('configuration.overtaken.title-unknown', {
                    time: formatDateTime(refusal.head?.at ?? '', $currentLocale),
                  })}
              body={refusal.typed
                ? $t('configuration.overtaken.body-typed')
                : $t('configuration.overtaken.body')}
              live
            />
            {#if refusal.replaced.length > 0}
              <div class="replaced" data-testid="overtaken-replaced">
                <p>{$t('configuration.overtaken.replaced')}</p>
                <ul class="jumps jumps--names">
                  {#each refusal.replaced as name (name)}
                    <li>
                      <Button variant="ghost" onclick={() => jump(`/${name}`)}>
                        {sectionName(name)}
                      </Button>
                    </li>
                  {/each}
                </ul>
              </div>
            {/if}
          </div>
        {:else if editor.refusal?.kind === 'no-changes'}
          <div data-testid="refusal" data-kind="no-changes">
            <Notice tone="info" title={$t('configuration.no-changes')} live />
          </div>
        {:else if editor.refusal?.kind === 'git'}
          <div data-testid="refusal" data-kind="git">
            <Notice
              tone="danger"
              title={$t('configuration.git-unavailable.title')}
              body={$t('configuration.git-unavailable.body')}
              live
            />
          </div>
        {:else if editor.refusal?.kind === 'other'}
          <div data-testid="refusal" data-kind="other">
            <Notice tone="danger" title={$t(editor.refusal.key)} live />
          </div>
        {/if}
        {#if editor.errors}
          <div data-testid="violations">
            <Notice
              tone="danger"
              title={$t('configuration.invalid.title', { count: violations.length })}
              body={$t('configuration.invalid.body')}
              live
            />
            <ul class="violations jumps">
              {#each violations as line, index (index)}
                <li>
                  {#if line.pointer !== ''}
                    <Button variant="ghost" onclick={() => jump(line.pointer)}>
                      {#if line.place !== ''}<span class="violations__place">{line.place}</span
                        >{/if}
                      {line.text}
                    </Button>
                  {:else}
                    {line.text}
                  {/if}
                </li>
              {/each}
            </ul>
          </div>
        {/if}
        {#if editor.saved && !editor.dirty && !editor.errors}
          <div data-testid="saved-notice">
            <Notice
              tone="success"
              title={$t('configuration.saved.title', {
                time: formatTime(editor.saved.at, $currentLocale),
              })}
              body={$t('configuration.saved.body')}
              live
            />
          </div>
        {/if}
      </div>

      <Sheet marginLabel={$t('configuration.margin')} testId="configuration-sheet">
        <div class="record">
          <RepositoryStates repositories={read.repositories} />

          <section class="settings" aria-labelledby="configuration-settings">
            <h2 class="settings__title" id="configuration-settings">
              {$t('configuration.settings.title')}
            </h2>
            <p class="settings__lede">{$t('configuration.settings.lede')}</p>
            <p class="settings__lede">{$t('configuration.period.help')}</p>
            <SchemaForm
              bind:this={form}
              schema={read.schema}
              category={CONFIGURATION_CATEGORY}
              kind={CONFIGURATION_KIND}
              {messages}
              bind:value={editor.value}
              errors={editor.errors}
              readonly={editor.working}
              headingLevel={3}
              wide
              testId="configuration-form"
            />
          </section>

          {#if definitions}
            <CategoryOverview {definitions} value={editor.value} />
          {/if}

          <ConfigurationHistory {at} reading={read.head?.commit ?? ''} {messages} />
        </div>

        {#snippet status()}
          <div class="status">
            <SaveState state={saveKind} label={saveLabel} testId="configuration-save-state" />
            <Button
              variant="primary"
              icon="act.save"
              busy={editor.working || $stepUpState.working}
              disabledReason={saveBlocked}
              onclick={() => void editor.save(stepUp)}
              data-testid="configuration-save"
            >
              {$t('configuration.save')}
            </Button>
            {#if headKind === 'newer'}
              <p class="status__note" data-testid="save-newer-note">
                {$t('configuration.save.newer-note')}
              </p>
            {:else if headKind === 'rejected' || headKind === 'empty-rejected'}
              <p class="status__note" data-testid="save-rejected-note">
                {$t('configuration.save.rejected-note')}
              </p>
            {/if}
          </div>
        {/snippet}

        {#snippet margin()}
          <div class="margin">
            <section class="margin__block">
              <h2 class="margin__title">{$t('configuration.facts.title')}</h2>
              <dl class="facts" data-testid="configuration-facts">
                <dt>{$t('configuration.facts.in-force')}</dt>
                <dd>
                  {#if read.applied}
                    {read.applied.by
                      ? $t('configuration.facts.in-force-by', {
                          name: read.applied.by.name,
                          time: formatDateTime(read.applied.at, $currentLocale),
                        })
                      : formatDateTime(read.applied.at, $currentLocale)}
                  {:else}
                    {$t('configuration.facts.none')}
                  {/if}
                </dd>
                <dt>{$t('configuration.facts.version')}</dt>
                <dd>{read.runningVersion}</dd>
              </dl>
            </section>
            <section class="margin__block">
              <h2 class="margin__title">{$t('configuration.how.title')}</h2>
              <ul class="how">
                <li class="how__line">
                  <Icon name="state.done" size={16} />
                  <span>{$t('configuration.how.signed')}</span>
                </li>
                {#if confirms}
                  <li class="how__line">
                    <Icon name="state.lock" size={16} />
                    <span>{$t('configuration.how.confirm')}</span>
                  </li>
                {/if}
              </ul>
            </section>
          </div>
        {/snippet}
      </Sheet>
    {/if}
  </DashboardPage>
{/if}

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .notices {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    margin-block-end: var(--space-4);
  }

  .violations,
  .replaced {
    margin-block-start: var(--space-3);
    font-size: var(--text-sm);
  }

  /* A line that leads to the place it is about: a quiet act whose words wrap like a sentence. */
  .jumps {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    list-style: none;
  }

  .jumps :global(.btn) {
    justify-content: flex-start;
    inline-size: 100%;
    white-space: normal;
    text-align: start;
    line-height: var(--line-height-sm);
    color: var(--color-text-primary);
  }

  /* What leads to a place reads as a link: the place of a violation, the name of a section, in the ink of links and underlined. */
  .jumps :global(.btn:hover) {
    background-color: var(--color-bg-subtle);
  }

  .violations__place,
  .jumps--names :global(.btn) {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .violations__place {
    margin-inline-end: var(--space-2);
    font-weight: var(--weight-medium);
  }

  .replaced {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .record {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
  }

  .settings {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .settings__title {
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .settings__lede {
    max-inline-size: var(--measure);
    margin-block-end: var(--space-3);
    color: var(--color-text-secondary);
  }

  .status {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .status :global(.btn),
  .status :global(.btn-with-reason) {
    inline-size: 100%;
    max-inline-size: none;
    align-items: stretch;
    white-space: normal;
    text-align: center;
  }

  .status :global(.btn__reason) {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    text-align: start;
  }

  .status__note {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    color: var(--color-text-secondary);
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

  .how {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    list-style: none;
  }

  .how__line {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
  }

  .how__line :global(.ui-icon) {
    margin-block-start: 1px;
    color: var(--color-success);
  }
</style>
