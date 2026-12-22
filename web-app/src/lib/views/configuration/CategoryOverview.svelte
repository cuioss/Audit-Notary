<script lang="ts">
  import GridTable from '../../components/GridTable.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { DefinitionRow, JsonObject } from '../../api/types';
  import { categoryName, kindName } from '../../documents/categories';
  import { isObject } from '../../forms/schema';
  import { formatList } from '../../format';
  import { currentLocale, messagesStore, t } from '../../i18n';

  /**
   * The categories at a glance (UC-KND-5; rest-api.adoc, decided provisionally, point 119): which categories the value being
   * edited switches on, which of their document types it leaves out, and what each document type needs, so that a switch is
   * made knowing what depends on it. The switches themselves are the rows of the list of categories in the form above; this
   * reads them and writes nothing. A category that is not listed is off, and so is a listed category whose row is marked
   * `"off": true` (rest-api.adoc, the category write schema); a row without that member is on.
   */
  interface Props {
    /** Every category of the installation. */
    definitions: DefinitionRow[];
    /** The value being edited. */
    value: JsonObject;
  }

  let { definitions, value }: Props = $props();

  /**
   * What the value says of each listed category: the document types it leaves out and whether its row is marked off. A
   * category that is not listed has no entry.
   */
  let switched = $derived.by(() => {
    const result = new Map<string, { left: Set<string>; off: boolean }>();
    const rows = Array.isArray(value.categories) ? value.categories : [];
    for (const row of rows) {
      if (!isObject(row) || typeof row.id !== 'string') continue;
      const left = Array.isArray(row['exclude-kinds']) ? row['exclude-kinds'] : [];
      result.set(row.id, {
        left: new Set(left.filter((kind): kind is string => typeof kind === 'string')),
        off: row.off === true,
      });
    }
    return result;
  });

  /**
   * @param category a category
   * @param kindId one of its document types
   * @param left the document types the category leaves out
   * @returns the words of a document type: its name, what it needs, and that it is left out
   */
  function kindLine(
    category: DefinitionRow,
    kindId: string,
    left: Set<string> | undefined,
  ): string {
    const kind = category.kinds.find((candidate) => candidate.id === kindId);
    if (!kind) return kindId;
    const name = kindName($messagesStore, category.id, kind.id);
    const needs = kind.requires.map((required) => kindName($messagesStore, category.id, required));
    const base =
      needs.length === 0
        ? name
        : $t('configuration.categories.needs', {
            kind: name,
            needs: formatList(needs, $currentLocale),
          });
    return left?.has(kind.id) ? $t('configuration.categories.left-out', { kind: base }) : base;
  }
</script>

{#if definitions.length > 0}
  <section class="glance" aria-labelledby="configuration-glance" data-testid="category-overview">
    <h2 class="glance__title" id="configuration-glance">
      {$t('configuration.categories.title')}
    </h2>
    <p class="glance__lede">{$t('configuration.categories.lede')}</p>
    <GridTable
      caption={$t('configuration.categories.caption')}
      heads={[
        $t('configuration.categories.category'),
        $t('configuration.categories.state'),
        $t('configuration.categories.kinds'),
      ]}
      testId="category-overview-table"
    >
      {#each definitions as category (category.id)}
        {@const listed = switched.get(category.id)}
        {@const left = listed?.left}
        {@const on = listed !== undefined && !listed.off}
        <tr data-testid="category-overview-{category.id}">
          <th scope="row">{categoryName($messagesStore, category.id)}</th>
          <td data-label={$t('configuration.categories.state')}>
            <span class="cell">
              <StatusLabel
                tone={on ? 'success' : 'neutral'}
                label={$t(on ? 'definition.state.on' : 'definition.state.off')}
              />
            </span>
          </td>
          <td data-label={$t('configuration.categories.kinds')}>
            <span class="cell">
              {#each category.kinds as kind (kind.id)}
                <span class="cell__line">{kindLine(category, kind.id, left)}</span>
              {/each}
            </span>
          </td>
        </tr>
      {/each}
    </GridTable>
  </section>
{/if}

<style>
  .glance {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .glance__title {
    font-family: var(--font-serif);
    font-size: var(--text-xl);
    line-height: var(--line-height-xl);
  }

  .glance__lede {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .cell {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
</style>
