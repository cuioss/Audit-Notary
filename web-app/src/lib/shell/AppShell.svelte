<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hasNoRights } from '../access/access';
  import { shortcutScope } from '../components/shortcuts';
  import { clearCategories, hasDocumentsLens, refreshCategories } from '../documents/categories';
  import { t } from '../i18n';
  import { lensAddress, type Lens } from '../routes';
  import { session, streamState } from '../stores/app';
  import BottomBar from './BottomBar.svelte';
  import CommandPalette from './CommandPalette.svelte';
  import NavRail from './NavRail.svelte';
  import ShortcutHelp from './ShortcutHelp.svelte';
  import TopBar from './TopBar.svelte';
  import { readRailCollapsed, writeRailCollapsed } from './nav';

  /**
   * The frame of every view: rail, top bar, notices, the view, and the bottom bar on the phone
   * (doc/concepts/web-app.adoc, Structure of the App). The two live regions of the announcer are no part of it: the
   * root of the app draws them (`LiveRegions.svelte`), so that they exist outside the shell as well.
   */
  interface Props {
    /** The lens of the current view, or `null`. */
    activeLens: Lens | null;
    /** The catalogue key of the current view's title. */
    titleKey: string;
    /** Whether the own entry is the view shown: the account link of the top bar is then the current page. */
    profileOpen?: boolean;
    /** Opens an address inside the app. */
    onnavigate: (href: string) => void;
    /** The notices above the view, such as the degraded state. */
    notices?: Snippet;
    /** The view. */
    content: Snippet;
  }

  let { activeLens, titleKey, profileOpen = false, onnavigate, notices, content }: Props = $props();

  let collapsed = $state(readRailCollapsed());
  let searching = $state(false);
  let helping = $state(false);

  // The rail offers *Documents* only while the server lists a generic category: read it again whenever the rights of the
  // session change (the first login, a new session). A session without a right and a first login are refused the
  // request, so none is made (rest-api.adoc, A Session Without Rights).
  let rights = $derived(
    `${$session?.firstLoginRequired ?? ''}|${JSON.stringify($session?.rights ?? null)}`,
  );
  let entitled = $derived(!!$session && !$session.firstLoginRequired && !hasNoRights($session));
  $effect(() => {
    void rights;
    if (entitled) {
      void refreshCategories();
    } else {
      clearCategories();
    }
  });

  function toggle() {
    collapsed = !collapsed;
    writeRailCollapsed(collapsed);
  }

  /**
   * The save key outside every dialog and sheet that saves: it runs no act here. The registry cancels the keydown of
   * every key a binding handles, which keeps the browser from taking its own default for it, saving the page (MDN,
   * Event: preventDefault(), https://developer.mozilla.org/en-US/docs/Web/API/Event/preventDefault). An open dialog's
   * own save binding is above this scope and acts instead (`Dialog.svelte`). The help binding opens the keyboard
   * shortcuts of the current place (`ShortcutHelp.svelte`).
   */
  $effect(() =>
    shortcutScope('global', {
      'page-save': () => {},
      help: () => {
        helping = true;
      },
    }),
  );
</script>

<a class="skip" href="#main">{$t('shell.skip-to-content')}</a>
<div class="app-shell" data-stream={$streamState}>
  <NavRail
    {activeLens}
    {collapsed}
    onToggle={toggle}
    documents={$hasDocumentsLens}
    {onnavigate}
  />
  <div class="app-shell__main">
    <TopBar
      {titleKey}
      lensHref={activeLens ? lensAddress(activeLens) : null}
      lensKey={activeLens ? `lens.${activeLens}` : null}
      {profileOpen}
      onSearch={() => (searching = true)}
    />
    {#if notices}
      <div class="app-shell__notices">{@render notices()}</div>
    {/if}
    <main id="main" class="app-shell__body" tabindex="-1">{@render content()}</main>
    <BottomBar {activeLens} documents={$hasDocumentsLens} />
  </div>
</div>
<CommandPalette bind:open={searching} {onnavigate} onhelp={() => (helping = true)} />
<ShortcutHelp bind:open={helping} />

<style>
  .skip {
    position: absolute;
    inset-inline-start: var(--space-2);
    inset-block-start: -100px;
    z-index: var(--layer-dialog);
    padding: var(--space-2) var(--space-3);
    background-color: var(--color-bg-raised);
    border-radius: var(--radius-sm);
  }

  .skip:focus {
    inset-block-start: var(--space-2);
  }

  /*
   * The dynamic viewport height: on a phone the shell is as tall as what the browser's own bars leave, so the bottom bar
   * stands at the edge of the visible page whether they are shown or not.
   */
  .app-shell {
    display: flex;
    flex: 1 1 auto;
    min-block-size: 100dvh;
    background-color: var(--color-bg-app);
  }

  .app-shell__main {
    display: flex;
    flex-direction: column;
    flex: 1 1 auto;
    min-inline-size: 0;
    min-block-size: 100dvh;
  }

  .app-shell__notices {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-4) var(--space-6) 0;
  }

  .app-shell__body {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-inline-size: 0;
  }

  .app-shell__body:focus {
    outline: 2px solid transparent;
  }

  @media (max-width: 767px) {
    .app-shell__notices {
      padding-inline: var(--inset-phone);
    }
  }
</style>
