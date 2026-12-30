/**
 * The wire types of the shell requests (doc/specification/web-app.adoc, AUN-WEB-9).
 */

/** The actions a right names (AUN-AUTH-2). */
export type Action =
  | 'read'
  | 'edit'
  | 'approve'
  | 'administer-catalogs'
  | 'administer-categories'
  | 'administer-configuration';

/** One mapped right: the actions the user may take on one repository. */
export interface Right {
  repository: string;
  actions: Action[];
}

/** `GET /api/v1/session`. */
export interface Session {
  user: { pseudonym: string | null; name: string };
  rights: Right[];
  csrfToken: string;
  firstLoginRequired: boolean;
  /**
   * PROVISIONAL: the own directory entry is due for its confirmation (rest-api.adoc, Decided provisionally for the
   * directory and the catalogs, point 13). Absent reads `false`. The shell then shows a notice with a link to `/settings/profile`; it is
   * never a gate.
   */
  directoryConfirmationDue?: boolean;
}

/** The fetch state of one repository. */
export interface RepositoryStatus {
  alias: string;
  fetch: 'UP' | 'DOWN';
}

/**
 * How a transition that requires step-up confirms the user (AUN-AUTH-4): the identity provider's MFA, the renewed
 * password of a local user, or not at all (`step-up.enabled: false`).
 */
export type StepUpMethod = 'mfa' | 'password' | 'off';

/**
 * How the installation logs users in: the identity provider (`oidc`), or the local test accounts of a users file
 * (`local`, AUN-AUTH-6).
 */
export type LoginProvider = 'oidc' | 'local';

/** `GET /api/v1/status`, and the body of the event `status`. */
export interface Status {
  version: string;
  degraded: boolean;
  repositories: RepositoryStatus[];
  /**
   * How the login works (rest-api.adoc, `GET /api/v1/status`). Absent reads as `oidc`: PROVISIONAL tolerance, so an
   * older server does not break the shell. With `local` the shell shows the notice of local test accounts and the
   * login is the web app's page `/login`.
   */
  loginProvider?: LoginProvider;
  /**
   * PROVISIONAL: how step-up confirms a transition, so the step-up handler knows whether to ask for the password
   * or to leave for the identity provider (AUN-WEB-6). Absent means `mfa` with the identity provider and `off`
   * with local users. The method is never a label.
   */
  stepUp?: StepUpMethod;
}

/** The kinds of an entry of the Due lens: the catalogue holds a text for each (`due.kind.<kind>`). */
export const DUE_KINDS = ['deadline', 'review', 'release', 'expired'] as const;

/** One entry of the Due lens. */
export interface DueItem {
  kind: (typeof DUE_KINDS)[number];
  lens: 'samm' | 'threat-models' | 'incidents' | 'isms' | 'categories' | 'settings';
  title: string;
  /**
   * The page the item opens; `null` for an `expired` item, which has no page and opens a dialog on the start page
   * (rest-api.adoc, Expired Repositories; PROVISIONAL).
   */
  address: string | null;
  due: string;
  /**
   * The repository behind an `expired` item (rest-api.adoc, Expired Repositories; PROVISIONAL): its alias, its
   * retention, whether the end counts from the year end or from the creation, and the day it counts from.
   */
  repository?: string;
  retention?: string;
  basis?: 'YEAR_END' | 'CREATION';
  startedOn?: string;
  /**
   * The deadline behind a `deadline` item of an incident (rest-api.adoc, The Deadlines; PROVISIONAL): its rule and
   * whether it is still open or already missed, so that the web app words it without parsing the title.
   */
  deadline?: { rule: string; status: 'OPEN' | 'MISSED' };
  /**
   * The release request behind a `release` item, and behind a `review` item of an approver when one is pending
   * (rest-api.adoc, Release Requests; PROVISIONAL): its id, who asked, when, and the comment. The four members come
   * together.
   */
  requestId?: string;
  requestedBy?: Person;
  requestedAt?: string;
  comment?: string;
}

/** `GET /api/v1/due`. */
export interface DueList {
  items: DueItem[];
}

/** The team and the role of a membership, both catalog references (`catalogs/team/payments`). */
export interface Membership {
  team: string;
  role: string;
}

/** The own directory entry of `GET /api/v1/directory/me` (PROVISIONAL, rest-api.adoc, The Own Entry). */
export interface OwnEntry {
  pseudonym: string;
  name: string;
  memberships: Membership[];
  /** The day the entry was last confirmed, `YYYY-MM-DD`. */
  confirmedAt: string;
  /** Whether `confirmedAt` is older than the server's interval. */
  confirmationDue: boolean;
  /**
   * The tag references set on the own entry, `catalogs/company/gip` (PROVISIONAL, rest-api.adoc, the row of
   * `GET /api/v1/directory/me`); absent from a server that does not carry tags.
   */
  tags?: string[];
}

/**
 * `GET /api/v1/directory/me`: the prefill of the first-login form (AUN-DIR-2) and, once the entry exists, the entry.
 * `entry` is `null` while the first login is required; an older server leaves it out.
 */
export interface DirectoryPrefill {
  name: string;
  teams: string[];
  informationText: string;
  entry?: OwnEntry | null;
}

/** A text the server holds per language; a language it does not hold is absent (PROVISIONAL). */
export interface LocalText {
  en?: string;
  de?: string;
}

/**
 * How a catalog or one of its entries is shown (PROVISIONAL, rest-api.adoc, the row of `GET /api/v1/catalogs`): the
 * name and the description per language, an icon of the application's set written with `-` (`state-lock`) and a
 * colour, a name of the closed set (`grey`, `blue`, `orange`, `green`, `yellow`, `pink`). Every member may be absent.
 */
export interface CatalogDescriptor {
  name?: LocalText;
  description?: LocalText;
  icon?: string;
  color?: string;
}

/** What an entry of the rail stands for: a fixed lens, a module or a document category. */
export type RailSource = 'lens' | 'module' | 'category';

/**
 * How an entry of the rail is shown (PROVISIONAL, rest-api.adoc, the row of `GET /api/v1/rail`): a display descriptor, whose
 * name and description are catalogue keys for a fixed lens and texts per language for a content element.
 */
export interface RailDisplay {
  name?: string | LocalText;
  description?: string | LocalText;
  icon?: string;
  color?: string;
}

/** One entry of the rail: a fixed lens or a content element, and the address it opens. */
export interface RailEntry {
  element: string;
  source: RailSource;
  display: RailDisplay;
  address: string;
}

/** One group of the rail; the name of the last group is a catalogue key. */
export interface RailGroup {
  id: string;
  name: string | LocalText;
  entries: RailEntry[];
}

/** `GET /api/v1/rail`: the groups and their entries, in the order of the configuration. */
export interface RailAnswer {
  groups: RailGroup[];
}

/** The tag block of a catalog whose entries tag other content: what they apply to and how many one holds. */
export interface CatalogTag {
  appliesTo: string[];
  cardinality: 'one' | 'many';
}

/**
 * One catalog the server declares (PROVISIONAL, rest-api.adoc, the row of `GET /api/v1/catalogs`): its id, how it is
 * shown, whether its entries can be changed here, where it comes from (`library`, `application`,
 * `category:<category>`), the module whose configuration tailors a read-only catalog (`null` for none), and its tag
 * block (`null` for a catalog that tags nothing).
 */
export interface DeclaredCatalog {
  id: string;
  descriptor: CatalogDescriptor;
  readOnly: boolean;
  source: string;
  tailoredIn: string | null;
  tag: CatalogTag | null;
}

/** `GET /api/v1/catalogs`: the declared catalogs in their declared order. */
export interface DeclaredCatalogList {
  catalogs: DeclaredCatalog[];
}

/**
 * One entry of a catalog; `retired` is absent for an entry that is not retired (AUN-DIR-4). The name is a plain text
 * or a text per language (PROVISIONAL): the web app reads both shapes, never the members directly (`entryName`).
 */
export interface CatalogEntry {
  id: string;
  name: string | LocalText;
  description?: LocalText;
  icon?: string;
  color?: string;
  retired?: boolean;
  /**
   * The team above this one, a catalog reference (`catalogs/team/platform`); only in the team list, and absent for a team at
   * the top (PROVISIONAL, rest-api.adoc, the row of `GET /api/v1/catalogs/{catalog}`).
   */
  parent?: string;
}

/**
 * `GET /api/v1/catalogs/{catalog}`: the entries in their declared order, and the catalog's own descriptor and whether
 * it is read-only (PROVISIONAL; an older answer has neither).
 */
export interface CatalogList {
  entries: CatalogEntry[];
  descriptor?: CatalogDescriptor;
  readOnly?: boolean;
}

/** `GET /api/v1/catalogs/{catalog}/schema` (PROVISIONAL): the JSON Schema of the entries of a catalog. */
export interface CatalogSchema {
  catalog: string;
  schema: JsonSchema;
}

/**
 * One level of a protection need. The levels a choice offers, their order and their labels are the `enum` of the
 * service schema and the served `directory` labels; the id stays code because the logic compares it.
 */
export type ProtectionLevel = 'normal' | 'high' | 'very-high';

/** The three dimensions of a protection need. */
export const PROTECTION_DIMENSIONS = ['confidentiality', 'integrity', 'availability'] as const;

/** One dimension of a protection need. */
export type ProtectionDimension = (typeof PROTECTION_DIMENSIONS)[number];

/** A protection need per dimension. */
export type ProtectionNeeds = Record<ProtectionDimension, ProtectionLevel>;

/**
 * One service or external party a service reaches through `dependsOn` (PROVISIONAL): `counts` when it is a service that
 * is not retired and whose needs are known; an external party has none.
 */
export interface Dependency {
  /** The reference, `catalogs/<catalog>/<id>`. */
  ref: string;
  /** The name of the entry: a plain text or a text per language, read through `entryName`. */
  name: string | LocalText;
  /** How many steps from the service: 1 is a direct dependency. */
  depth: number;
  /** The reference it was first reached from. */
  via: string;
  retired: boolean;
  counts: boolean;
  protectionNeeds: ProtectionNeeds | null;
}

/** What a service's protection needs come to once the dependencies are read (AUN-DIR-5; PROVISIONAL). */
export interface EffectiveNeeds {
  /** The highest value per dimension over the service and every dependency that counts. */
  protectionNeeds: ProtectionNeeds;
  /** The reference that decides each dimension: the first of the service itself and then the dependencies. */
  decidedBy: Record<ProtectionDimension, string>;
  /** Every service and external party reachable through `dependsOn`, breadth first. */
  dependencies: Dependency[];
  /** The references of the services on a cycle the service is on or reaches; `null` without one. */
  cycle: string[] | null;
}

/** One line of the signed history of a catalog entry (PROVISIONAL). */
export interface CatalogHistoryLine {
  kind: 'create' | 'save' | 'retire';
  at: string;
  by: Person;
}

/** `GET /api/v1/catalogs/{catalog}/{id}` (PROVISIONAL): the whole entry. */
export interface CatalogEntryRead {
  catalog: string;
  id: string;
  /** The name of the entry: a plain text or a text per language, read through `entryName`. */
  name: string | LocalText;
  retired: boolean;
  /** The entry as the schema of its catalog holds it. */
  value: JsonObject;
  /** The effective protection needs of a service; `null` for every other catalog. */
  effective: EffectiveNeeds | null;
  at: string;
  /** The signed history, newest first. */
  history: CatalogHistoryLine[];
}

/** `201` of `POST /api/v1/catalogs/{catalog}`. */
export interface CatalogCreated {
  outcome: 'CREATED';
  catalog: string;
  id: string;
  address: string;
  at: string;
}

/** `200` of `PUT /api/v1/catalogs/{catalog}/{id}`. */
export interface CatalogSaved {
  outcome: 'SAVED';
  catalog: string;
  id: string;
  at: string;
}

/** `200` of `POST /api/v1/catalogs/{catalog}/{id}/retirement`. */
export interface CatalogRetired {
  outcome: 'RETIRED';
  catalog: string;
  id: string;
  at: string;
}

/** `catalog-changed` on the event stream (PROVISIONAL): someone saved, created or retired an entry. */
export const CATALOG_CHANGED_EVENT = 'catalog-changed';

/** The data of `catalog-changed`. */
export interface CatalogChangedEvent {
  catalog: string;
  id: string;
  by?: Person;
}

/**
 * The body of `PUT /api/v1/directory/me` of the first login (AUN-DIR-2): the ids of one team and one role without their
 * prefix. `binding` is a candidate's pseudonym or `new`, sent after `BINDING_CANDIDATES` (PROVISIONAL).
 */
export interface DirectoryEntry {
  name: string;
  team: string;
  role: string;
  binding?: string;
}

/** The body of `PUT /api/v1/directory/me` of a user who has an entry: one to five memberships (PROVISIONAL). */
export interface OwnEntryChange {
  name: string;
  memberships: Membership[];
  /**
   * The whole list of tag references of the own entry (PROVISIONAL, rest-api.adoc, the row of
   * `PUT /api/v1/directory/me`); left out, the tags stay as they are.
   */
  tags?: string[];
}

/** The answer of a successful save of the own entry; `confirmedAt` is there for a change of an existing entry. */
export interface DirectorySaved {
  outcome: 'SAVED';
  pseudonym: string;
  confirmedAt?: string;
}

/** The answer of `POST /api/v1/directory/me/confirmation` (PROVISIONAL). */
export interface DirectoryConfirmed {
  outcome: 'CONFIRMED';
  confirmedAt: string;
}

/** One candidate of the refusal `BINDING_CANDIDATES`: a prefilled entry the person may take over (PROVISIONAL). */
export interface BindingCandidate {
  pseudonym: string;
  name: string;
  memberships: Membership[];
}

/** One descriptor document of the Backstage import: its name and its text (PROVISIONAL). */
export interface ImportDocument {
  name: string;
  content: string;
}

/** An entry the import created, or would create. */
export interface ImportCreated {
  catalog: string;
  id: string;
  name: string;
}

/** An entry the import updated, or would update, with the fields of its value that change, as dotted paths. */
export interface ImportUpdated extends ImportCreated {
  changed: string[];
}

/** What the import left out of a descriptor. `field` and `detail` may be `null`. */
export interface ImportLeftOut {
  entity: string;
  field: string | null;
  /** `NAMESPACE_NOT_DEFAULT`, `REFERENCE_KIND_NOT_SUPPORTED`, `LIFECYCLE_UNMAPPED`, `DEFAULTS_MISSING` or `KIND_NOT_SUPPORTED`. */
  reason: string;
  detail: string | null;
}

/** The answer of the preview (`PREVIEW`) and of the import (`IMPORTED`): one shape (PROVISIONAL). */
export interface ImportResult {
  outcome: 'PREVIEW' | 'IMPORTED';
  created: ImportCreated[];
  updated: ImportUpdated[];
  unchanged: number;
  leftOut: ImportLeftOut[];
}

/** One person of the prefill request: a name and one to five memberships (PROVISIONAL). */
export interface PersonDraft {
  name: string;
  memberships: Membership[];
  /** The tag references of the person (PROVISIONAL, rest-api.adoc, the row of `POST /api/v1/directory/persons`). */
  tags?: string[];
}

/** The answer of `POST /api/v1/directory/persons`. */
export interface PersonsCreated {
  outcome: 'CREATED';
  persons: PersonSummary[];
}

/** The answer of `POST /api/v1/directory/erasures`. */
export interface Erased {
  outcome: 'ERASED';
  pseudonym: string;
  erasedOn: string;
}

/** The answer of `POST /api/v1/auth/logout`. */
export interface LogoutAnswer {
  redirect: string;
}

/** A JSON value. */
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

/** A JSON object. */
export type JsonObject = { [key: string]: JsonValue };

/**
 * `document-saved` on the event stream (AUN-WEB-5). `part` and `by` are optional (rest-api.adoc, Events of the
 * Lifecycle; PROVISIONAL): the part the save changed, and who saved. For a document of the generic lens `fields` are
 * JSON Pointers into the value of `part`.
 */
export interface DocumentSavedEvent {
  repository: string;
  id: string;
  fields: string[];
  part?: string;
  by?: { pseudonym: string; name: string };
}

/**
 * The events of the document lifecycle on the stream (rest-api.adoc, Events of the Lifecycle): the open sheet of a document
 * reads it again on any of them.
 */
export const LIFECYCLE_EVENTS = [
  'document-saved',
  'document-created',
  'document-transitioned',
  'release-requested',
] as const;

/** `document-created` on the event stream (PROVISIONAL): the lists refresh. */
export interface DocumentCreatedEvent {
  repository: string;
  id: string;
  kind: string;
}

/** `document-transitioned` on the event stream (PROVISIONAL), for a submit and for a release. */
export interface DocumentTransitionedEvent {
  repository: string;
  id: string;
  state: WorkflowState;
  version: number;
  by: { pseudonym: string; name: string };
}

/** `release-requested` on the event stream (PROVISIONAL): Due refreshes. */
export interface ReleaseRequestedEvent {
  repository: string;
  id: string;
  requestId: string;
}

/*
 * Documents and SAMM (AUN-WEB-5, AUN-WEB-6, AUN-SAMM-1 … AUN-SAMM-6).
 *
 * The request paths are those of the specification; the shapes of the answers it leaves open are PROVISIONAL and
 * shaped by the visual design: the scope list, the scope, the assessment with its parts and signed history, and the
 * diff. They are marked where they are declared.
 */

/** A person as a document shows them: the pseudonym it stores and the name the directory resolves. */
export interface Person {
  pseudonym: string;
  name: string;
  role?: string;
}

/**
 * The workflow state of a document. The states a choice offers, their order and their names are the ones the server
 * serves for the document type ({@link CategoryStates}); the id stays code because the logic compares it.
 */
export type WorkflowState = 'draft' | 'in-review' | 'released';

/**
 * One line of a document's signed history: a commit, written by a person at a time (PROVISIONAL shape). The words
 * come from the catalogue by `kind`; the server sends no sentence.
 */
export interface HistoryLine {
  at: string;
  by: Person;
  kind: 'create' | 'save' | 'submit' | 'release' | 'complete' | 'reopen';
  /** The part a save changed, such as a practice id. */
  part?: string;
  /** The stage a completion or a reopening names (an incident, PROVISIONAL). */
  stage?: string;
  /** How many fields the save changed. */
  count?: number;
  /** The tag a release wrote. */
  tag?: string;
}

/** The loaded version of one part (one file) of a document: its blob id and who saved it when. */
export interface PartVersion {
  blob: string;
  savedAt: string;
  savedBy: Person;
}

/** A release of a document. */
export interface ReleaseInfo {
  tag: string;
  at: string;
  by: Person;
}

/** One answer of a model's answer set. */
export interface SammAnswerOption {
  value: number;
  text: string;
}

/** One question of a stream at one maturity level. */
export interface SammQuestion {
  id: string;
  level: 1 | 2 | 3;
  activity: string;
  text: string;
  quality: string[];
  answers: SammAnswerOption[];
}

/** One stream of a practice. */
export interface SammStream {
  letter: 'A' | 'B';
  name: string;
  questions: SammQuestion[];
}

/** One security practice. */
export interface SammPractice {
  id: string;
  shortName: string;
  name: string;
  description: string;
  streams: SammStream[];
}

/** One business function. */
export interface SammFunction {
  id: string;
  name: string;
  practices: SammPractice[];
}

/**
 * `GET /api/v1/samm/models/{version}`: a pinned model version in the installation's content language (PROVISIONAL
 * path).
 */
export interface SammModel {
  model: string;
  version: string;
  /** The language of the model's texts (`en`, `de`): the variant the server answered for the content language. */
  language: string;
  source: string;
  licence: string;
  attribution: string;
  functions: SammFunction[];
}

/** The subject of a scope (AUN-SAMM-2). */
export interface SammSubject {
  kind: 'team' | 'service' | 'organisation';
  id?: string;
  name: string;
}

/** One scope of the list (PROVISIONAL). */
export interface SammScopeSummary {
  id: string;
  title: string;
  subject: SammSubject;
  latest: { assessment: string; title: string; date: string; overall: number } | null;
  open: { assessment: string; title: string; state: WorkflowState } | null;
  assessments: number;
}

/** `GET /api/v1/samm/scopes` (PROVISIONAL). */
export interface SammScopeList {
  scopes: SammScopeSummary[];
}

/** The target of one practice (`targets.yaml`). */
export interface SammTarget {
  target: number;
  due?: string;
}

/** One assessment of a scope (PROVISIONAL). */
export interface SammAssessmentSummary {
  /** The address segment. */
  id: string;
  /** The document id. */
  document: string;
  title: string;
  date: string;
  state: WorkflowState;
  modelVersion: string;
  /** The overall score of a submitted or released assessment; `null` for a draft. */
  overall: number | null;
  answered: number;
  release: ReleaseInfo | null;
}

/**
 * `GET /api/v1/samm/scopes/{scope}` (PROVISIONAL). The scope is a document without a workflow: `document` is its id for
 * the generic save and `parts` holds the blob of its `data` and of the roadmap, `targets` (rest-api.adoc, SAMM Requests).
 */
export interface SammScope {
  id: string;
  document: string;
  title: string;
  subject: SammSubject;
  modelVersion: string;
  targets: Record<string, SammTarget>;
  parts: Record<string, PartVersion>;
  assessments: SammAssessmentSummary[];
}

/** One pinned model version of `GET /api/v1/samm/models` (PROVISIONAL). */
export interface SammModelPin {
  version: string;
  source: string;
  checksum: string;
  /** The day the version was pinned, `YYYY-MM-DD`. */
  pinnedAt: string;
  /** Whether the application takes the version for a new scope or assessment. */
  default: boolean;
}

/** `GET /api/v1/samm/models` (PROVISIONAL): newest first; empty for an installation that pins none. */
export interface SammModelList {
  models: SammModelPin[];
}

/** The body of `POST /api/v1/samm/scopes` (PROVISIONAL): `subject` is `catalogs/team/<id>`, `catalogs/service/<id>` or `organisation`. */
export interface SammScopeDraft {
  title: string;
  subject: string;
  modelVersion?: string;
  targets?: Record<string, SammTarget>;
}

/** The answer of `POST /api/v1/samm/scopes` (`201`). */
export interface SammScopeCreated {
  outcome: 'CREATED';
  /** The address segment the server assigned. */
  id: string;
  document: string;
  address: string;
  at: string;
  parts: Record<string, PartVersion>;
}

/** The body of `POST /api/v1/samm/{scope}/assessments` (PROVISIONAL): `assessors` are further pseudonyms. */
export interface SammAssessmentDraft {
  title: string;
  date: string;
  modelVersion?: string;
  assessors?: string[];
}

/** The answer of `POST /api/v1/samm/{scope}/assessments` (`201`): the assessment is empty and a draft. */
export interface SammAssessmentCreated {
  outcome: 'CREATED';
  /** The address segment the server assigned. */
  id: string;
  document: string;
  scope: string;
  address: string;
  state: WorkflowState;
  at: string;
  parts: Record<string, PartVersion>;
}

/** One point of the trend of a scope: a released assessment with its scores, unrounded. */
export interface SammTrendPoint {
  assessment: string;
  document: string;
  title: string;
  date: string;
  overall: number;
  /** The score per business function id. */
  functions: Record<string, number>;
  /** The score per practice id. */
  practices: Record<string, number>;
}

/** `GET /api/v1/samm/{scope}/trend` (PROVISIONAL): one model version, oldest first. */
export interface SammTrend {
  scope: string;
  /** The model version of the points; `null` for a scope without a released assessment. */
  modelVersion: string | null;
  /** The released assessments of other model versions, which the trend does not mix. */
  omitted: number;
  points: SammTrendPoint[];
}

/** One answer of an assessment. */
export interface SammAnswer {
  answer: number | null;
  comment?: string | null;
}

/**
 * One evidence link of a practice (AUN-SAMM-7): a titled absolute `https` address, for one question of the practice or
 * for the practice as a whole (`question` is `null`).
 */
export interface SammEvidenceLink {
  question: string | null;
  title: string;
  url: string;
}

/** `GET /api/v1/documents/samm-assessments/{id}` (PROVISIONAL shape of the read). */
export interface SammAssessment {
  id: string;
  repository: string;
  scope: string;
  slug: string;
  title: string;
  date: string;
  modelVersion: string;
  state: WorkflowState;
  assessors: Person[];
  /** Per practice id, per question id. */
  answers: Record<string, Record<string, SammAnswer>>;
  /** The evidence links per practice id, in the order they were entered; a practice without a link is absent. */
  evidence: Record<string, SammEvidenceLink[]>;
  /** The loaded version of every practice file. */
  parts: Record<string, PartVersion>;
  history: HistoryLine[];
  release: ReleaseInfo | null;
}

/** A score difference. */
export interface ScoreDelta {
  from: number;
  to: number;
  delta: number;
}

/** `GET /api/v1/samm/{scope}/compare` (AUN-SAMM-5). */
export interface SammComparison {
  from: string;
  to: string;
  modelVersion: string;
  overall: ScoreDelta;
  functions: (ScoreDelta & {
    id: string;
    practices: (ScoreDelta & { id: string; streams: (ScoreDelta & { letter: 'A' | 'B' })[] })[];
  })[];
}

/** One changed field of a diff. */
export interface DiffChange {
  /** The JSON Pointer of the field. */
  pointer: string;
  before: unknown;
  after: unknown;
}

/** One section of a diff: a part (a practice, a stage) and its changes. */
export interface DiffSection {
  part: string;
  changes: DiffChange[];
}

/** `GET /api/v1/documents/{repository}/{id}/diff?from=released` (PROVISIONAL shape). */
export interface DocumentDiff {
  repository: string;
  id: string;
  /** The tag compared against; `null` before the first release. */
  from: string | null;
  to: string;
  sections: DiffSection[];
}

/** The body of a draft or a save: the changed parts with the blob ids the form loaded. */
export interface SaveRequest {
  parts: Record<string, { blob: string; fields: Record<string, unknown> }>;
}

/** `PUT /api/v1/drafts/…`. */
export interface DraftSaved {
  outcome: 'DRAFT_SAVED';
  at: string;
}

/**
 * `POST /api/v1/documents/…/save`. A save after a release of a document type released more than once adds `state`
 * (`draft`) and the next `version` (rest-api.adoc, Document Lifecycle Requests).
 */
export interface Saved {
  outcome: 'SAVED';
  at: string;
  parts: Record<string, PartVersion>;
  state?: WorkflowState;
  version?: number;
}

/** One field that differs in a `CONFLICT`: the own value and the other value. */
export interface ConflictField {
  pointer: string;
  own: unknown;
  other: unknown;
  by: Person;
}

/** The body of a `CONFLICT` refusal: per part (file), the fields that differ. */
export interface ConflictDetails {
  outcome: 'CONFLICT';
  conflicts: { part: string; blob: string; fields: ConflictField[] }[];
}

/** A transition's answer; `version` and `at` are those of the generic documents (PROVISIONAL). */
export interface Transitioned {
  outcome: 'TRANSITIONED';
  state: WorkflowState;
  version?: number;
  at?: string;
}

/** The body of a `MANDATORY_FIELDS_MISSING` refusal: the JSON Pointers of the empty mandatory fields. */
export interface MissingFields {
  outcome: 'MANDATORY_FIELDS_MISSING';
  missing: string[];
}

/** The body of a `DOCUMENT_RELEASED` refusal: the tag of the release that froze the document. */
export interface DocumentReleasedDetails {
  outcome: 'DOCUMENT_RELEASED';
  tag?: string;
}

/** `POST /api/v1/releases/…`. */
export interface Released {
  outcome: 'RELEASED';
  tag: string;
  at: string;
}

/** A JSON Schema as the form kit reads it (Draft 2020-12, with the `x-` keywords of AUN-WEB-4); the keywords are open. */
export interface JsonSchema {
  [keyword: string]: unknown;
}

/** One document type of a category with its repository and its schema (`GET /api/v1/categories/{category}/schema`). */
export interface KindSchema {
  id: string;
  repository: string;
  schema: JsonSchema;
}

/** `GET /api/v1/categories/{category}/schema` (PROVISIONAL): every document type of the category. */
export interface CategorySchema {
  category: string;
  kinds: KindSchema[];
}

/**
 * The display descriptor of one value of a kept `enum` or of one workflow state (PROVISIONAL): its id, the name and the
 * description per language, an icon of the application's set written with `-` and a colour of the closed set. Every
 * member but `id` may be absent.
 */
export interface ValueDescriptor {
  id: string;
  name?: LocalText;
  description?: LocalText;
  icon?: string;
  color?: string;
}

/**
 * `GET /api/v1/labels/{element}` (PROVISIONAL, rest-api.adoc): the descriptors of the values of every `enum` the element
 * keeps, keyed by `<document type>.<path of the field>` (`risk.rating`, `service.lifecycle`), each list in the declared
 * order of the values. A field whose values are a catalog has no labels here.
 */
export interface LabelsAnswer {
  element?: string;
  labels: Record<string, ValueDescriptor[]>;
}

/** The workflow states of one document type, in the order of its workflow. */
export interface KindStates {
  id: string;
  states: ValueDescriptor[];
}

/** `GET /api/v1/categories/{category}/states` (PROVISIONAL, rest-api.adoc): the states of every document type. */
export interface CategoryStates {
  category: string;
  kinds: KindStates[];
}

/** `POST /api/v1/render/asciidoc`: the sanitised HTML of the source (PROVISIONAL). */
export interface RenderedAsciiDoc {
  html: string;
}

/** The state of a person entry: bound to a login, prefilled and not yet bound, or erased (a former member). */
export type PersonState = 'bound' | 'unbound' | 'former';

/** One person of `GET /api/v1/directory/persons` (PROVISIONAL); the name is `null` for a former member. */
export interface PersonSummary {
  pseudonym: string;
  name: string | null;
  state: PersonState;
  memberships: Membership[];
  /**
   * The initials the directory keeps for the person, `ZM`, unique among its members (PROVISIONAL, rest-api.adoc, the
   * row of `GET /api/v1/directory/persons`); `null` where the name is unknown, and absent from an older server, where the web app
   * derives them from the name
   * (`personInitials` of `directory.ts`).
   */
  initials?: string | null;
  /**
   * The tag references set on the person (PROVISIONAL, rest-api.adoc, the row of `GET /api/v1/directory/persons`); a
   * former member has none, and an older server leaves the member out.
   */
  tags?: string[];
}

/** `GET /api/v1/directory/persons`: at most 100 entries, `truncated` when more matched. */
export interface PersonList {
  persons: PersonSummary[];
  truncated: boolean;
}

/** `GET /api/v1/directory/persons/{pseudonym}`: one person as the form shows them. */
export interface PersonDetail extends PersonSummary {
  erasedOn: string | null;
}

/** One answer of `GET /api/v1/references/resolve` (PROVISIONAL). */
export interface ReferenceAnswer {
  ref: string;
  found: boolean;
  title: string | null;
  address: string | null;
  retired: boolean;
}

/** `GET /api/v1/references/resolve`: one entry per reference asked, in the order asked. */
export interface ReferenceList {
  references: ReferenceAnswer[];
}

/*
 * The document lifecycle of the generic documents lens (rest-api.adoc, The Document Lifecycle and Document Lifecycle
 * Requests). Everything here is PROVISIONAL like the requests.
 */

/** One document type of a category with the repository that holds its documents. */
export interface CategoryKind {
  id: string;
  repository: string;
}

/**
 * One category of `GET /api/v1/categories` (PROVISIONAL). `generic` marks the categories the generic lens shows;
 * `enabled` is `false` for a switched-off custom category that still holds documents, and absent for one that is on.
 */
export interface Category {
  id: string;
  generic: boolean;
  enabled?: boolean;
  kinds: CategoryKind[];
}

/** `GET /api/v1/categories`. */
export interface CategoryList {
  categories: Category[];
}

/** One document of `GET /api/v1/documents/{repository}`. */
export interface DocumentSummary {
  id: string;
  kind: string;
  title: string;
  state: WorkflowState;
  version: number;
  updatedAt: string;
  updatedBy: Person;
  /** The last release, `null` for a document never released. */
  release: { tag: string; at: string } | null;
  /** Whether a release request is pending. */
  requested: boolean;
  /** The canonical address of the document. */
  address: string;
}

/** `GET /api/v1/documents/{repository}`: at most 500 documents, newest change first. */
export interface DocumentList {
  repository: string;
  documents: DocumentSummary[];
  truncated: boolean;
}

/** One hit of `GET /api/v1/search?q=`. */
export interface SearchResult {
  repository: string;
  id: string;
  category: string;
  kind: string;
  title: string;
  state: WorkflowState;
  address: string;
}

/** `GET /api/v1/search?q=`: at most 20 hits. */
export interface SearchResults {
  query: string;
  results: SearchResult[];
  truncated: boolean;
}

/**
 * A transition the workflow offers in the current state (the web app reads the user's rights from the session).
 * `release` marks the release itself, whose text is always "Release".
 */
export interface DocumentTransition {
  id: string;
  to: WorkflowState;
  right: Action;
  stepUp: boolean;
  release?: boolean;
}

/** The release request a document read carries: who asked, when, and the comment. */
export interface ReleaseRequest {
  id: string;
  by: Person;
  at: string;
  comment: string;
}

/** One part of a generic document read: its loaded version and its value, which the form edits. */
export interface DocumentPart extends PartVersion {
  value: JsonObject;
}

/** The user's own draft of a document: when it was kept, and per part the blob it started from and its fields. */
export interface DocumentDraft {
  at: string;
  parts: Record<string, { blob: string; fields: Record<string, unknown> }>;
}

/** What a revision read says about the revision. */
export interface RevisionAt {
  ref: string;
  kind: 'create' | 'save' | 'submit' | 'release' | 'complete' | 'reopen';
  commit: string;
  tag: string | null;
  at: string;
  by: Person;
}

/** `GET /api/v1/documents/{repository}/{id}`, and with `?at=` the document as it was then (the member `at`). */
export interface DocumentRead {
  repository: string;
  id: string;
  category: string;
  kind: string;
  title: string;
  state: WorkflowState;
  /** The number of the working state: `1` until the first release, `n+1` after the release `v<n>` and the next save. */
  version: number;
  /** `true` for a document that refuses every save (a released SAMM assessment, a revision). */
  frozen: boolean;
  /** Per part; a single-file document type has one part, `data`. */
  parts: Record<string, DocumentPart>;
  draft: DocumentDraft | null;
  history: HistoryLine[];
  release: ReleaseInfo | null;
  releaseRequest: ReleaseRequest | null;
  transitions: DocumentTransition[];
  /** Present on a revision read only. */
  at?: RevisionAt;
}

/** One revision of `GET /api/v1/documents/{repository}/{id}/revisions`; `ref` is what `?at=` takes. */
export interface Revision {
  ref: string;
  commit: string;
  kind: RevisionAt['kind'];
  tag: string | null;
  version: number;
  at: string;
  by: Person;
}

/** `GET /api/v1/documents/{repository}/{id}/revisions`. */
export interface RevisionList {
  repository: string;
  id: string;
  revisions: Revision[];
  truncated: boolean;
}

/** The body of `POST /api/v1/documents/{repository}`: the first save of a new document. */
export interface CreateRequest {
  kind: string;
  /** The reference of the SAMM practice or the threat a new risk is made from (rest-api.adoc, Risks from a Gap or a Threat). */
  origin?: string;
  /** The year of awareness a new incident is listed under (rest-api.adoc, Creating and Saving). */
  year?: number;
  parts: Record<string, { fields: Record<string, unknown> }>;
}

/** `201` of `POST /api/v1/documents/{repository}`: the server assigns the id. */
export interface Created {
  outcome: 'CREATED';
  id: string;
  repository: string;
  address: string;
  state: WorkflowState;
  version: number;
  at: string;
  parts: Record<string, PartVersion>;
  /** Present when the request named an origin: whether the transfer was written into the threat model (PROVISIONAL). */
  origin?: { ref: string; recorded: boolean };
}

/**
 * A team or a service named in a report: the kind, the id and the name. A subject of a scope may be the organisation,
 * which has no id.
 */
export interface ReportOwner {
  kind: 'team' | 'service' | 'organisation';
  id?: string;
  name: string;
}

/** The newest released assessment of a scope in the summary of the dashboard. */
export interface ReportsSammLatest {
  scope: string;
  name: string;
  assessment: string;
  date: string;
  overall: number;
  /** The overall score minus the one of the release before it of the same model version; `null` when there is none. */
  change: number | null;
}

/** The SAMM section of the summary. */
export interface ReportsSammSummary {
  scopes: number;
  withoutRelease: number;
  open: number;
  latest: ReportsSammLatest[];
}

/** The threat-model section of the summary. */
export interface ReportsThreatSummary {
  services: number;
  withModel: number;
  withoutModel: number;
  openThreats: number;
  untreatedThreats: number;
  overdue: number;
  dueSoon: number;
}

/**
 * The rating of a risk. The ratings a choice offers and their order are the `enum` of the risk schema; the id stays
 * code because the logic compares it.
 */
export type RiskRating = 'low' | 'medium' | 'high' | 'critical';

/** The risk section of the summary. */
export interface ReportsRiskSummary {
  entries: number;
  byRating: Record<RiskRating, number>;
  dueSoon: number;
  overdue: number;
  /** The time of the newest release of the register; `null` for a register without one. */
  latestRelease: string | null;
}

/**
 * `GET /api/v1/reports/summary` (PROVISIONAL): one section per repository the user may read; a section is absent when
 * the user may not read its repository.
 */
export interface ReportsSummary {
  today: string;
  samm?: ReportsSammSummary;
  threatModels?: ReportsThreatSummary;
  risks?: ReportsRiskSummary;
}

/** One point of the trend of a scope in the report: a released assessment with its overall and function scores. */
export interface SammReportPoint {
  assessment: string;
  document: string;
  title: string;
  date: string;
  overall: number;
  /** The score per business function id. */
  functions: Record<string, number>;
}

/** One scope of the trend report. */
export interface SammReportScope {
  scope: string;
  title: string;
  subject: ReportOwner;
  /** The model version of the points; `null` for a scope without a released assessment. */
  modelVersion: string | null;
  /** The released assessments of other model versions, which the report does not mix. */
  omitted: number;
  points: SammReportPoint[];
}

/** `GET /api/v1/reports/samm-trend` (PROVISIONAL): every scope in the order of the scope list. */
export interface SammTrendReport {
  scopes: SammReportScope[];
}

/** The review state of a threat model (AUN-TM-3, AUN-TM-4). */
export const THREAT_STATUSES = ['overdue', 'due-soon', 'ok', 'unreleased'] as const;

/** The review state of a threat model. */
export type ThreatStatus = (typeof THREAT_STATUSES)[number];

/** A service named in the threat evaluation. */
export interface ReportService {
  id: string;
  name: string;
}

/** The counts of the threats of one model. */
export interface ThreatCounts {
  total: number;
  open: number;
  /** Open, without a countermeasure and not transferred; never more than `open`. */
  untreated: number;
  /** Carrying a reference into the risk register. */
  transferred: number;
}

/** One row of the threat evaluation: a threat model and its review. */
export interface ThreatEvaluationModel {
  service: ReportService;
  protectionNeed: ProtectionLevel;
  /** An ISO 8601 period: `P6M`, `P12M` or `P24M`. */
  reviewInterval: string;
  model: string;
  address: string;
  state: WorkflowState;
  /** The number of the last release; `null` before the first. */
  version: number | null;
  lastReview: string | null;
  daysSinceReview: number | null;
  reviewDue: string | null;
  /** Negative when the review is overdue. */
  dueInDays: number | null;
  status: ThreatStatus;
  threats: ThreatCounts;
}

/** A service without a threat model. */
export interface ServiceWithoutModel {
  service: ReportService;
  lifecycle: string;
  owner: ReportOwner;
  protectionNeed: ProtectionLevel;
  address: string;
}

/** `GET /api/v1/reports/threat-evaluation` (PROVISIONAL): one row per threat model, and the services without one. */
export interface ThreatEvaluation {
  today: string;
  models: ThreatEvaluationModel[];
  withoutModel: ServiceWithoutModel[];
}

/**
 * The status of one threat: not yet decided, treated by countermeasures, or accepted (rest-api.adoc, The Data Shape of
 * a Threat Model). The statuses a choice offers are the `enum` of the threat-model schema; the id stays code because
 * the logic compares it.
 */
export type ThreatTreatment = 'open' | 'mitigated' | 'accepted';

/**
 * The status of one countermeasure. The statuses a choice offers are the `enum` of the threat-model schema; the id
 * stays code because the logic compares it.
 */
export type MitigationStatus = 'planned' | 'implemented';

/** One threat of the model file (the subset of Open Threat Model the application reads and writes). */
export interface OtmThreat {
  id: string;
  name: string;
  description?: string;
  categories?: string[];
  risk: { likelihood: number; impact: number };
  attributes: {
    status: ThreatTreatment;
    /** The reference `isms/risk/<id>` of the risk the threat became; written by the transfer only. */
    transferred?: string;
  };
}

/** One countermeasure of the model file: it belongs to one threat. */
export interface OtmMitigation {
  id: string;
  name: string;
  description?: string;
  riskReduction: number;
  attributes: {
    /** The `id` of the threat the countermeasure treats. */
    threat: string;
    status?: MitigationStatus;
    /** The ids of the issues that carry out the work, entered by a person; no issue tracker is connected. */
    issues?: string[];
  };
}

/** The review of the last released version of a threat model (rest-api.adoc, A Threat Model). */
export interface ThreatModelReview {
  today: string;
  protectionNeed: ProtectionLevel;
  /** An ISO 8601 period of months: `P6M`, `P12M` or `P24M`. */
  reviewInterval: string;
  /** The interval of every protection need: the table of the kind. */
  reviewIntervals: Record<ProtectionLevel, string>;
  lastReview: string | null;
  daysSinceReview: number | null;
  reviewDue: string | null;
  dueInDays: number | null;
  status: ThreatStatus;
}

/** The generated diagram of a model: a vector image as a data URL. */
export interface ThreatModelDiagram {
  mediaType: string;
  width: number;
  height: number;
  dataUrl: string;
}

/** `GET /api/v1/threat-models/{service}/{model}` (PROVISIONAL): the generic document read with the members of the model. */
export interface ThreatModelRead extends DocumentRead {
  service: ReportService;
  /** The address segment of the model. */
  model: string;
  address: string;
  review: ThreatModelReview;
  threats: ThreatCounts;
  /** `null` for a model without a component. */
  diagram: ThreatModelDiagram | null;
}

/** One model in the page of a service. */
export interface ThreatModelSummary {
  model: string;
  document: string;
  title: string;
  address: string;
  state: WorkflowState;
  version: number | null;
  lastReview: string | null;
  daysSinceReview: number | null;
  reviewDue: string | null;
  dueInDays: number | null;
  status: ThreatStatus;
  threats: ThreatCounts;
  requested: boolean;
  updatedAt: string;
}

/** A recipe the person started and has not finished. */
export interface ThreatRecipeDraft {
  recipe: string;
  /** The title of the recipe in the language of the request. */
  title: string;
  /** The zero-based step the person goes on to. */
  step: number;
  at: string;
}

/** `GET /api/v1/threat-models/{service}` (PROVISIONAL): a service, its models and the person's recipe drafts. */
export interface ThreatModelService {
  today: string;
  service: {
    id: string;
    name: string;
    lifecycle: string;
    retired: boolean;
    owner: ReportOwner;
    protectionNeed: ProtectionLevel;
    reviewInterval: string;
  };
  reviewIntervals: Record<ProtectionLevel, string>;
  models: ThreatModelSummary[];
  drafts: ThreatRecipeDraft[];
}

/** One recipe of the list `GET /api/v1/categories/threat-models/recipes` (PROVISIONAL): `steps` is the number of steps. */
export interface ThreatRecipeSummary {
  id: string;
  title: string;
  description: string;
  steps: number;
}

/** `GET /api/v1/categories/threat-models/recipes?lang=` (PROVISIONAL). */
export interface ThreatRecipeList {
  recipes: ThreatRecipeSummary[];
}

/** One step of a recipe: its guidance is an AsciiDoc fragment, `fills` a JSON Pointer into the model file. */
export interface ThreatRecipeStep {
  id: string;
  title: string;
  guidance: string;
  fills: string;
}

/** `GET /api/v1/categories/threat-models/recipes/{recipe}?lang=` (PROVISIONAL), the texts in the language asked for. */
export interface ThreatRecipe {
  id: string;
  title: string;
  description: string;
  steps: ThreatRecipeStep[];
}

/** The fields of one part of a recipe draft or a create: a JSON Pointer into the part's value and its new value. */
export interface PartFields {
  fields: Record<string, JsonValue>;
}

/** The parts of a recipe draft and of a create; the part `data` is absent while nothing of it was filled in. */
export interface RecipeParts {
  model: PartFields;
  data?: PartFields;
}

/** The unfinished recipe of the person for one service. */
export interface RecipeDraftBody {
  /** The zero-based step the person goes on to; the number of steps for the final page. */
  step: number;
  at: string;
  parts: Partial<RecipeParts>;
}

/** `GET /api/v1/threat-models/{service}/drafts/{recipe}` (PROVISIONAL): `draft` is `null` for none. */
export interface ThreatRecipeDraftRead {
  service: string;
  recipe: string;
  draft: RecipeDraftBody | null;
}

/** The body of `PUT /api/v1/threat-models/{service}/drafts/{recipe}`: the draft is replaced as a whole. */
export interface RecipeDraftRequest {
  step: number;
  parts: Partial<RecipeParts>;
}

/** The body of `POST /api/v1/threat-models/{service}` (PROVISIONAL): the first save of a new model. */
export interface ThreatModelCreate {
  recipe?: string;
  parts: RecipeParts;
}

/** The answer of `POST /api/v1/threat-models/{service}` (`201`). */
export interface ThreatModelCreated {
  outcome: 'CREATED';
  /** The address segment the server derived from the name of the project. */
  model: string;
  document: string;
  address: string;
  state: WorkflowState;
  version: number;
  at: string;
  parts: Record<string, PartVersion>;
}

/** What a read of the risk register names: the date or tag it was asked for and the commit it read. */
export interface RiskRegisterAsOf {
  /** The parameter as given; `null` for the register as of now. */
  requested: string | null;
  /** The day the register is as of, UTC. */
  date: string;
  tag: string | null;
  /** Seven hexadecimal digits; `null` for a date before the first commit. */
  commit: string | null;
  at: string | null;
}

/** One tag of the register. */
export interface RiskRegisterTag {
  tag: string;
  commit: string;
  at: string;
}

/** The origin of a risk: a SAMM practice or a threat. */
export interface RiskReference {
  ref: string;
  title: string;
  address: string;
}

/** One released risk of the register as it was at the commit read. */
export interface RiskSummary {
  /** `R-<n>`. */
  id: string;
  /** The address segment, in lower case. */
  entry: string;
  title: string;
  rating: RiskRating;
  treatment: 'mitigate' | 'accept' | 'transfer' | 'avoid';
  owner: ReportOwner;
  /** The number of the release shown. */
  version: number;
  releasedAt: string;
  reviewDue: string | null;
  reference: RiskReference | null;
  /** The entry's page; with `as-of` it carries `?at=v<n>`. */
  address: string;
}

/** `GET /api/v1/isms/risks?as-of=` (AUN-ISMS-3): the released entries as of a date or tag. */
export interface RiskRegister {
  asOf: RiskRegisterAsOf;
  /** The newest tags of the register, newest first, at most 20; may be empty. */
  tags: RiskRegisterTag[];
  risks: RiskSummary[];
}

/*
 * Incident reports (UC-IR-1, UC-IR-2, UC-IR-3; rest-api.adoc, Incident Report Requests). Every shape is PROVISIONAL.
 *
 * An incident is a staged document: one part per stage, each stage with its own completion, and the deadlines and the
 * protection needs derived by the server from the parts and the clock.
 */

/** The statuses of a stage (`not-applicable` is derived from the condition, `completed` from the part's completion). */
export const STAGE_STATUSES = ['not-applicable', 'open', 'completed'] as const;

/** The status of a stage. */
export type StageStatus = (typeof STAGE_STATUSES)[number];

/** The condition of a stage as data: a field, or any or all of a list of conditions. */
export type StageCondition =
  { field: string } | { any: StageCondition[] } | { all: StageCondition[] };

/** Who completed a stage, and when. */
export interface StageCompletion {
  at: string;
  by: Person;
}

/** One stage of an incident, as the read declares and derives it (rest-api.adoc, The Stages). */
export interface IncidentStage {
  id: string;
  /** The part (file) that holds the stage's data. */
  part: string;
  /** The stages that come first, by id. */
  after: string[];
  /** The condition under which the stage applies; `null` for a stage that always does. */
  when: StageCondition | null;
  /** The narrative fields of the stage. */
  narrative: string[];
  /** Whether completing the stage asks for step-up. */
  stepUp: boolean;
  status: StageStatus;
  /** A stage that does not apply only because the field of its condition is not answered yet. */
  unanswered: boolean;
  completion: StageCompletion | null;
  /** A completed stage that has an open stage among its predecessors: it was signed off before the reopening. */
  predecessorReopened: boolean;
  /** The JSON Pointers (`/<part>/<field>`) of the empty mandatory fields of an open stage. */
  missing: string[];
  /** The predecessors that are still open. */
  blockedBy: string[];
}

/** The status of a deadline at the time it was computed. */
export type DeadlineStatus = 'OPEN' | 'MET' | 'MISSED';

/** One deadline of an incident, computed from the parts and the clock (rest-api.adoc, The Deadlines). */
export interface IncidentDeadline {
  /** The rule: `gdpr-art33`, `nis2-early-warning`, … */
  rule: string;
  /** The index of the entry of a list rule, else `null`. */
  element: number | null;
  /** The instant the clock started from; `null` while the field that starts it is empty. */
  startedAt: string | null;
  /** The due time; `null` while its date field is empty. */
  due: string | null;
  status: DeadlineStatus;
  /** When the notification that meets it was sent; a late one keeps the deadline `MISSED`. */
  sentAt: string | null;
  /** The pointer of the record that meets it. */
  metBy: string;
}

/** The protection needs derived from the affected services, and the service that decides each. */
export interface IncidentProtection {
  needs: ProtectionNeeds;
  decidedBy: Record<ProtectionDimension, string>;
}

/** `GET /api/v1/incidents/{year}/{incident}`: the generic document read with the members of an incident. */
export interface IncidentRead extends DocumentRead {
  year: number;
  address: string;
  /** The instant the deadlines were computed at. */
  asOf: string;
  stages: IncidentStage[];
  deadlines: IncidentDeadline[];
  /** `null` for an incident without an affected service. */
  protection: IncidentProtection | null;
}

/** One year of `GET /api/v1/incidents`. */
export interface IncidentYear {
  year: number;
  /**
   * The repository of the entry in force on the last day of the year (for the current year, today), a value for display and
   * for a new incident: an incident lies in the `repository` of its own row or read. `null` when no entry was in force.
   */
  repository: string | null;
  /** Whether it is the year of today. */
  current: boolean;
  incidents: number;
  open: number;
  withMissedDeadline: number;
  /**
   * The last day that repository is kept: `null` beside a `repository` for an unlimited retention, and `null` beside a
   * `null` `repository`.
   */
  retentionEnd: string | null;
  address: string;
}

/** `GET /api/v1/incidents`. */
export interface IncidentYears {
  today?: string;
  years: IncidentYear[];
}

/** The count of the deadlines of an incident by status, and the next open one. */
export interface IncidentDeadlineCounts {
  open: number;
  met: number;
  missed: number;
  next: { rule: string; due: string } | null;
}

/** One incident of a year's list. */
export interface IncidentRow {
  id: string;
  /** The repository that holds the incident; the rows of one year can name different ones. */
  repository: string;
  title: string;
  address: string;
  state: WorkflowState;
  version: number;
  frozen: boolean;
  severity: string | null;
  categories: string[];
  personalDataAffected: boolean | null;
  nis2Significant: boolean | null;
  awareAt: string | null;
  resolvedAt: string | null;
  stages: { id: string; status: StageStatus }[];
  deadlines: IncidentDeadlineCounts;
  requested: boolean;
  updatedAt: string;
  updatedBy: Person;
  release: { tag: string; at: string } | null;
}

/** `GET /api/v1/incidents/{year}`. */
export interface IncidentYearList {
  today?: string;
  asOf: string;
  year: number;
  /** As in the row of the year: not the location of every incident, which its own row names. */
  repository: string | null;
  incidents: IncidentRow[];
  truncated: boolean;
}

/** `GET /api/v1/incidents/{year}/{incident}/report`: the AsciiDoc of the generated or the committed report. */
export interface IncidentReport {
  repository: string;
  id: string;
  title: string;
  /** `generated` for the working state (a preview), `committed` for a release. */
  source: 'generated' | 'committed';
  asOf: string;
  /**
   * The language the report is written in (`en`, `de`): the content language recorded with the incident at the first
   * generation of its report, whatever language the interface shows (rest-api.adoc, the row of the report request).
   */
  language: string;
  adoc: string;
}

/** The body of the completion or the reopening of a stage. */
export interface StageRequest {
  /** The blob id of the part the form loaded; without it nothing is compared. */
  blob?: string;
}

/** `200` of `POST …/stages/{stage}/complete` and `…/reopen`. */
export interface StageActed {
  outcome: 'COMPLETED' | 'REOPENED';
  stage: string;
  status: StageStatus;
  at: string;
  completion?: StageCompletion;
  parts: Record<string, PartVersion>;
  stages: { id: string; status: StageStatus }[];
}

/*
 * The risk register as it is worked on, the gaps of a scope and the draft of a risk from an origin (UC-ISMS-2, UC-SAMM-6,
 * UC-TM-3; rest-api.adoc, ISMS Requests). Every shape is PROVISIONAL.
 */

/**
 * The treatment of a risk. The treatments a choice offers are the `enum` of the risk schema; the id stays code because
 * the logic compares it.
 */
export type RiskTreatment = 'mitigate' | 'accept' | 'transfer' | 'avoid';

/** How a review date stands against today, as the server computes it for the register as it is worked on. */
export type ReviewStatus = 'overdue' | 'due-soon' | 'ok' | 'none';

/** One risk in `GET /api/v1/isms/register`: every entry in every state. */
export interface RegisterRisk {
  /** `R-<n>`. */
  id: string;
  /** The address segment, in lower case. */
  entry: string;
  title: string;
  state: WorkflowState;
  /** The number of the working state. */
  version: number;
  /** `null` before the first save that names it: a first save needs only the title. */
  rating: RiskRating | null;
  treatment: RiskTreatment | null;
  owner: ReportOwner | null;
  reviewDue: string | null;
  reviewStatus: ReviewStatus;
  /** The SAMM practice or the threat the risk was made from; `null` for none, or for a person who may not read it. */
  origin: RiskReference | null;
  /** Whether a release request is pending. */
  requested: boolean;
  updatedAt: string;
  updatedBy: Person;
  /** The last release; `null` before the first. */
  release: { tag: string; at: string } | null;
  address: string;
}

/** `GET /api/v1/isms/register`: the register as it is worked on, ordered by the running number. */
export interface RiskList {
  today: string;
  risks: RegisterRisk[];
  /** Whether more entries exist than the list holds (at most 500). */
  truncated: boolean;
}

/** The risk that already names an origin, as the gaps and the refusals carry it. */
export interface RiskLink {
  id: string;
  entry: string;
  title: string;
  address: string;
}

/** One practice of the latest released assessment whose score is below the target of its scope. */
export interface SammGap {
  practice: string;
  /** The id of the business function. */
  function: string;
  score: number;
  target: number;
  gap: number;
  /** The date of the target, or `null`. */
  due: string | null;
  /** `samm/scope/<scope>/assessment/<assessment>/practice/<practice>`: the origin of a risk made from the gap. */
  reference: string;
  /** The risk that names the gap as its origin; `null` for none, or for a person who may not read the register. */
  risk: RiskLink | null;
}

/** `GET /api/v1/samm/{scope}/gaps` (UC-SAMM-6). */
export interface SammGaps {
  scope: string;
  today: string;
  /** The latest released assessment the gaps are those of; `null` for a scope without one. */
  assessment: {
    id: string;
    document: string;
    title: string;
    date: string;
    modelVersion: string;
    release: { tag: string; at: string };
  } | null;
  gaps: SammGap[];
}

/** What a risk is made from: a gap of a scope or a threat of a model. */
export type RiskOriginKind = 'samm-gap' | 'threat';

/** `GET /api/v1/isms/risks/draft?origin=`: the risk the server prepares from an origin; nothing is stored. */
export interface RiskDraft {
  origin: { ref: string; kind: RiskOriginKind; title: string; address: string };
  /** A JSON Pointer into the value of the risk to the prefilled value. */
  fields: Record<string, JsonValue>;
}

/** Who made a version of a category: the pseudonym and the name the directory has. */
export interface DefinitionAuthor {
  pseudonym: string;
  name: string;
}

/** The active version of a custom category: the commit of its files, when and by whom. */
export interface ActiveVersion {
  commit: string;
  at: string;
  by: DefinitionAuthor;
}

/** One document type of a category in the administration. */
export interface DefinitionKind {
  id: string;
  /** The repository alias; the incident reports keep a pattern with `<year>`. */
  repository: string;
  enabled: boolean;
  /** The ids of the document types of the category this one needs. */
  requires: string[];
  /** How many documents of the type the repositories hold. */
  documents: number;
}

/** One row of `GET /api/v1/admin/categories` (PROVISIONAL, rest-api.adoc, The Categories). */
export interface DefinitionRow {
  id: string;
  /** A delivered category ships with the application and is read-only; a custom one is the organisation's. */
  origin: 'delivered' | 'custom';
  enabled: boolean;
  kinds: DefinitionKind[];
  /** The active version of a custom category; `null` for a delivered one and for a draft never activated. */
  active: ActiveVersion | null;
  /** The caller's own draft; `null` for none. */
  draft: { at: string } | null;
}

/** `GET /api/v1/admin/categories`. */
export interface DefinitionList {
  categories: DefinitionRow[];
}

/** The type of a file of a category's layout. */
export type DefinitionFileType =
  'category' | 'kinds' | 'schema' | 'workflow' | 'template' | 'recipe' | 'messages';

/** One file of a category, as text. */
export interface DefinitionFile {
  /** The path below the category's directory, `note/schema.json`. */
  path: string;
  type: DefinitionFileType;
  /** The document type a file below `<kind>/` belongs to. */
  kind?: string;
  /** The language of a `messages` file. */
  language?: string;
  content: string;
}

/** One activation of a category, newest first. */
export interface DefinitionHistoryEntry {
  commit: string;
  at: string;
  by: DefinitionAuthor;
  summary: string;
}

/** `GET /api/v1/admin/categories/{category}`: the row, the history and the files (the caller's draft when it has one). */
export interface Definition extends Omit<DefinitionRow, 'draft'> {
  /** The caller's own draft; `base` is the commit of the active version it started from, `null` for a new category. */
  draft: { at: string; base: string | null } | null;
  history: DefinitionHistoryEntry[];
  files: DefinitionFile[];
}

/** A problem the check of a draft found (rest-api.adoc, The Draft and the Check). */
export interface DefinitionProblem {
  file: string;
  /** Counted from 1; `null` for a problem of a file as a whole or one across files. */
  line: number | null;
  column: number | null;
  severity: 'error' | 'warning';
  /** `SYNTAX`, `META_SCHEMA`, `ID_PATTERN`, …; the text is the catalogue key `category.problem.<code>`. */
  code: string;
  /** The values the text of the code needs. */
  detail?: Record<string, string>;
}

/** `PUT /api/v1/admin/categories/{category}/draft`. */
export interface DefinitionDraftKept {
  outcome: 'DRAFT_SAVED';
  /** The identity of the kept draft; the review and the activation carry it. */
  at: string;
  problems: DefinitionProblem[];
}

/** `POST /api/v1/admin/categories/{category}/preview`: the output of a document type's template, `null` without one. */
export interface DefinitionPreview {
  kind: string;
  html: string | null;
}

/** `POST /api/v1/admin/categories`. */
export interface DefinitionCreated {
  outcome: 'CREATED';
  id: string;
  /** The address of the editor of the new draft. */
  address: string;
  kinds: string[];
}

/** One document the compatibility report lists. */
export interface CompatibilityDocument {
  id: string;
  /** `null` for a document of a repository the caller may not read. */
  title: string | null;
  state?: string;
  version?: number;
  /** `null` for a document of a repository the caller may not read. */
  address: string | null;
  errors: { part: string; pointer: string; code: string }[];
}

/** The report of one changed document type. */
export interface CompatibilityKind {
  id: string;
  repository: string;
  /** How many saved documents were validated. */
  checked: number;
  /** The documents that are not released and fail the new schema, at most 200. */
  failing: CompatibilityDocument[];
  failingTotal: number;
  /** The released documents that would fail it: they are never changed. */
  released: CompatibilityDocument[];
  releasedTotal: number;
}

/** `GET /api/v1/admin/categories/{category}/compatibility`. */
export interface Compatibility {
  category: string;
  draft: { at: string } | null;
  base: string | null;
  kinds: CompatibilityKind[];
}

/** `GET /api/v1/admin/categories/{category}/diff`: the shape of the diff of a document, with the file as the part. */
export interface DefinitionDiff {
  category: string;
  from: string | null;
  to: string;
  sections: { part: string; status: 'added' | 'removed' | 'changed'; changes: DiffChange[] }[];
}

/** `POST /api/v1/admin/categories/{category}/activation`. */
export interface Activated {
  outcome: 'ACTIVATED';
  commit: string;
  at: string;
  /** Whether the category is on after the activation. */
  enabled: boolean;
  /** The document types the draft added to a category that is on: they stay off until they are switched on. */
  excludedKinds: string[];
}

/** The events of the categories on the stream (rest-api.adoc, The Rights and Where the Requests Live). */
export const CATEGORY_EVENTS = ['category-activated', 'configuration-applied'] as const;

/** The commit of `audit-notary.yaml` the configuration read stands on (rest-api.adoc, Reading the Configuration). */
export interface ConfigurationHead {
  commit: string;
  at: string;
  /** The author's pseudonym and name; `null` for a commit that carries none. */
  by: DefinitionAuthor | null;
  /** The version of the application that wrote it. */
  applicationVersion: string;
  /** Whether the head is in force, was rejected, or was skipped as written by a newer version. */
  status: 'APPLIED' | 'REJECTED' | 'SKIPPED';
  /** Why a head is not applied; `null` for an applied one. */
  reason: 'UNSIGNED' | 'SIGNER_NOT_ALLOWED' | 'INVALID' | 'NEWER_VERSION' | null;
  /** The rules a rejected head broke, in the codes of the save. */
  violations: ConfigurationViolation[];
}

/** One rule a configuration breaks: a place in the value, the code of the rule and the values its text needs. */
export interface ConfigurationViolation {
  pointer: string;
  code: string;
  detail?: Record<string, string>;
}

/** The commit in force. */
export interface ConfigurationApplied {
  commit: string;
  at: string;
  by: DefinitionAuthor | null;
  applicationVersion: string;
}

/** What the installation does with the repository an entry of the configuration names. */
export interface ConfigurationRepository {
  alias: string;
  state: 'SERVED' | 'NOT_YET_SERVED' | 'DELETED';
  /** The day an expired repository was deleted; only for `DELETED`. */
  deletedOn?: string;
}

/** `GET /api/v1/admin/configuration` (PROVISIONAL, rest-api.adoc, Reading the Configuration). */
export interface ConfigurationRead {
  state: 'CURRENT' | 'REJECTED_HEAD' | 'NEWER_VERSION_HEAD' | 'EMPTY';
  runningVersion: string;
  /** The commit in force; `null` while nothing is applied. */
  applied: ConfigurationApplied | null;
  /** The head of the repository; `null` for a repository without any commit. */
  head: ConfigurationHead | null;
  /** The configuration the form edits, in the editing shape (the rights as rows). */
  value: JsonObject;
  /** The form's schema, generated with the read. */
  schema: JsonSchema;
  repositories: ConfigurationRepository[];
}

/** One commit of the history of `audit-notary.yaml`. */
export interface ConfigurationCommit {
  commit: string;
  at: string;
  by: DefinitionAuthor | null;
  applicationVersion: string;
  status: 'APPLIED' | 'SUPERSEDED' | 'REJECTED' | 'SKIPPED';
  reason: ConfigurationHead['reason'];
  head: boolean;
  /** How many changes the commit made against its parent. */
  changes: number;
}

/** `GET /api/v1/admin/configuration/history`. */
export interface ConfigurationHistory {
  commits: ConfigurationCommit[];
  truncated: boolean;
}

/** `GET /api/v1/admin/configuration/diff?to=`: the shape of the diff of a document, with one part, `configuration`. */
export interface ConfigurationDiff {
  from: string | null;
  to: string;
  sections: DiffSection[];
}

/** `PUT /api/v1/admin/configuration`. */
export interface ConfigurationSaved {
  outcome: 'SAVED';
  commit: string;
  at: string;
  applicationVersion: string;
}

/*
 * Tags on documents (rest-api.adoc, The Tag Filter; PROVISIONAL).
 *
 * A tag is a catalog reference (`catalogs/topic/retention`, `catalogs/company/gip`) of a catalog whose `tag.appliesTo` names documents. The
 * rows of the document lists, the search, the threat models of a service, the incidents of a year and the risk register
 * carry the tags of their `gdr-tag` fields as `tags`; a row without a tag may leave the member out, which reads as none.
 */

/**
 * The tag filter of a list (rest-api.adoc, The Tag Filter, PROVISIONAL), the one shape for the documents, the search
 * and the persons: the tags a row must all carry (`tagAll`), the tags of which it must carry at least one (`tagAny`)
 * and the tags it must carry none of (`tagNone`), the three combined with "and". An empty list narrows nothing.
 */
export type TagFilterState = Record<TagFilterField, string[]>;

/** The three fields of a tag filter: the field names, as the filter state holds them. */
export const TAG_FILTER_FIELDS = ['all', 'any', 'none'] as const;

/** A field of a tag filter. */
export type TagFilterField = (typeof TAG_FILTER_FIELDS)[number];

/** The query parameter of each field of a tag filter, which is also the first step of the pointer of a refusal. */
export const TAG_FILTER_PARAMETERS: Record<TagFilterField, string> = {
  all: 'tagAll',
  any: 'tagAny',
  none: 'tagNone',
};

/** The tags of a row: the tag references of its `gdr-tag` fields, in the order the document holds them. */
export interface TaggedRow {
  tags?: string[];
}

/* eslint-disable @typescript-eslint/no-empty-object-type -- each declaration merges `tags` into the row it names. */
export interface DocumentSummary extends TaggedRow {}
export interface SearchResult extends TaggedRow {}
export interface ThreatModelSummary extends TaggedRow {}
export interface IncidentRow extends TaggedRow {}
export interface RegisterRisk extends TaggedRow {}
/* eslint-enable @typescript-eslint/no-empty-object-type */

/** `POST /api/v1/repositories/{alias}/deletion` (PROVISIONAL, rest-api.adoc, Expired Repositories). */
export interface RepositoryDeleted {
  outcome: 'DELETED';
  alias: string;
  deletedOn: string;
  record: string;
}
