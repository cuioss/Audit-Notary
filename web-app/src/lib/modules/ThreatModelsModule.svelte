<script lang="ts">
  import ThreatModelReleaseView from '../views/threats/ThreatModelReleaseView.svelte';
  import ThreatModelsView from '../views/threats/ThreatModelsView.svelte';
  import type { ModuleViewProps } from './registry';

  /** The views of the module of the threat models, by address (`registry.ts`). */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();
</script>

{#if route === 'threat-models.release'}
  {#key `${params.service}/${params.model}`}
    <ThreatModelReleaseView {params} />
  {/key}
{:else}
  <ThreatModelsView {route} {params} {query} {onnavigate} />
{/if}
