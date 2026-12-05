<script lang="ts">
  import EmptyState from '../components/EmptyState.svelte';
  import Link from '../components/Link.svelte';
  import { t } from '../i18n';
  import DashboardPage from '../templates/DashboardPage.svelte';

  /**
   * The answer for an address that names no view (AUN-WEB-3). The page's title alone says "Address not found": the calm
   * block under it is an empty state without a title of its own, carrying the sentence and the way home, so the same
   * words are not heard a second time as a heading or as the name of a region.
   */
</script>

<DashboardPage title={$t('error.not-found.title')} testId="not-found-view">
  <EmptyState icon="state.alert" body={$t('error.not-found.body')} testId="not-found">
    {#snippet actions()}
      <Link href="/">{$t('error.not-found.home')}</Link>
    {/snippet}
  </EmptyState>
</DashboardPage>
