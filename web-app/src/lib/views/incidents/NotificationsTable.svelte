<script lang="ts">
  import GridTable from '../../components/GridTable.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import StatusLabel from '../../components/StatusLabel.svelte';
  import type { CatalogEntry, IncidentDeadline, JsonObject, JsonSchema } from '../../api/types';
  import { catalogLabel } from '../../choices/choices';
  import { parseCatalogReference } from '../../catalogs/reference';
  import { useFormServices } from '../../forms/services';
  import { labelOf } from '../../forms/texts';
  import { formatDateTime } from '../../format';
  import {
    deadlineJudges,
    deadlineOfNotification,
    INCIDENT_CATEGORY,
    notificationRows,
    partKind,
  } from '../../incidents/model';
  import { currentLocale, messagesStore, t } from '../../i18n';

  /**
   * The notices of an incident that were sent (UC-IR-2): one row for each named member of the part `notifications` and for
   * every entry of its lists, with the time, the recipient (an office or an organisation, never a person), the channel and
   * the reference the authority gave. A notice that meets a deadline says where that deadline stands, so the table
   * answers "was it in time" without the clock beside it.
   *
   * The table only reads; a notice is recorded in the form below it.
   */
  interface Props {
    /** The value of the part `notifications`, with the person's changes that are not saved. */
    value: JsonObject | undefined;
    /** The schema of the part, which names the notices and their order. */
    schema: JsonSchema;
    /** The deadlines of the incident. */
    deadlines: IncidentDeadline[];
  }

  let { value, schema, deadlines }: Props = $props();

  const kind = partKind('notifications');

  let rows = $derived(notificationRows(value, schema));

  const services = useFormServices();
  /** The catalogs the recipients and channels of the rows refer into (`external`, `notification-channel`). */
  let catalogs = $derived([
    ...new Set(
      rows
        .flatMap((row) => [row.recipient, row.channel])
        .map((reference) => parseCatalogReference(reference)?.catalog)
        .filter((catalog): catalog is string => catalog !== undefined),
    ),
  ]);
  /** The entries of those catalogs as they are read, retired ones included. */
  let entries = $state.raw<Record<string, CatalogEntry[]>>({});
  $effect(() => {
    let live = true;
    for (const catalog of catalogs) {
      void services.catalog(catalog).then((answer) => {
        if (live && answer.state === 'found') entries = { ...entries, [catalog]: answer.value };
      });
    }
    return () => {
      live = false;
    };
  });

  /**
   * @param reference a catalog reference, or a text the row holds
   * @returns the name of the entry it refers to in the user's language; its id while the catalog is not read, and the
   * text itself for one that is no reference
   */
  function entryWords(reference: string): string {
    const parts = parseCatalogReference(reference);
    if (!parts) return reference;
    return catalogLabel(parts.id, entries[parts.catalog] ?? [], $currentLocale);
  }
</script>

{#if rows.length === 0}
  <p class="meta" data-testid="notifications-none">{$t('incidents.notifications.none')}</p>
{:else}
  <GridTable
    caption={$t('incidents.notifications.table')}
    heads={[
      $t('incidents.notifications.col.notice'),
      $t('incidents.notifications.col.sent'),
      $t('incidents.notifications.col.recipient'),
      $t('incidents.notifications.col.channel'),
      $t('incidents.notifications.col.deadline'),
    ]}
    testId="notifications-table"
  >
    {#each rows as row (row.key)}
      {@const deadline = deadlineOfNotification(row, deadlines)}
      <tr data-testid="notification-{row.key.replaceAll('/', '-')}">
        <th scope="row">
          {labelOf($messagesStore, INCIDENT_CATEGORY, kind, [row.member], row.member)}
          {#if row.element !== null}
            <span class="meta"
              >{$t('incidents.notifications.number', { number: row.element + 1 })}</span
            >
          {/if}
        </th>
        <td data-label={$t('incidents.notifications.col.sent')}>
          <span class="cell">
            <time datetime={row.sentAt}>{formatDateTime(row.sentAt, $currentLocale)}</time>
            {#if row.reference}
              <span class="meta">
                {$t('incidents.notifications.reference', { reference: row.reference })}
              </span>
            {/if}
          </span>
        </td>
        <td data-label={$t('incidents.notifications.col.recipient')}>
          <span class="cell">
            {entryWords(row.recipient)}
            {#if row.comment}<span class="meta">{row.comment}</span>{/if}
          </span>
        </td>
        <td data-label={$t('incidents.notifications.col.channel')}>
          {entryWords(row.channel)}
        </td>
        <td data-label={$t('incidents.notifications.col.deadline')}>
          {#if deadline === null}
            <span class="meta">{$t('incidents.notifications.no-deadline')}</span>
          {:else if !deadlineJudges(row, deadline)}
            <!-- The notice was added or changed since the last save: the status is that of the saved one, not of this. -->
            <span class="meta" data-testid="notification-unsaved">
              {$t('incidents.notifications.unsaved')}
            </span>
          {:else if deadline.status === 'MISSED' && deadline.sentAt === null}
            <ReasonBadge tone="danger" label={$t('incidents.clock.status.MISSED')} />
          {:else if deadline.status === 'MISSED'}
            <StatusLabel tone="danger" label={$t('incidents.notifications.late')} />
          {:else}
            <StatusLabel
              tone={deadline.status === 'MET' ? 'success' : 'running'}
              label={$t(`incidents.clock.status.${deadline.status}`)}
            />
          {/if}
        </td>
      </tr>
    {/each}
  </GridTable>
{/if}

<style>
  .meta {
    display: block;
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }

  .cell {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }
</style>
