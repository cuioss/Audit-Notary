<script lang="ts">
  import IncidentReleaseView from '../views/incidents/IncidentReleaseView.svelte';
  import IncidentsView from '../views/incidents/IncidentsView.svelte';
  import NotFoundView from '../views/NotFoundView.svelte';
  import type { ModuleViewProps } from './registry';

  /**
   * The views of the module of the incident reports, by address (`registry.ts`). The grammar reads the year as an id of
   * the form; an address whose year is not four digits names no year and is not found, before anything is requested.
   */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();

  let noYear = $derived(params.year !== undefined && !/^[0-9]{4}$/.test(params.year));
</script>

{#if noYear}
  <NotFoundView />
{:else if route === 'incidents.release'}
  {#key `${params.year}/${params.incident}`}
    <IncidentReleaseView {params} />
  {/key}
{:else}
  <IncidentsView {route} {params} {query} {onnavigate} />
{/if}
