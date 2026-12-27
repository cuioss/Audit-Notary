<script lang="ts">
  import GridTable from '../../components/GridTable.svelte';
  import Link from '../../components/Link.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import {
    PROTECTION_DIMENSIONS,
    type CatalogEntryRead,
    type Dependency,
    type EffectiveNeeds,
    type ProtectionNeeds,
  } from '../../api/types';
  import { entryName, nameOfRef, refAddress } from '../../catalogs/catalogs';
  import { catalogReference, parseCatalogReference, referenceId } from '../../catalogs/reference';
  import { labelsOf, valueLabel } from '../../choices/choices';
  import { servedLabels } from '../../choices/served.svelte';
  import { currentLocale, t } from '../../i18n';
  import { protectionLevelLabels } from '../../reports/reports';

  /**
   * What a service's protection needs come to once its dependencies are read (UC-CAT-3, AUN-DIR-5): the needs stored on
   * the service beside the effective ones, the dependency that decides each dimension, and the dependencies as the chain
   * `service › depends on`, each with its reason to count or not. Read from the saved entry; a change that is not saved
   * yet is not in it.
   */
  interface Props {
    /** The saved entry of the service. */
    entry: CatalogEntryRead;
    /** What its dependencies come to. */
    effective: EffectiveNeeds;
    /** The needs stored on the service itself. */
    stored: Partial<ProtectionNeeds>;
  }

  let { entry, effective, stored }: Props = $props();

  let own = $derived({ ref: catalogReference('service', entry.id), name: entry.name });
  /**
   * The names of the dependencies by reference in the user's language, built once per reading, not searched for every
   * row.
   */
  let names = $derived(
    new Map(
      effective.dependencies.map((item) => [
        item.ref,
        entryName(item.name, $currentLocale, referenceId(item.ref)),
      ]),
    ),
  );

  /**
   * @param ref a reference
   * @returns the words for a reference: this service, or the name of the entry it names
   */
  function who(ref: string): string {
    if (ref === own.ref) return $t('catalogs.needs.itself');
    return names.get(ref) ?? nameOfRef(ref, own, effective, $currentLocale);
  }

  /** The words of the levels of a protection need, as the directory serves them. */
  const directoryLabels = servedLabels('directory');

  /**
   * @param level a level, or nothing when the service holds none
   * @param dimension the dimension the level is of
   * @returns its words
   */
  function levelText(level: string | undefined, dimension: string): string {
    return level
      ? valueLabel(
          level,
          labelsOf(directoryLabels.current, protectionLevelLabels(dimension)),
          $currentLocale,
        )
      : $t('catalogs.needs.level-none');
  }

  /**
   * @param dependency a dependency
   * @returns the word that says whether it counts, and why not when it does not
   */
  function stateOf(dependency: Dependency): { tone: 'neutral' | 'attention'; label: string } {
    if (dependency.counts) return { tone: 'neutral', label: $t('catalogs.depends.counts') };
    if (dependency.retired) {
      return { tone: 'attention', label: $t('catalogs.depends.not-counted.retired') };
    }
    return {
      tone: 'neutral',
      label:
        parseCatalogReference(dependency.ref)?.catalog === 'external'
          ? $t('catalogs.depends.not-counted.external')
          : $t('catalogs.depends.not-counted.unknown'),
    };
  }
</script>

<section class="needs" data-testid="service-needs">
  <h2 class="needs__title">{$t('catalogs.needs.title')}</h2>
  <p class="needs__note">{$t('catalogs.needs.note')}</p>

  <GridTable
    caption={$t('catalogs.needs.title')}
    heads={[
      $t('catalogs.needs.dimension'),
      $t('catalogs.needs.stored'),
      $t('catalogs.needs.effective'),
      $t('catalogs.needs.decided-by'),
    ]}
    testId="needs-table"
  >
    {#each PROTECTION_DIMENSIONS as dimension (dimension)}
      {@const decider = effective.decidedBy[dimension]}
      <tr data-testid="needs-{dimension}">
        <th scope="row">{$t(`catalogs.dimension.${dimension}`)}</th>
        <td data-label={$t('catalogs.needs.stored')}>{levelText(stored[dimension], dimension)}</td>
        <td data-label={$t('catalogs.needs.effective')}>
          <span class="needs__figure"
            >{levelText(effective.protectionNeeds[dimension], dimension)}</span
          >
        </td>
        <td data-label={$t('catalogs.needs.decided-by')}>
          {#if decider === own.ref}
            {who(decider)}
          {:else if refAddress(decider)}
            <Link href={refAddress(decider) ?? ''}>{who(decider)}</Link>
          {:else}
            {who(decider)}
          {/if}
        </td>
      </tr>
    {/each}
  </GridTable>

  <h2 class="needs__title needs__title--spaced">{$t('catalogs.depends.title')}</h2>
  {#if effective.dependencies.length === 0}
    <p class="needs__note" data-testid="depends-none">{$t('catalogs.depends.none')}</p>
  {:else}
    <p class="needs__note">{$t('catalogs.depends.note')}</p>
    <GridTable
      caption={$t('catalogs.depends.title')}
      heads={[
        $t('catalogs.depends.service'),
        $t('catalogs.depends.via'),
        $t('catalogs.depends.needs'),
        $t('catalogs.depends.state'),
      ]}
      testId="depends-table"
    >
      {#each effective.dependencies as dependency (dependency.ref)}
        {@const state = stateOf(dependency)}
        <tr data-testid="depends-{dependency.ref}">
          <th scope="row" style:--depth={dependency.depth - 1}>
            <span class="needs__name">
              {#if refAddress(dependency.ref)}
                <Link href={refAddress(dependency.ref) ?? ''}>{names.get(dependency.ref)}</Link>
              {:else}
                {names.get(dependency.ref)}
              {/if}
            </span>
          </th>
          <td data-label={$t('catalogs.depends.via')}>{who(dependency.via)}</td>
          <td data-label={$t('catalogs.depends.needs')}>
            {#if dependency.protectionNeeds}
              {@const needs = dependency.protectionNeeds}
              <dl class="levels">
                {#each PROTECTION_DIMENSIONS as dimension (dimension)}
                  <div>
                    <dt>{$t(`catalogs.dimension.${dimension}`)}</dt>
                    <dd>{levelText(needs[dimension], dimension)}</dd>
                  </div>
                {/each}
              </dl>
            {:else}
              <span class="needs__note">{$t('catalogs.needs.level-none')}</span>
            {/if}
          </td>
          <td data-label={$t('catalogs.depends.state')}>
            <!-- The reasons are sentences: they wrap inside the cell instead of widening the page on a phone. -->
            <StatusLabel tone={state.tone} label={state.label} wrap />
          </td>
        </tr>
      {/each}
    </GridTable>
  {/if}
</section>

<style>
  .needs {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding-block-start: var(--space-8);
    margin-block-start: var(--space-8);
    border-block-start: 1px solid var(--color-border);
  }

  .needs__title {
    font-family: var(--font-serif);
    font-size: var(--text-lg);
    line-height: var(--line-height-lg);
    font-weight: var(--weight-semibold);
  }

  .needs__title--spaced {
    margin-block-start: var(--space-6);
  }

  .needs__note {
    max-inline-size: var(--measure);
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .needs__figure {
    font-family: var(--font-serif);
    font-weight: var(--weight-semibold);
  }

  /* A dependency of a dependency stands indented under it, so the chain reads as one. */
  .needs__name {
    display: block;
    padding-inline-start: calc(var(--depth, 0) * var(--space-5));
  }

  /* The three dimensions as two aligned columns; a line is never broken between its term and its level. */
  .levels {
    display: grid;
    grid-template-columns: auto auto;
    justify-content: start;
    gap: 2px var(--space-2);
    font-size: var(--text-sm);
    white-space: nowrap;
  }

  .levels div {
    display: contents;
  }

  .levels dt {
    color: var(--color-text-muted);
  }

  .levels dt::after {
    content: ':';
  }
</style>
