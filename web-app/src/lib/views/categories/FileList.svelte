<script lang="ts" module>
  /** One file of the definition in the list of the editor. */
  export interface FileEntry {
    /** The path of the file below the category's directory. */
    path: string;
    /** What the file is for, in words. */
    label: string;
    /** How many problems of the last check stand in the file; the ones to fix mark it. */
    errors: number;
  }
</script>

<script lang="ts">
  import Link from '../../components/Link.svelte';
  import ReasonBadge from '../../components/ReasonBadge.svelte';
  import { t } from '../../i18n';

  /**
   * The files of a category as a list of links, one per address: a file is chosen by the `file` of the address, so a link to
   * a file survives a reload. The file shown says so with `aria-current`; a file with errors carries the box that means
   * "needs you", with how many.
   */
  interface Props {
    /** The files in the order of the layout. */
    files: FileEntry[];
    /** The path of the file shown. */
    current: string;
    /** The address of a file. */
    addressOf: (path: string) => string;
    /** The accessible name of the list. */
    label: string;
  }

  let { files, current, addressOf, label }: Props = $props();
</script>

<nav aria-label={label} data-testid="file-list">
  <ul class="files">
    {#each files as file (file.path)}
      <li class="files__item" class:files__item--current={file.path === current}>
        <Link
          href={addressOf(file.path)}
          quiet
          aria-current={file.path === current ? 'page' : undefined}
          data-testid="file-{file.path}"
        >
          <span class="files__name">{file.label}</span>
          {#if file.errors > 0}
            <ReasonBadge label={$t('definition.files.errors', { count: file.errors })} />
          {/if}
        </Link>
      </li>
    {/each}
  </ul>
</nav>

<style>
  .files {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-4);
    list-style: none;
  }

  .files__item :global(.link) {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    min-block-size: 32px;
    padding-block: var(--space-1);
    border-block-end: 2px solid transparent;
    color: var(--color-text-secondary);
  }

  .files__item :global(.link:hover) {
    color: var(--color-text-primary);
  }

  .files__item--current :global(.link) {
    color: var(--color-text-primary);
    font-weight: var(--weight-semibold);
    border-block-end-color: var(--color-brand);
  }

  @media (max-width: 767px) {
    .files__item :global(.link) {
      min-block-size: 44px;
    }
  }
</style>
