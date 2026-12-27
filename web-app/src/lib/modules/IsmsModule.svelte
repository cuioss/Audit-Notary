<script lang="ts">
  import { RISK_ROUTES } from '../isms/risks';
  import DocumentCompareView from '../views/isms/DocumentCompareView.svelte';
  import IsmsDocumentReleaseView from '../views/isms/IsmsDocumentReleaseView.svelte';
  import IsmsRiskReleaseView from '../views/isms/IsmsRiskReleaseView.svelte';
  import IsmsView from '../views/isms/IsmsView.svelte';
  import RiskCompareView from '../views/isms/RiskCompareView.svelte';
  import RisksView from '../views/isms/RisksView.svelte';
  import type { ModuleViewProps } from './registry';

  /** The views of the module ISMS, its documents and its risk register, by address (`registry.ts`). */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();
</script>

{#if route === 'isms.document.release'}
  {#key params.ismsdocument}
    <IsmsDocumentReleaseView {params} />
  {/key}
{:else if route === 'isms.document.compare'}
  {#key params.ismsdocument}
    <DocumentCompareView {params} {query} />
  {/key}
{:else if route === 'isms.risk.release'}
  {#key params.entry}
    <IsmsRiskReleaseView {params} />
  {/key}
{:else if route === 'isms.risk.compare'}
  {#key params.entry}
    <RiskCompareView {params} {query} />
  {/key}
{:else if RISK_ROUTES.includes(route)}
  <RisksView {route} {params} {query} {onnavigate} />
{:else}
  <IsmsView {route} {params} {query} {onnavigate} />
{/if}
