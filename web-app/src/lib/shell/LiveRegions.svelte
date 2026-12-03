<script lang="ts">
  import { announcements, type AnnouncementRegions } from './announcer.svelte';

  /**
   * The two live regions of the announcer (`announcer.svelte.ts`): one polite, one assertive. The root of the app draws
   * them from the first render on every page, inside the shell and outside it (`/login`, `/login-problem`, the failed
   * start), so that what is written into them later is read out wherever a notice announces itself. A modal `Dialog`
   * draws a pair of its own, which is said while the page under it is inert.
   */
  interface Props {
    /** The regions drawn: the root scope of the app unless a scope of its own is given. */
    regions?: AnnouncementRegions;
    /** The start of the test ids of the two regions (`<prefix>-polite`, `<prefix>-assertive`). */
    testIdPrefix?: string;
  }

  let { regions = announcements, testIdPrefix = 'announcer' }: Props = $props();
</script>

<div class="sr-only" aria-live="polite" aria-atomic="true" data-testid="{testIdPrefix}-polite">
  {#each regions.polite as part, index (index)}<p>{part}</p>{/each}
</div>
<div
  class="sr-only"
  aria-live="assertive"
  aria-atomic="true"
  data-testid="{testIdPrefix}-assertive"
>
  {#each regions.assertive as part, index (index)}<p>{part}</p>{/each}
</div>
