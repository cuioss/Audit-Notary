<script lang="ts">
  import { announcements } from './announcer.svelte';

  /**
   * The two live regions of the announcer (`announcer.svelte.ts`): one polite, one assertive. The root of the app draws
   * them from the first render on every page, inside the shell and outside it (`/login`, `/login-problem`, the failed
   * start), so that what is written into them later is read out wherever a notice announces itself.
   */
</script>

<div class="sr-only" aria-live="polite" aria-atomic="true" data-testid="announcer-polite">
  {#each announcements.polite as part, index (index)}<p>{part}</p>{/each}
</div>
<div class="sr-only" aria-live="assertive" aria-atomic="true" data-testid="announcer-assertive">
  {#each announcements.assertive as part, index (index)}<p>{part}</p>{/each}
</div>
