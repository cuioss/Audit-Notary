<script lang="ts">
  import '../styles/base.css';
  import { onMount, type Snippet } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import Button from '../lib/components/Button.svelte';
  import Notice from '../lib/components/Notice.svelte';
  import Wordmark from '../lib/brand/Wordmark.svelte';
  import { catalogueReady, t, watchStoredLocale } from '../lib/i18n';
  import FailedReads from '../lib/components/FailedReads.svelte';
  import { isOutsideShell, parseAddress, routeTitleKey } from '../lib/routes';
  import AccessNotices from '../lib/shell/AccessNotices.svelte';
  import LiveRegions from '../lib/shell/LiveRegions.svelte';
  import AppShell from '../lib/shell/AppShell.svelte';
  import ConfirmationNotice from '../lib/shell/ConfirmationNotice.svelte';
  import { placeOf } from '../lib/shell/place';
  import { boot, bootOutsideShell, bootPhase, session, status } from '../lib/stores/app';
  import { railFailures } from '../lib/stores/rail';
  import { applyTheme, readThemeChoice, watchStoredTheme, watchSystemTheme } from '../lib/theme';

  /**
   * The root of the app: theme, start (status, texts, session, event stream), the first-login rule
   * (AUN-DIR-2) and the shell around every view. The three addresses outside the shell (`/login`, `/signed-out`,
   * `/login-problem`) start without a session and render without the shell. The live regions of the announcer stand
   * beside it on every page, so that a notice announces itself outside the shell too.
   */
  let { children }: { children: Snippet } = $props();

  let address = $derived(parseAddress(page.url.pathname, page.url.search));
  let route = $derived(address?.route ?? null);
  let outside = $derived(isOutsideShell(route));
  let place = $derived($placeOf(address));
  let title = $derived(outside && route !== null ? $t(routeTitleKey(route)) : place.title);

  function navigate(href: string) {
    void goto(href);
  }

  async function start() {
    if (outside) {
      await bootOutsideShell();
      return () => {};
    }
    const result = await boot();
    return result.stop;
  }

  onMount(() => {
    applyTheme(readThemeChoice());
    const stopTheme = watchSystemTheme(() => applyTheme(readThemeChoice()));
    // A theme or language chosen in another tab is shown here too, without a reload.
    const stopStoredTheme = watchStoredTheme((choice) => applyTheme(choice));
    const stopStoredLocale = watchStoredLocale();
    let stopBoot: (() => void) | undefined;
    void start().then((stop) => (stopBoot = stop));
    return () => {
      stopTheme();
      stopStoredTheme();
      stopStoredLocale();
      stopBoot?.();
    };
  });

  // Until the own entry is saved, the first-login form is the only view (AUN-DIR-2).
  $effect(() => {
    if ($bootPhase === 'ready' && $session?.firstLoginRequired && route !== 'welcome') {
      void goto('/welcome', { replaceState: true });
    }
  });

  // The app started outside the shell and the address moved into it without a page load: start it properly.
  $effect(() => {
    if ($bootPhase === 'outside' && !outside) window.location.reload();
  });
</script>

<!-- The title names the view once the texts are there; until then the page's own title of app.html stands. -->
<svelte:head>
  {#if $catalogueReady}
    <title>{$t('page.title', { view: title })}</title>
  {/if}
</svelte:head>

{#if outside && ($bootPhase === 'outside' || $bootPhase === 'ready')}
  {@render children()}
{:else if $bootPhase === 'ready'}
  <AppShell {place} profileOpen={route === 'settings.profile'} onnavigate={navigate}>
    {#snippet notices()}
      <AccessNotices />
      <ConfirmationNotice {route} />
      <FailedReads
        reads={railFailures}
        focusTo={() => globalThis.document.getElementById('main')}
      />
      {#if $status?.degraded}
        <Notice
          tone="attention"
          title={$t('status.degraded.title')}
          body={$t('status.degraded.body')}
          live
        />
      {/if}
    {/snippet}
    {#snippet content()}
      {@render children()}
    {/snippet}
  </AppShell>
{:else}
  <div
    class="boot"
    data-testid="boot"
    data-phase={$bootPhase}
    aria-busy={$catalogueReady ? undefined : 'true'}
  >
    {#if $catalogueReady}
      <Wordmark withTagline />
    {/if}
    {#if $bootPhase === 'failed'}
      <Notice tone="danger" title={$t('error.unexpected')} live>
        {#snippet actions()}
          <Button onclick={() => window.location.reload()}>{$t('common.retry')}</Button>
        {/snippet}
      </Notice>
    {:else if $catalogueReady}
      <p class="boot__loading">{$t('common.loading')}</p>
    {/if}
  </div>
{/if}
<LiveRegions />

<style>
  .boot {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-6);
    /* The small viewport height: the start screen keeps its place while the browser's own bars come and go. */
    min-block-size: 100svh;
    padding: var(--space-6);
  }

  .boot__loading {
    color: var(--color-text-muted);
  }
</style>
