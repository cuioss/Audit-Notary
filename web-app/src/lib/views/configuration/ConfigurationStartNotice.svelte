<script lang="ts">
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import { apiClient } from '../../api/client';
  import type { ConfigurationRead } from '../../api/types';
  import {
    canConfigure,
    configurationAddress,
    headKindOf,
    type HeadKind,
  } from '../../configuration/model';
  import { formatDateTime } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { session } from '../../stores/app';

  /**
   * What the start page says to a configuration administrator about the configuration (UC-OPS-1, UC-OPS-6; rest-api.adoc, The
   * Empty Installation): an installation that has none yet, a latest change that was not applied, a latest change written by
   * a newer version. Each leads to the editor in words. Nothing is said while the latest change is the one in force, and a
   * person without the right to administer the configuration sees nothing and asks for nothing.
   */
  interface Props {
    /**
     * Whether the notice asks for attention (a change that was not applied, or one of a newer version), bindable: the start
     * page then leaves out its calm figure, which would contradict it.
     */
    attention?: boolean;
  }

  let { attention = $bindable(false) }: Props = $props();

  let read = $state<ConfigurationRead | null>(null);
  let kind = $derived<HeadKind>(read ? headKindOf(read) : 'current');
  let allowed = $derived(canConfigure($session));

  $effect(() => {
    attention = read !== null && kind !== 'current' && kind !== 'empty';
  });

  /** The number of the latest read: the answer of an older one, a result or a failure, is dropped. */
  let latest = 0;

  async function load(): Promise<void> {
    const request = ++latest;
    try {
      const next = await apiClient.getConfiguration();
      if (request === latest) read = next;
    } catch {
      // The notice is an addition to the start page: a read that fails leaves it out.
      if (request === latest) read = null;
    }
  }

  // The right is read from the session, which is refreshed while the page stays open: the notice and its subscription follow it.
  $effect(() => {
    if (!allowed) {
      latest++;
      read = null;
      return;
    }
    void load();
    const stop = apiClient.subscribeEvents((event) => {
      if (event === 'configuration-applied') void load();
    });
    return () => {
      // What is still on its way no longer concerns the page.
      latest++;
      stop();
    };
  });
</script>

{#if read && kind !== 'current'}
  <div class="start-notice" data-testid="configuration-notice" data-kind={kind}>
    <Notice
      tone={kind === 'empty' ? 'info' : 'attention'}
      title={$t(`configuration.start.${kind}.title`, {
        time: read.head ? formatDateTime(read.head.at, $currentLocale) : '',
        version: read.head?.applicationVersion ?? '',
      })}
      body={$t(`configuration.start.${kind}.body`)}
    >
      {#snippet actions()}
        <Link href={configurationAddress()} look="primary" data-testid="configuration-notice-open">
          {$t(kind === 'empty' ? 'configuration.start.open-empty' : 'configuration.start.open')}
        </Link>
      {/snippet}
    </Notice>
  </div>
{/if}

<style>
  .start-notice {
    max-inline-size: 68rem;
  }
</style>
