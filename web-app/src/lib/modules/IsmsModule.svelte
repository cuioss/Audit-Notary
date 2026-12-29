<script lang="ts">
  import { isDocumentKind } from '../isms/model';
  import { RISK_ROUTES } from '../isms/risks';
  import DocumentCompareView from '../views/isms/DocumentCompareView.svelte';
  import IsmsDocumentReleaseView from '../views/isms/IsmsDocumentReleaseView.svelte';
  import IsmsRiskReleaseView from '../views/isms/IsmsRiskReleaseView.svelte';
  import IsmsView from '../views/isms/IsmsView.svelte';
  import RiskCompareView from '../views/isms/RiskCompareView.svelte';
  import NotFoundView from '../views/NotFoundView.svelte';
  import RisksView from '../views/isms/RisksView.svelte';
  import type { ModuleViewProps } from './registry';

  /**
   * The views of the module ISMS, its documents and its risk register, by address (`registry.ts`). The grammar reads the
   * type of a document as a type of the form and a document as an id: for a type the ISMS does not have, and below a
   * document or a risk `new`, which is the form of a new one and the id of none, the module shows the not-found view and
   * requests nothing. The views of the documents take the type as `kind`, beside the query of the address.
   */
  let { route, params, query, onnavigate }: ModuleViewProps = $props();

  let noSuch = $derived(
    (params.type !== undefined && !isDocumentKind(params.type)) ||
      params.ismsdocument === 'new' ||
      params.entry === 'new',
  );
  /** The route the view of the documents knows: the list and the new document of a type are those of every type. */
  let viewRoute = $derived(
    route === 'isms.documents.type'
      ? 'isms.documents'
      : route === 'isms.documents.type.new'
        ? 'isms.documents.new'
        : route,
  );
  let viewQuery = $derived(params.type === undefined ? query : { ...query, kind: params.type });
</script>

{#if noSuch}
  <NotFoundView />
{:else if route === 'isms.document.release'}
  {#key `${params.type}/${params.ismsdocument}`}
    <IsmsDocumentReleaseView {params} />
  {/key}
{:else if route === 'isms.document.compare'}
  {#key `${params.type}/${params.ismsdocument}`}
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
  <IsmsView route={viewRoute} {params} query={viewQuery} {onnavigate} />
{/if}
