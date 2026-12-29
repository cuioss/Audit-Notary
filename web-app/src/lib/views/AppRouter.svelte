<script lang="ts">
  import { hasNoRights } from '../access/access';
  import { VIEWLESS, lensOf, parseAddress, routesUnder } from '../routes';
  import { moduleOfRoute } from '../modules/registry';
  import { answerOf, placeOf } from '../shell/place';
  import { t } from '../i18n';
  import { session } from '../stores/app';
  import LoginProblemView from './access/LoginProblemView.svelte';
  import LoginView from './access/LoginView.svelte';
  import NoRightsView from './access/NoRightsView.svelte';
  import SignedOutView from './access/SignedOutView.svelte';
  import DueView from './DueView.svelte';
  import NotFoundView from './NotFoundView.svelte';
  import SettingsView from './SettingsView.svelte';
  import WelcomeView from './WelcomeView.svelte';
  import ActivationView from './categories/ActivationView.svelte';
  import CategoryEditorView from './categories/CategoryEditorView.svelte';
  import ConfigurationView from './configuration/ConfigurationView.svelte';
  import DocumentReleaseView from './documents/DocumentReleaseView.svelte';
  import CatalogsView from './catalogs/CatalogsView.svelte';
  import ImportView from './directory/ImportView.svelte';
  import PersonsView from './directory/PersonsView.svelte';
  import ProfileView from './directory/ProfileView.svelte';
  import DocumentsView from './documents/DocumentsView.svelte';
  import ReportsView from './reports/ReportsView.svelte';
  import RiskRegisterView from './reports/RiskRegisterView.svelte';
  import SammCompareView from './reports/SammCompareView.svelte';
  import SammTrendView from './reports/SammTrendView.svelte';
  import ThreatEvaluationView from './reports/ThreatEvaluationView.svelte';

  /**
   * Chooses the view of an address (AUN-WEB-3). The route files are stubs that render this component. The view of a module
   * is found through the module registry (`modules/registry.ts`); the address of a module without an entry in the rail
   * answers as an unknown one, and while the first read of the rail runs the module's view waits (`shell/place.ts`).
   */
  interface Props {
    /** The path of the current location. */
    pathname: string;
    /** The query of the current location, with its `?`; the pages outside the shell read `return` and `reason`. */
    search?: string;
    /**
     * Opens an address inside the app; `replace` takes the place of the current one in the history, `keepFocus` leaves
     * the focus where the view put it.
     */
    onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
  }

  let { pathname, search = '', onnavigate }: Props = $props();

  /**
   * The routes of the catalogs lens this view draws as a chain of columns: the addresses under `/catalogs`, read from the
   * canonical addresses. The pages of the directory (`/directory/...`) belong to the lens too and have views of their own.
   */
  const CATALOG_ROUTES = routesUnder('catalogs');
  /** The routes of the document categories and their definitions. */
  const CATEGORY_ROUTES = routesUnder('categories');

  let address = $derived(parseAddress(pathname, search));
  let route = $derived(address?.route ?? null);
  let module = $derived(route === null ? null : moduleOfRoute(route));
  let answer = $derived(route === null ? 'unknown' : $answerOf(route));
  // A session without a right sees the empty state in place of every view on a repository; the first-login form and
  // the settings need none.
  let withoutRights = $derived(hasNoRights($session));
</script>

{#if route === null}
  <NotFoundView />
{:else if route === 'login'}
  <LoginView {search} />
{:else if route === 'signed-out'}
  <SignedOutView />
{:else if route === 'login-problem'}
  <LoginProblemView {search} />
{:else if withoutRights && route !== 'welcome' && lensOf(route) !== 'settings'}
  <NoRightsView title={$placeOf(address).title} />
{:else if module && answer === 'unknown'}
  <NotFoundView />
{:else if module && answer === 'pending'}
  <p class="pending" data-testid="module-pending">{$t('common.loading')}</p>
{:else if module && address}
  {@const ModuleView = module.view}
  <ModuleView {route} params={address.params} query={address.query} {onnavigate} />
{:else if route === 'due'}
  <DueView />
{:else if route === 'welcome'}
  <WelcomeView {onnavigate} />
{:else if route === 'settings.profile'}
  <ProfileView />
{:else if route === 'settings.configuration'}
  <ConfigurationView query={address?.query} />
{:else if lensOf(route) === 'settings'}
  <SettingsView />
{:else if route === 'categories.release' && address}
  {#key `${address.params.category}/${address.params.document}`}
    <DocumentReleaseView params={address.params} />
  {/key}
{:else if route === 'categories.edit' && address}
  {#key address.params.category}
    <CategoryEditorView params={address.params} query={address.query} {onnavigate} />
  {/key}
{:else if route === 'categories.activate' && address}
  {#key address.params.category}
    <ActivationView params={address.params} />
  {/key}
{:else if CATEGORY_ROUTES.includes(route) && address}
  <DocumentsView {route} params={address.params} query={address.query} {onnavigate} />
{:else if route === 'reports'}
  <ReportsView />
{:else if route === 'reports.samm-trend'}
  <!-- The two reports follow their query and are not drawn again for it: the scope picker keeps the focus. -->
  <SammTrendView query={address?.query} {onnavigate} />
{:else if route === 'reports.samm-compare'}
  <SammCompareView query={address?.query} {onnavigate} />
{:else if route === 'reports.threat-evaluation'}
  <ThreatEvaluationView />
{:else if route === 'reports.risk-register'}
  <RiskRegisterView query={address?.query} {onnavigate} />
{:else if route && VIEWLESS.has(route)}
  <NotFoundView />
{:else if route === 'catalogs.import'}
  <ImportView />
{:else if route === 'catalogs.persons'}
  <PersonsView />
{:else if CATALOG_ROUTES.includes(route) && address}
  <CatalogsView {route} params={address.params} {onnavigate} />
{:else}
  <NotFoundView />
{/if}

<style>
  .pending {
    padding: var(--space-6);
    color: var(--color-text-muted);
  }
</style>
