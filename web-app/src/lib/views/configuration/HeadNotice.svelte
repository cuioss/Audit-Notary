<script lang="ts">
  import Notice from '../../components/Notice.svelte';
  import type { ConfigurationRead } from '../../api/types';
  import { headKindOf, violationLine, worded } from '../../configuration/model';
  import { formatDateTime } from '../../format';
  import { currentLocale, t } from '../../i18n';

  /**
   * What the state of the configuration asks the page to say before the form (UC-OPS-6, AUN-CONF-4, AUN-CONF-5): a head that was
   * rejected, with the rules it broke or the reason in words, a head written by a newer version, and an installation
   * without a configuration. The form shows what is in force in all of them; the save is made on top of the head. Nothing is
   * said while the head is the one in force.
   */
  interface Props {
    /** The configuration as read. */
    read: ConfigurationRead;
    /** The catalogue with the names of the document types, for the words of the rules a head broke. */
    messages: Record<string, string>;
  }

  let { read, messages }: Props = $props();

  let kind = $derived(headKindOf(read));
  let head = $derived(read.head);
  let when = $derived(head ? formatDateTime(head.at, $currentLocale) : '');
  let lines = $derived(
    (head?.violations ?? []).map((violation) =>
      violationLine(worded(violation, read.value, messages, $t), messages, $t),
    ),
  );
</script>

{#if kind === 'rejected' || kind === 'empty-rejected'}
  <div data-testid="head-notice" data-kind={kind}>
    <Notice
      tone="attention"
      title={$t('configuration.head.rejected.title', { time: when })}
      body={`${$t(`configuration.head.reason.${head?.reason ?? 'INVALID'}`)} ${$t(
        kind === 'rejected'
          ? 'configuration.head.rejected.how'
          : 'configuration.head.rejected.how-empty',
      )}`}
    />
    {#if lines.length > 0}
      <ul class="lines" data-testid="head-violations">
        {#each lines as line, index (index)}
          <li>
            {#if line.place !== ''}<span class="lines__place">{line.place}</span>{/if}
            {line.text}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{:else if kind === 'newer'}
  <div data-testid="head-notice" data-kind="newer">
    <Notice
      tone="attention"
      title={$t('configuration.head.newer.title', {
        version: head?.applicationVersion ?? '',
        time: when,
      })}
      body={$t('configuration.head.newer.body')}
    />
  </div>
{:else if kind === 'empty'}
  <div data-testid="head-notice" data-kind="empty">
    <Notice
      tone="info"
      title={$t('configuration.head.empty.title')}
      body={$t('configuration.head.empty.body')}
    />
  </div>
{/if}

<style>
  .lines {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    margin-block-start: var(--space-3);
    padding-inline-start: var(--space-6);
    list-style: disc;
    font-size: var(--text-sm);
  }

  .lines__place {
    margin-inline-end: var(--space-2);
    font-weight: var(--weight-medium);
  }
</style>
