<script lang="ts">
  import Button from '../../components/Button.svelte';
  import Chip from '../../components/Chip.svelte';
  import Link from '../../components/Link.svelte';
  import GridTable from '../../components/GridTable.svelte';
  import Notice from '../../components/Notice.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError } from '../../api/errors';
  import type { SammGaps, SammModel, SammScope } from '../../api/types';
  import { actionsOn } from '../../documents/categories';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { REGISTER_REPOSITORY } from '../../isms/model';
  import { tryNewRiskAddress } from '../../isms/risks';
  import { linkTarget } from '../../reports/reports';
  import { bindingLang } from '../../samm/language';
  import { formatScore } from '../../samm/scores';
  import { session } from '../../stores/app';

  /**
   * The gaps of a scope (UC-SAMM-6, AUN-SAMM-6): the practices of the latest released assessment whose score is below the
   * target of the scope, each with the way into the risk register. A gap that no risk names offers *Create risk*, which opens
   * the form of a new risk from the gap (nothing is written there before the person saves); a gap that has one names it and
   * opens it. Creating a risk needs the right to edit the register and says so when it is missing.
   *
   * A long list is folded: the first gaps are drawn, and the rest is one act away (*Show all 15 gaps*), so the gaps do not
   * outweigh the roadmap that follows them.
   *
   * The section is drawn only when there is something to say: a scope without a released assessment or without targets has no
   * gap, and a person who may not read the assessments (or a scope that does not exist) gets no section.
   */
  interface Props {
    /** The scope; its released assessments decide when the gaps are read again. */
    scope: SammScope;
    /** The model of the scope's version, for the names of the practices and the business functions. */
    model: SammModel | null;
  }

  let { scope, model }: Props = $props();

  /** The gaps drawn before the rest is asked for; a list only a little longer is drawn whole. */
  const PREVIEW = 5;
  const FOLD_ABOVE = 8;

  let gaps = $state<SammGaps | null>(null);
  let failure = $state<string | null>(null);
  let gapsOf: string | null = null;

  /** The `lang` of the model's texts: set where they differ from the interface, else none. */
  let modelLang = $derived(model ? bindingLang(model.language, $currentLocale) : undefined);
  let canCreate = $derived(actionsOn($session, REGISTER_REPOSITORY).includes('edit'));
  let hasTargets = $derived(Object.keys(scope.targets).length > 0);
  let showAll = $state(false);
  let folded = $derived((gaps?.gaps.length ?? 0) > FOLD_ABOVE);
  let drawn = $derived(gaps ? (folded && !showAll ? gaps.gaps.slice(0, PREVIEW) : gaps.gaps) : []);

  // The gaps are those of the latest released assessment: they follow the scope and its releases.
  $effect(() => {
    const id = scope.id;
    void scope.assessments.filter((entry) => entry.state === 'released').length;
    let current = true;
    // Another scope: the gaps of the last one go at once, so they never stand under this scope's name.
    if (gapsOf !== id) {
      gaps = null;
      gapsOf = id;
      showAll = false;
    }
    failure = null;
    apiClient.getSammGaps(id).then(
      (loaded) => {
        if (current) gaps = loaded;
      },
      (error: unknown) => {
        if (!current) return;
        gaps = null;
        // A person who may not read the assessments, or a scope that is gone, is no failure of the section: it has nothing to say.
        if (isApiError(error) && (error.outcome === 'FORBIDDEN' || error.outcome === 'NOT_FOUND'))
          return;
        failure = errorMessageKey(error);
      },
    );
    return () => {
      current = false;
    };
  });

  /** @returns the name of a practice of the model */
  function practiceName(id: string): string {
    return (
      model?.functions.flatMap((fn) => fn.practices).find((entry) => entry.id === id)?.name ?? id
    );
  }

  /** @returns the name of a business function of the model */
  function functionName(id: string): string {
    return model?.functions.find((fn) => fn.id === id)?.name ?? id;
  }
</script>

{#if failure}
  <section class="section" data-testid="gaps-failure">
    <Notice tone="danger" title={$t(failure)} live />
  </section>
{:else if gaps && gaps.assessment && (gaps.gaps.length > 0 || hasTargets)}
  <section class="section" aria-labelledby="gaps-title" data-testid="gaps-section">
    <h2 class="section__title" id="gaps-title">{$t('samm.scope.gaps.title')}</h2>
    <p class="section__lede">
      {$t('samm.scope.gaps.lede', { title: gaps.assessment.title })}
    </p>
    {#if gaps.gaps.length === 0}
      <p class="section__lede" data-testid="gaps-none">{$t('samm.scope.gaps.none')}</p>
    {:else}
      <GridTable
        caption={$t('samm.scope.gaps.caption', { title: gaps.assessment.title })}
        heads={[
          $t('samm.scope.gaps.col.practice'),
          $t('samm.scope.gaps.col.score'),
          $t('samm.scope.gaps.col.target'),
          $t('samm.scope.gaps.col.risk'),
        ]}
        testId="gaps-table"
        compact
      >
        {#each drawn as gap (gap.practice)}
          {@const name = practiceName(gap.practice)}
          {@const create = tryNewRiskAddress(gap.reference)}
          {@const open = gap.risk ? linkTarget(gap.risk.address) : null}
          <tr data-testid="gap-{gap.practice}">
            <th scope="row">
              <span class="cell">
                <span class="name" lang={modelLang}>{name}</span>
                <span class="meta" lang={modelLang}>{functionName(gap.function)}</span>
              </span>
            </th>
            <td data-label={$t('samm.scope.gaps.col.score')}
              >{formatScore(gap.score, $currentLocale)}</td
            >
            <td data-label={$t('samm.scope.gaps.col.target')}>
              <span class="cell">
                <span>{formatScore(gap.target, $currentLocale)}</span>
                {#if gap.due}
                  <span class="meta">
                    {$t('samm.scope.gaps.due', { date: formatDate(gap.due, $currentLocale) })}
                  </span>
                {/if}
              </span>
            </td>
            <td data-label={$t('samm.scope.gaps.col.risk')}>
              <span class="cell">
                {#if gap.risk}
                  {#if open}
                    <Link
                      href={open}
                      aria-label={$t('samm.scope.gaps.risk.open', { id: gap.risk.id })}
                      data-testid="gap-risk-{gap.practice}"
                    >
                      {gap.risk.id}
                    </Link>
                  {:else}
                    <Chip value={gap.risk.id} label={$t('isms.risk.number')} />
                  {/if}
                  <span class="meta">{gap.risk.title}</span>
                {:else if !canCreate}
                  <Button
                    disabledReason={$t('samm.scope.gaps.create.no-right')}
                    aria-label={$t('samm.scope.gaps.create.for', { name })}
                    data-testid="gap-create-{gap.practice}"
                  >
                    {$t('samm.scope.gaps.create')}
                  </Button>
                {:else if create}
                  <Link
                    href={create}
                    aria-label={$t('samm.scope.gaps.create.for', { name })}
                    data-testid="gap-create-{gap.practice}"
                  >
                    {$t('samm.scope.gaps.create')}
                  </Link>
                {/if}
              </span>
            </td>
          </tr>
        {/each}
      </GridTable>
      {#if folded && gaps}
        <div class="more">
          <Button
            variant="ghost"
            aria-expanded={showAll}
            onclick={() => (showAll = !showAll)}
            data-testid="gaps-toggle"
          >
            {showAll
              ? $t('samm.scope.gaps.show-fewer')
              : $t('samm.scope.gaps.show-all', { count: gaps.gaps.length })}
          </Button>
        </div>
      {/if}
    {/if}
  </section>
{/if}

<style>
  /* Space on both sides: the targets that follow are a section of their own, not the end of the table. */
  .section {
    margin-block: var(--space-10);
  }

  .section__title {
    margin-block-end: var(--space-3);
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .section__lede {
    max-inline-size: var(--measure);
    margin-block-end: var(--space-4);
    color: var(--color-text-secondary);
  }

  /* A cell of several lines is one item of the stacked row, so its lines stay in the column of the value. */
  .cell {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
  }

  .more {
    margin-block-start: var(--space-3);
  }

  .name {
    font-family: var(--font-serif);
    font-weight: var(--weight-semibold);
  }

  .meta {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
