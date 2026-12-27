<script lang="ts">
  import SammReleaseView from '../views/samm/SammReleaseView.svelte';
  import SammView from '../views/samm/SammView.svelte';
  import type { ModuleViewProps } from './registry';

  /** The views of the module SAMM, by address (`registry.ts`). */
  let { route, params, onnavigate }: ModuleViewProps = $props();
</script>

{#if route === 'samm.release'}
  {#key `${params.scope}/${params.assessment}`}
    <SammReleaseView {params} />
  {/key}
{:else}
  <SammView {route} {params} {onnavigate} />
{/if}
