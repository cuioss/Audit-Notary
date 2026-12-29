<script lang="ts">
  import Button from '../../components/Button.svelte';
  import GridTable from '../../components/GridTable.svelte';
  import Link from '../../components/Link.svelte';
  import ScoreMeter from '../../components/ScoreMeter.svelte';
  import Sheet from '../../components/Sheet.svelte';
  import SheetHead from '../../components/SheetHead.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { SammModelList, SammScopeList } from '../../api/types';
  import { labelsOf, valueLabel } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { elementName } from '../../stores/rail';
  import { formatScore } from '../../samm/scores';
  import { stateTone } from './workflow';
  import { stillReading } from '../../reads/failures.svelte';

  /**
   * The object of the SAMM lens before a scope is chosen: every scope as one line of a register, with its latest
   * released score on the common 0 to 3 scale, so the scopes compare at a glance, and the assessment still open.
   */
  interface Props {
    scopes: SammScopeList | null;
    /** The pinned model versions: with none, no scope can be created. `null` while they are read. */
    models?: SammModelList | null;
    /** Whether the user holds `edit` on the SAMM assessments. */
    canCreate?: boolean;
  }

  let { scopes, models = null, canCreate = false }: Props = $props();

  /** Whether what is drawn here is still being read, and did not fail. */
  const waiting = stillReading('scopes');
  /** Whether the pinned model versions are still being read, and did not fail. */
  const waitingForModels = stillReading('models');

  let reason = $derived(
    !canCreate
      ? $t('samm.new.scope.no-right')
      : models !== null && models.models.length === 0
        ? $t('samm.new.scope.no-model')
        : models === null
          ? $t(waitingForModels() ? 'common.loading' : 'read.failed.samm.models')
          : null,
  );

  let released = $derived(scopes?.scopes.filter((entry) => entry.latest !== null).length ?? 0);

  /** The words of the kind of a scope's subject (team, service, organisation), as the SAMM module serves them. */
  const sammLabels = servedLabels('samm');
  let subjectLabels = $derived(labelsOf(sammLabels.current, 'scope.subject'));
</script>

<Sheet testId="samm-overview">
  <SheetHead
    kind="samm"
    kindLabel={$elementName('samm')}
    title={$t('samm.overview.title')}
    lede={$t('samm.overview.lede')}
  >
    {#snippet actions()}
      {#if reason}
        <Button disabledReason={reason} shortcut="create" data-testid="new-scope"
          >{$t('samm.new.scope.act')}</Button
        >
      {:else}
        <!-- The same act as the scope column's link: the create key follows either, both open the form of a new scope. -->
        <Link href="/samm/scope/new" look="primary" shortcut="create" data-testid="new-scope">
          {$t('samm.new.scope.act')}
        </Link>
      {/if}
    {/snippet}
  </SheetHead>
  {#if scopes === null}
    {#if waiting()}
      <p class="muted">{$t('common.loading')}</p>
    {/if}
  {:else}
    <p class="summary">
      {$t('samm.overview.summary', { count: scopes.scopes.length, released })}
    </p>
    <GridTable
      caption={$t('samm.overview.caption')}
      heads={[
        $t('kind.scope'),
        $t('samm.overview.latest'),
        $t('samm.overview.score'),
        $t('samm.overview.open'),
      ]}
      testId="samm-register"
    >
      {#each scopes.scopes as entry (entry.id)}
        <tr>
          <th scope="row">
            <span class="cell">
              <span class="register__name"
                ><Link href="/samm/scope/{entry.id}">{entry.title}</Link></span
              >
              <span class="register__meta"
                >{valueLabel(entry.subject.kind, subjectLabels, $currentLocale)}</span
              >
            </span>
          </th>
          <td data-label={$t('samm.overview.latest')}>
            {#if entry.latest}
              <span class="cell">
                <Link href="/samm/scope/{entry.id}/assessment/{entry.latest.assessment}"
                  >{entry.latest.title}</Link
                >
                <span class="register__meta">{formatDate(entry.latest.date, $currentLocale)}</span>
              </span>
            {:else}
              <span class="register__meta">{$t('samm.scope.none-released')}</span>
            {/if}
          </td>
          <td data-label={$t('samm.overview.score')}>
            {#if entry.latest}
              <span class="register__score">
                <ScoreMeter
                  value={entry.latest.overall}
                  text={formatScore(entry.latest.overall, $currentLocale)}
                  label={$t('samm.score.of', {
                    score: formatScore(entry.latest.overall, $currentLocale),
                  })}
                />
              </span>
            {/if}
          </td>
          <td data-label={$t('samm.overview.open')}>
            {#if entry.open}
              <span class="cell">
                <Link href="/samm/scope/{entry.id}/assessment/{entry.open.assessment}"
                  >{entry.open.title}</Link
                >
                <StatusLabel
                  tone={stateTone(entry.open.state)}
                  label={$t(`workflow.${entry.open.state}`)}
                />
              </span>
            {:else}
              <span class="register__meta">{$t('samm.overview.none-open')}</span>
            {/if}
          </td>
        </tr>
      {/each}
    </GridTable>
  {/if}
</Sheet>

<style>
  .muted {
    color: var(--color-text-muted);
  }

  .summary {
    margin-block-end: var(--space-5);
    color: var(--color-text-secondary);
  }

  /*
   * A cell of several lines is one element (a `GridTable` stacks every child of a cell as an item of its own), its lines
   * one under the other. The table asks the width of its own frame, so a narrow sheet stacks its rows as labelled lines.
   */
  .cell {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
  }

  .register__name {
    font-family: var(--font-serif);
    font-size: var(--text-md);
    font-weight: var(--weight-semibold);
  }

  .register__meta {
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    font-weight: var(--weight-regular);
    color: var(--color-text-muted);
  }

  .register__score {
    display: block;
    inline-size: 12rem;
    max-inline-size: 100%;
  }
</style>
