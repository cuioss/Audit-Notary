/**
 * The module registry of the web app (doc/concepts/configurable-content.adoc, The Module Registry): the modules this
 * release knows, each with its view, its addresses, its parts and its settings. The shell finds the view of a module here;
 * whether a module has an entry in the rail, and what it is called there, is the configuration's (`stores/rail.ts`).
 *
 * The parts and what they rely on are those of the server's registry (`ModuleRegistry.java`), which validates the
 * configuration; the test compares them with the module files the mock serves.
 */
import type { Component } from 'svelte';
import { formatAddress, routesUnder } from '../routes';
import { MODULE_GRAMMARS, type ElementAddress } from './grammar';
import IncidentReportsModule from './IncidentReportsModule.svelte';
import IsmsModule from './IsmsModule.svelte';
import SammModule from './SammModule.svelte';
import ThreatModelsModule from './ThreatModelsModule.svelte';

/** The id of a module, the one of the configuration. */
export type ModuleId = 'samm' | 'threat-models' | 'incident-reports' | 'isms';

/** What the view of a module is handed: the address below its segment. */
export interface ModuleViewProps {
  /** The route id of the address. */
  route: string;
  params: Record<string, string>;
  query?: Record<string, string>;
  /** Opens an address inside the app. */
  onnavigate: (href: string, options?: { replace?: boolean; keepFocus?: boolean }) => void;
}

/** One part of a module: a document type, or a function of it. */
export interface ModulePart {
  id: string;
  /** Whether the part is a document type of the module's category definition. */
  documentType: boolean;
  /** The parts it relies on; one of another module is named `<module>/<part>`. */
  requires: readonly string[];
}

/** One module of the release. */
export interface WebModule {
  id: ModuleId;
  /** The first part of its route ids, and the word the Due list names it by. */
  lens: string;
  /** Its start address. */
  address: string;
  /**
   * Its address grammar below its segment (`grammar.ts`); `null` for a module whose addresses are still listed in
   * `canonical-addresses.json`.
   */
  grammar: readonly ElementAddress[] | null;
  /** The route ids of its addresses. */
  routes: readonly string[];
  /** The view that draws every one of these addresses. */
  view: Component<ModuleViewProps>;
  parts: readonly ModulePart[];
  /** The names of its settings in its module file. */
  settings: readonly string[];
}

const documentType = (id: string, ...requires: string[]): ModulePart => ({
  id,
  documentType: true,
  requires,
});

const functionPart = (id: string, ...requires: string[]): ModulePart => ({
  id,
  documentType: false,
  requires,
});

/** @returns the module, its addresses read from its segment */
function moduleOf(
  id: ModuleId,
  lens: string,
  view: Component<ModuleViewProps>,
  parts: readonly ModulePart[],
  settings: readonly string[] = [],
): WebModule {
  return {
    id,
    lens,
    address: formatAddress({ route: lens, params: {} }),
    grammar: MODULE_GRAMMARS[id] ?? null,
    routes: [...new Set([...routesUnder(id), ...routesUnder(lens)])],
    view,
    parts,
    settings,
  };
}

/** The modules this release knows. */
export const MODULES: readonly WebModule[] = [
  moduleOf(
    'samm',
    'samm',
    SammModule,
    [
      documentType('scope'),
      documentType('assessment', 'scope'),
      functionPart('targets', 'scope'),
      functionPart('gaps', 'assessment', 'targets'),
      functionPart('risk-bridge', 'gaps', 'isms/risk'),
      functionPart('comparison', 'assessment'),
      functionPart('evidence', 'assessment'),
    ],
    ['models', 'tailoring'],
  ),
  moduleOf('threat-models', 'threat-models', ThreatModelsModule, [
    documentType('threat-model'),
    functionPart('recipes', 'threat-model'),
    functionPart('risk-transfer', 'threat-model', 'isms/risk'),
  ]),
  // The lens of the incident reports is the listed address `/incidents`; the addresses below it are the grammar of the
  // module and start with its id.
  moduleOf('incident-reports', 'incidents', IncidentReportsModule, [documentType('incident')]),
  moduleOf('isms', 'isms', IsmsModule, [
    documentType('policy'),
    documentType('isms-scope'),
    documentType('audit-report'),
    documentType('management-review'),
    documentType('risk'),
  ]),
];

/**
 * @param route a route id
 * @returns the module that holds the address, or `null` for an address of no module
 */
export function moduleOfRoute(route: string): WebModule | null {
  return MODULES.find((module) => module.routes.includes(route)) ?? null;
}
