<script lang="ts">
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import AppRouter from '../../lib/views/AppRouter.svelte';

  // The one route stub (AUN-WEB-3): every address renders the router, which reads it.

  /**
   * Opens an address inside the app. `replace` takes the place of the current entry in the history; `keepFocus` turns off
   * SvelteKit's reset after the navigation (`reset: false`), which leaves the focus (and the scroll) where the view put it.
   * The promise of the navigation is handed back, so that a view that waits for its end (the revision picker) can.
   */
  function navigate(href: string, options?: { replace?: boolean; keepFocus?: boolean }) {
    return goto(href, {
      replace: options?.replace,
      ...(options?.keepFocus ? { reset: false } : {}),
    });
  }
</script>

<AppRouter pathname={page.url.pathname} search={page.url.search} onnavigate={navigate} />
