<script lang="ts">
  import Link from '../../components/Link.svelte';
  import type { Revision } from '../../api/types';
  import { versionOfTag } from '../../documents/history';
  import { t } from '../../i18n';
  import { neighbourPairs, releasesOf } from '../../isms/model';

  /**
   * The block of the margin that leads to the comparison of two releases (UC-ISMS-1, UC-ISMS-2): from the second release on,
   * the comparison of the two latest; before it, the sentence that a comparison needs two. It is drawn once the revisions
   * are read, never before, so that a document with releases is not said to have fewer.
   */
  interface Props {
    /** The revisions of the document, newest first; `null` while they are read or when they could not be listed. */
    revisions: Revision[] | null;
    /** The address of the comparison of two releases of the document. */
    address: (from: string, to: string) => string;
  }

  let { revisions, address }: Props = $props();

  let latestPair = $derived(neighbourPairs(releasesOf(revisions))[0] ?? null);
</script>

{#if revisions !== null}
  <section class="block" data-testid="compare-block">
    <h2 class="block__title">{$t('isms.compare.title')}</h2>
    {#if latestPair}
      <Link
        href={address(latestPair.from.ref, latestPair.to.ref)}
        look="secondary"
        data-testid="compare-link"
      >
        {$t('isms.compare.link', {
          from: versionOfTag(latestPair.from.tag ?? latestPair.from.ref),
          to: versionOfTag(latestPair.to.tag ?? latestPair.to.ref),
        })}
      </Link>
    {:else}
      <p class="block__text" data-testid="compare-none">{$t('isms.compare.none')}</p>
    {/if}
  </section>
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }

  .block__title {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .block__text {
    font-size: var(--text-xs);
    line-height: var(--line-height-xs);
    color: var(--color-text-secondary);
  }

  @media (max-width: 599px) {
    .block :global(a.link) {
      min-block-size: 44px;
    }
  }
</style>
