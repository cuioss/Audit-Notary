<script lang="ts">
  import type { LabelsAnswer, OtmMitigation, OtmThreat } from '../../api/types';
  import { labelsOf, valueLabel } from '../../choices/choices';
  import { formatList } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import {
    issuesText,
    MITIGATION_STATUS_LABELS,
    riskOf,
    THREAT_CATEGORY_LABELS,
    THREAT_STATUS_LABELS,
    treatmentOf,
  } from '../../threats/model';

  /**
   * One side of the change of a threat or a countermeasure in the diff of a release: what the entry says, in the words of
   * the domain (its name, its description, its status, the risk reduction of a countermeasure, the threat it treats, the issues), and "gone" for an entry that the
   * release removes. A threat that was transferred names the risk it became.
   */
  interface Props {
    /** The kind of entry: `threats` or `mitigations`. */
    list: 'threats' | 'mitigations';
    /** The entry; `null` for the side on which it does not exist. */
    entry: unknown;
    /** The statuses of a threat the schema of the model declares (`threatStatusesOf`). */
    statuses: readonly string[];
    /** The served labels of the threat models, or nothing while they are not read: a value is then its plain id. */
    labels: LabelsAnswer | null;
  }

  let { list, entry, statuses, labels }: Props = $props();

  /** @returns the words of a value of the field whose served labels the key names */
  function wordsOf(value: string, field: string): string {
    return valueLabel(value, labelsOf(labels, field), $currentLocale);
  }

  let threat = $derived(list === 'threats' && entry ? (entry as OtmThreat) : null);
  let risk = $derived(threat ? riskOf(threat.attributes.transferred) : null);
  let mitigation = $derived(list === 'mitigations' && entry ? (entry as OtmMitigation) : null);
</script>

<span class="entry" data-testid="diff-entry">
  {#if threat}
    <span class="entry__name">{threat.name}</span>
    <span class="entry__line">
      {wordsOf(treatmentOf(threat.attributes.status, statuses), THREAT_STATUS_LABELS)}
    </span>
    <span class="entry__line">
      {$t('threats.likelihood')}: {threat.risk.likelihood}, {$t('threats.impact')}: {threat.risk
        .impact}
    </span>
    {#if threat.description}
      <span class="entry__line">{$t('threats.field.description')}: {threat.description}</span>
    {/if}
    {#if threat.categories && threat.categories.length > 0}
      <span class="entry__line">
        {formatList(
          threat.categories.map((name) => wordsOf(name, THREAT_CATEGORY_LABELS)),
          $currentLocale,
        )}
      </span>
    {/if}
    {#if risk}
      <span class="entry__line">{$t('threats.transferred')} {risk.id}</span>
    {/if}
  {:else if mitigation}
    <span class="entry__name">{mitigation.name}</span>
    <span class="entry__line">
      {$t('threats.mitigation.of', { threat: mitigation.attributes.threat })}
    </span>
    <span class="entry__line">
      {$t('threats.mitigation.reduction')}: {mitigation.riskReduction}
    </span>
    {#if mitigation.description}
      <span class="entry__line">{$t('threats.field.description')}: {mitigation.description}</span>
    {/if}
    <span class="entry__line">
      {mitigation.attributes.status
        ? wordsOf(mitigation.attributes.status, MITIGATION_STATUS_LABELS)
        : $t('threats.mitigation.col.status.none')}
    </span>
    {#if mitigation.attributes.issues && mitigation.attributes.issues.length > 0}
      <span class="entry__line">
        {$t('threats.mitigation.col.issues')}: {issuesText(mitigation.attributes.issues)}
      </span>
    {/if}
  {:else}
    <span class="entry__line">{$t('threats.diff.gone')}</span>
  {/if}
</span>

<style>
  .entry {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .entry__name {
    font-family: var(--font-serif);
    font-weight: var(--weight-semibold);
  }

  .entry__line {
    font-size: var(--text-sm);
  }
</style>
