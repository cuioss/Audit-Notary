<script lang="ts">
  import Dumbbell, { type DumbbellRow } from '../../components/Dumbbell.svelte';
  import type { SammComparison, SammModel } from '../../api/types';
  import { currentLocale, t } from '../../i18n';
  import { slotOf } from '../../reports/chart';
  import { bindingLang } from '../../samm/language';
  import { formatDelta, formatScore } from '../../samm/scores';

  /**
   * The change of each business function between two released assessments (AUN-SAMM-5), drawn as the reports draw the
   * same change (`Dumbbell`): the earlier score a ring, the later a filled dot, the bar between them in the series colour
   * of the business function (by its place in the model), in the comparison's order. Every row says its two scores and the change in words, so no value
   * depends on a colour. The chart asks the width of the sheet it stands in, not the window's.
   */
  interface Props {
    comparison: SammComparison;
    model: SammModel;
    /** The words for the ring: the earlier assessment. */
    fromLabel: string;
    /** The words for the dot: the later assessment. */
    toLabel: string;
  }

  let { comparison, model, fromLabel, toLabel }: Props = $props();

  let rows: DumbbellRow[] = $derived(
    comparison.functions.map((change): DumbbellRow => ({
      id: change.id,
      label: model.functions.find((fn) => fn.id === change.id)?.name ?? change.id,
      from: change.from,
      to: change.to,
      values: $t('samm.since.row', {
        from: formatScore(change.from, $currentLocale),
        to: formatScore(change.to, $currentLocale),
      }),
      change: formatDelta(change.delta, $currentLocale),
      level: 0,
      // The colour belongs to the business function, by its place in the model: a comparison that holds fewer functions
      // shifts no colour onto another function. A function the model does not know is drawn without a slot.
      slot: slotOf(model.functions.findIndex((fn) => fn.id === change.id)) ?? undefined,
      // The name is a text of the model: it keeps the model's language (`bindingLang`).
      lang: bindingLang(model.language, $currentLocale),
    })),
  );
</script>

<Dumbbell
  {rows}
  max={3}
  {fromLabel}
  {toLabel}
  label={$t('reports.compare.chart', { from: fromLabel, to: toLabel })}
  testId="since-list"
/>
