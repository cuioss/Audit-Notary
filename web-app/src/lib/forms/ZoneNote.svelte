<script lang="ts">
  import { t } from '../i18n';
  import { browserTimeZone } from './dateTime';

  /**
   * The line that names the time zone of a form's date-and-time fields (AUN-WEB-4, Values): said once, above the first
   * field of a form or of a row editor that holds at least one such field. Each of those fields refers to it by `id`
   * (`aria-describedby`), so a screen reader hears the zone with the field and the page shows the sentence once.
   */
  interface Props {
    /** The id the date-and-time fields refer to. */
    id: string;
  }

  let { id }: Props = $props();

  const zone = browserTimeZone();
</script>

<p class="zone-note" {id} data-testid="form-zone-note">{$t('form.date.zone', { zone })}</p>

<style>
  .zone-note {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    color: var(--color-text-muted);
  }
</style>
