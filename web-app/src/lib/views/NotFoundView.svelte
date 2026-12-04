<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import Link from '../components/Link.svelte';
  import { t } from '../i18n';
  import DashboardPage from '../templates/DashboardPage.svelte';

  /**
   * The answer for an address that names no view (AUN-WEB-3). The page's title alone says "Address not found": the calm
   * block under it carries the sentence and the way home, not the same words a second time as a heading of its own.
   */
</script>

<DashboardPage title={$t('error.not-found.title')} testId="not-found-view">
  <section class="missing" aria-label={$t('error.not-found.title')}>
    <span class="missing__icon"><Icon name="state.alert" size={24} /></span>
    <p class="missing__body">{$t('error.not-found.body')}</p>
    <div class="missing__acts">
      <Link href="/">{$t('error.not-found.home')}</Link>
    </div>
  </section>
</DashboardPage>

<style>
  /* The look of an empty state, without its title: the page's own heading names the answer. */
  .missing {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-12) var(--space-6);
    text-align: center;
    color: var(--color-text-secondary);
  }

  .missing__icon {
    color: var(--color-text-muted);
  }

  .missing__body {
    max-inline-size: 40ch;
  }

  .missing__acts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    margin-block-start: var(--space-4);
    /* A link as the act of the block is a target like a button (the custom properties of `Link`). */
    --link-display: inline-flex;
    --link-min-block-size: 44px;
  }
</style>
