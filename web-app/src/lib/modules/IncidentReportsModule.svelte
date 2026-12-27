<script lang="ts">
  import IncidentReleaseView from '../views/incidents/IncidentReleaseView.svelte';
  import IncidentsView from '../views/incidents/IncidentsView.svelte';
  import type { ModuleViewProps } from './registry';

  /** The views of the module of the incident reports, by address (`registry.ts`). */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();
</script>

{#if route === 'incidents.release'}
  {#key `${params.year}/${params.incident}`}
    <IncidentReleaseView {params} />
  {/key}
{:else}
  <IncidentsView {route} {params} {query} {onnavigate} />
{/if}
