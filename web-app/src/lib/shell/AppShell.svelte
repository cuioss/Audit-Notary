<script lang="ts">
  import type { Snippet } from 'svelte';
  import { shortcutScope } from '../components/shortcuts';
  import { t } from '../i18n';
  import { session, streamState } from '../stores/app';
  import { clearRail, refreshRail } from '../stores/rail';
  import BottomBar from './BottomBar.svelte';
  import CommandPalette from './CommandPalette.svelte';
  import NavRail from './NavRail.svelte';
  import ShortcutHelp from './ShortcutHelp.svelte';
  import TopBar from './TopBar.svelte';
  import { readRailCollapsed, writeRailCollapsed } from './nav';
  import type { Place } from './place';

  /**
   * The frame of every view: rail, top bar, notices, the view, and the bottom bar on the phone
   * (doc/concepts/web-app.adoc, Structure of the App). The two live regions of the announcer are no part of it: the
   * root of the app draws them (`LiveRegions.svelte`), so that they exist outside the shell as well.
   */
  interface Props {
    /** Where the current address stands: its entry in the rail, its title and the first step of its path. */
    place: Place;
    /** Whether the own entry is the view shown: the account link of the top bar is then the current page. */
    profileOpen?: boolean;
    /** Opens an address inside the app. */
    onnavigate: (href: string) => void;
    /** The notices above the view, such as the degraded state. */
    notices?: Snippet;
    /** The view. */
    content: Snippet;
  }

  let { place, profileOpen = false, onnavigate, notices, content }: Props = $props();

  let collapsed = $state(readRailCollapsed());
  let searching = $state(false);
  let helping = $state(false);

  // The rail is read whenever the session was read, because a refresh of its tokens can change the groups of the user and so
  // the entries (AUN-WEB-9). Before the first login is done the request is refused, so none is made.
  $effect(() => {
    if ($session && !$session.firstLoginRequired) {
      void refreshRail();
    } else {
      clearRail();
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
  <NavRail activeEntry={place.entry} {collapsed} onToggle={toggle} {onnavigate} />
  <div class="app-shell__main">
    <TopBar
      title={place.title}
      root={place.root}
      {profileOpen}
      onSearch={() => (searching = true)}
    />
    {#if notices}
      <div class="app-shell__notices">{@render notices()}</div>
    {/if}
    <main id="main" class="app-shell__body" tabindex="-1">{@render content()}</main>
    <BottomBar activeEntry={place.entry} />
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
    --failed-reads-padding: 0;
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
