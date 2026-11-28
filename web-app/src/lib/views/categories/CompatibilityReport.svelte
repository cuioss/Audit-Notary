<script lang="ts">
  import GridTable from '../../components/GridTable.svelte';
  import Link from '../../components/Link.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { Compatibility, CompatibilityDocument } from '../../api/types';
  import { errorKey } from '../../forms/fieldErrors';
  import { hasMessage, t } from '../../i18n';

  /**
   * The saved documents of every changed document type, validated against the draft as a save validates them (UC-KND-4;
   * rest-api.adoc, The Compatibility Report). The documents that are not released and would fail are listed apart from the
   * released ones, which are never changed; a mandatory field the new form adds fails no document, because a save accepts a
   * document without them. A document of a repository the person may not read is counted, never named.
   */
  interface Props {
    /** The report. */
    report: Compatibility;
    /** The name of a document type. */
    kindName: (kind: string) => string;
    /** The words of the field a pointer names in a document type. */
    fieldName: (kind: string, pointer: string) => string;
  }

  let { report, kindName, fieldName }: Props = $props();

  /** The state of a document in words: a workflow state of the catalogue, else the id. */
  function stateWord(state: string | undefined): string {
    if (state === undefined) return '';
    return hasMessage(`workflow.${state}`) ? $t(`workflow.${state}`) : state;
  }

  /** @returns the problems of a document, each as the field and what is wrong with it */
  function problems(kind: string, document: CompatibilityDocument): string[] {
    return document.errors.map((error) =>
      $t('activation.report.problem', {
        field: fieldName(kind, error.pointer),
        problem: $t(errorKey(error.code)),
      }),
    );
  }
</script>

<div class="report" data-testid="compatibility-report">
  {#each report.kinds as kind (kind.id)}
    <section class="kind" aria-labelledby="compat-{kind.id}" data-testid="compat-kind-{kind.id}">
      <h3 class="kind__title" id="compat-{kind.id}">{kindName(kind.id)}</h3>
      <p class="kind__checked">
        {kind.checked === 0
          ? $t('activation.report.new')
          : $t('activation.report.checked', { count: kind.checked })}
      </p>
      {#if kind.failingTotal === 0 && kind.releasedTotal === 0 && kind.checked > 0}
        <p class="kind__fine" data-testid="compat-fine-{kind.id}">{$t('activation.report.fine')}</p>
      {/if}
      {#each [{ key: 'failing', list: kind.failing, total: kind.failingTotal }, { key: 'released', list: kind.released, total: kind.releasedTotal }] as part (part.key)}
        {#if part.total > 0}
          <h4 class="kind__part" id="compat-{kind.id}-{part.key}">
            {$t(`activation.report.${part.key}`, { count: part.total })}
          </h4>
          <p class="kind__lede">{$t(`activation.report.${part.key}.lede`)}</p>
          <GridTable
            caption={$t(`activation.report.${part.key}`, { count: part.total })}
            heads={[
              $t('activation.report.document'),
              $t('activation.report.state'),
              $t('activation.report.problems'),
            ]}
            testId="compat-{kind.id}-{part.key}"
            compact
          >
            {#each part.list as document (document.id)}
              <tr data-testid="compat-document-{document.id}">
                <th scope="row">
                  {#if document.title !== null && document.address !== null}
                    <Link href={document.address}>{document.title}</Link>
                  {:else}
                    <span class="kind__hidden">{$t('activation.report.hidden')}</span>
                  {/if}
                </th>
                <td data-label={$t('activation.report.state')}>
                  <span class="cell">
                    {#if document.state}
                      <StatusLabel
                        tone={part.key === 'released' ? 'sealed' : 'neutral'}
                        label={stateWord(document.state)}
                      />
                    {/if}
                    {#if document.version !== undefined}
                      <span class="kind__version">
                        {$t('activation.report.version', { version: document.version })}
                      </span>
                    {/if}
                  </span>
                </td>
                <td data-label={$t('activation.report.problems')}>
                  <span class="cell cell--lines">
                    {#each problems(kind.id, document) as line, index (index)}
                      <span>{line}</span>
                    {/each}
                  </span>
                </td>
              </tr>
            {/each}
          </GridTable>
          {#if part.total > part.list.length}
            <p class="kind__more" data-testid="compat-more-{kind.id}-{part.key}">
              {$t('activation.report.more', { shown: part.list.length, total: part.total })}
            </p>
          {/if}
        {/if}
      {/each}
    </section>
  {/each}
</div>

<style>
  .report {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
  }

  .kind__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .kind__checked,
  .kind__fine,
  .kind__lede,
  .kind__more {
    max-inline-size: var(--measure);
    margin-block-start: var(--space-1);
    color: var(--color-text-secondary);
  }

  .kind__part {
    margin-block-start: var(--space-5);
    font-size: var(--text-md);
    line-height: var(--line-height-md);
    font-weight: var(--weight-semibold);
  }

  .kind__lede {
    margin-block-end: var(--space-3);
  }

  .kind__hidden,
  .kind__version {
    color: var(--color-text-muted);
  }

  .cell {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-1) var(--space-3);
  }

  .cell--lines {
    flex-direction: column;
    align-items: flex-start;
  }
</style>
