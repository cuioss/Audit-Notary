<script lang="ts">
  import NotFoundView from '../views/NotFoundView.svelte';
  import ThreatModelReleaseView from '../views/threats/ThreatModelReleaseView.svelte';
  import ThreatModelsView from '../views/threats/ThreatModelsView.svelte';
  import type { ModuleViewProps } from './registry';

  /**
   * The views of the module of the threat models, by address (`registry.ts`). The grammar reads the model as an id of
   * the form, and `new` at its place is the wizard of a new model: no model has that id, so an address below a model
   * `new` shows the not-found view and requests nothing.
   */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();

  let noModel = $derived(params.model === 'new');
</script>

{#if noModel}
  <NotFoundView />
{:else if route === 'threat-models.release'}
  {#key `${params.service}/${params.model}`}
    <ThreatModelReleaseView {params} />
  {/key}
{:else}
  <ThreatModelsView {route} {params} {query} {onnavigate} />
{/if}
