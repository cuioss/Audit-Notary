<script lang="ts">
  import Avatar from '../components/Avatar.svelte';
  import Button from '../components/Button.svelte';
  import Icon from '../components/Icon.svelte';
  import Link from '../components/Link.svelte';
  import { apiClient } from '../api/client';
  import { PROFILE_ADDRESS } from '../directory/directory';
  import { t } from '../i18n';
  import { session } from '../stores/app';
  import { breadcrumb } from '../stores/breadcrumb';
  import { publishBarHeight } from './barHeight';

  /**
   * The top bar: where the user is — the lens and the path below it, the page's one breadcrumb — the search and the
   * account. The account is one link to the own entry (the avatar and the name; the avatar alone below 1024 px), named
   * so that its name contains the visible name (WCAG 2.1 SC 2.5.3): the avatar draws its initials as generated content,
   * so the name is the link's only visible text. Signing out is a separate act beside it. The state
   * of the event stream is not shown (owner's decision): saves by others and the degraded state still arrive over it
   * and speak where they matter.
   */
  interface Props {
    /** The catalogue key of the current view's title. */
    titleKey: string;
    /** The address of the lens, the first step of the path. */
    lensHref?: string | null;
    /** The catalogue key of the lens's name, the first step of the path below the lens. */
    lensKey?: string | null;
    /** Whether the own entry is the page shown: the account link is then the current page. */
    profileOpen?: boolean;
    /** Opens the search (the command palette). */
    onSearch: () => void;
  }

  let { titleKey, lensHref = null, lensKey = null, profileOpen = false, onSearch }: Props = $props();

  let signingOut = $state(false);

  async function signOut() {
    signingOut = true;
    try {
      await apiClient.logout();
    } finally {
      signingOut = false;
    }
  }
</script>

<header class="top-bar" {@attach publishBarHeight('top')}>
  <nav class="top-bar__where" aria-label={$t('shell.breadcrumb')}>
    <ol class="crumbs">
      <li class="crumbs__step crumbs__step--lens">
        {#if lensHref && $breadcrumb.length > 0}
          <Link href={lensHref} quiet hoverUnderline truncate
            ><span data-testid="view-title">{$t(lensKey ?? titleKey)}</span></Link
          >
        {:else}
          <span class="top-bar__title" data-testid="view-title" aria-current="page"
            >{$t(titleKey)}</span
          >
        {/if}
      </li>
      {#each $breadcrumb as crumb, index (crumb.href)}
        {@const last = index === $breadcrumb.length - 1}
        <li class={['crumbs__step', !last && 'crumbs__step--inner']} lang={crumb.lang}>
          <span class="crumbs__sep" aria-hidden="true"><Icon name="act.next" size={16} /></span>
          {#if last}
            <span class="crumbs__current" aria-current="page">{crumb.label}</span>
          {:else}
            <Link href={crumb.href} quiet hoverUnderline truncate>{crumb.label}</Link>
          {/if}
        </li>
      {/each}
    </ol>
  </nav>
  <div class="top-bar__tools">
    <span class="top-bar__search">
      <Button variant="ghost" icon="act.search" onclick={onSearch} data-testid="search-open">
        <span class="top-bar__search-label">{$t('shell.search.open')}</span>
      </Button>
    </span>
    {#if $session}
      <span class="top-bar__user">
        <Link
          href={PROFILE_ADDRESS}
          quiet
          touchTarget="square"
          aria-label={$t('shell.user.profile', { name: $session.user.name })}
          aria-current={profileOpen ? 'page' : undefined}
          data-testid="user-profile"
        >
          <span class="top-bar__user-link">
            <Avatar name={$session.user.name} size="sm" />
            <span class="top-bar__user-name">{$session.user.name}</span>
          </span>
        </Link>
      </span>
      <Button variant="ghost" busy={signingOut} onclick={signOut} data-testid="sign-out">
        {$t('shell.user.logout')}
      </Button>
    {/if}
  </div>
</header>

<style>
  .top-bar {
    position: sticky;
    inset-block-start: 0;
    z-index: var(--layer-bar);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    /*
     * At least the bar height, in which a 44 px target of the phone trigger fits, centred; it grows with its controls
     * when the reader's default font is larger. What stands clear of the bar (a sticky band, the scroll padding) takes
     * the height it really has, `--top-bar-height` (barHeight.ts).
     */
    min-block-size: var(--bar-height);
    padding: var(--space-1) var(--space-6);
    /* Opaque: the page never shows through the bar it scrolls under. */
    background-color: var(--color-bg-app);
    border-block-end: 1px solid var(--color-border);
  }

  .top-bar__where {
    min-inline-size: 0;
  }

  .crumbs {
    display: flex;
    align-items: center;
    min-inline-size: 0;
    list-style: none;
    font-size: var(--text-sm);
    color: var(--color-text-secondary);
  }

  .crumbs__step {
    display: inline-flex;
    align-items: center;
    min-inline-size: 0;
    white-space: nowrap;
    /* A step that is a link turns to the primary ink under the pointer (the custom property of `Link`). */
    --link-quiet-hover-color: var(--color-text-primary);
  }

  /* The way up keeps its words; the long title of the page itself gives way first. */
  .crumbs__step:not(:last-child) {
    flex-shrink: 0;
    max-inline-size: 16rem;
  }

  .crumbs__step--lens {
    font-weight: var(--weight-semibold);
    color: var(--color-text-primary);
  }

  .crumbs__sep {
    display: inline-flex;
    padding-inline: var(--space-1);
    color: var(--color-text-muted);
  }

  .crumbs__current {
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--color-text-primary);
    font-weight: var(--weight-medium);
  }

  .top-bar__title {
    font-weight: var(--weight-semibold);
  }

  .top-bar__tools {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  /* The account link: the secondary ink of the bar, the primary ink under the pointer (the custom property of `Link`). */
  .top-bar__user {
    display: inline-flex;
    color: var(--color-text-secondary);
    font-size: var(--text-sm);
    --link-quiet-hover-color: var(--color-text-primary);
  }

  .top-bar__user-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
  }

  .top-bar__user-name {
    white-space: nowrap;
  }

  @media (max-width: 1279px) {
    .crumbs__step--inner:not(:nth-child(2)) {
      display: none;
    }
  }

  @media (max-width: 1023px) {
    .top-bar__user-name {
      display: none;
    }

    .crumbs__step--inner {
      display: none;
    }
  }

  @media (max-width: 767px) {
    .top-bar {
      padding-inline: var(--inset-phone);
    }

    .crumbs__step--lens:not(:only-child) {
      display: none;
    }

    .crumbs__step:last-child .crumbs__sep {
      display: none;
    }

    .top-bar__search-label {
      position: absolute;
      inline-size: 1px;
      block-size: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
</style>
