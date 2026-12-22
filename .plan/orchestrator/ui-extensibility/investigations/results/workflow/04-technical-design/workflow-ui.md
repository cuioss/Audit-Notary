# 04U Technical design: the types of `workflow-ui`

How the specification of 03U becomes a Svelte package: the contract types, the viewer's components, the editor and
the ports a host implements. 02U states what the two parts must do; 04B is the base underneath; 04C §7 is the Java
side of the contract.

**Status: a proposal.** Nothing here is built. §7 lists the decisions still to take. Where this page and 03U
disagree, 03U holds. The donor's interfaces (`FlowRail`, `OutlineTree`, `WorkflowValidationResults`, `WorkflowIcon`
and the wire types of `api/client.ts`) were read at `pm-mcp-clients` `23666a1d`.

## 1. The package

```
 ui/workflow/                       the package workflow-ui
 ├── package.json                   peers: svelte ^5, ui-base
 ├── src/lib/
 │   ├── contract/   types.ts · messages/en.json · messages/de.json · icons/ (the generic kinds)
 │   ├── viewer/     UnitFlow · UnitOutline · UnitView · UnitText · Findings · WorkflowIcon · model.ts
 │   ├── editor/     UnitEditor · BlockPalette · AboutPanel · UnitList · Intake · TextDiff
 │   │               frontmatter.ts · lineDiff.ts · validation.svelte.ts · draft.svelte.ts
 │   └── example/    the neutral dialect: structures, a catalogue, validations (JSON), for tests
 └── src/pages/                     example pages for the gates; not packaged
```

```json
"exports": {
  "./viewer":     { "types": "./dist/viewer/index.d.ts", "svelte": "./dist/viewer/index.js" },
  "./editor":     { "types": "./dist/editor/index.d.ts", "svelte": "./dist/editor/index.js" },
  "./contract":   { "types": "./dist/contract/types.d.ts" },
  "./messages/*": "./dist/contract/messages/*.json"
}
```

A lint rule forbids an import from `viewer/` into `editor/`'s direction: `viewer/**` may import `contract/` and
`ui-base` only.

## 2. The contract types

```ts
// contract/types.ts
export interface UnitRef { id: string; version: number; }

export type StateKind = 'terminal' | 'auto' | 'call' | 'wait' | 'step' | (string & {});   // a dialect may add
export type OutcomeClass = 'success' | 'skip' | 'failure' | 'indeterminate' | 'unsettled';

export interface Structure {
  unit: UnitRef; type: string; scope: string;
  displayName?: string; icon?: string;
  entries: { name: string; state: string; line: number; description?: string }[];
  exits:   { name: string; description?: string }[];
  states:  StructureState[];
}
export interface StructureState {
  id: string; kind: StateKind; line: number; lastLine: number;
  acts:   { id: string; relation: string; action: string; line: number }[];          // a wait state
  action?: string;                                                                   // an auto state
  call?:  { unit: string; entry: string; args: Record<string, string> };             // a call state
  routes: { outcome: string; outcomeClass?: OutcomeClass;
            target: { state: string } | { exit: string }; line: number }[];
}

export interface Finding { stage: string; rule: string; severity: 'error' | 'warning';
                           line: number; column: number; message: string; scope?: string; }
export interface Validation {
  valid: boolean;
  stages: { name: string; status: 'passed' | 'failed' | 'not_run' }[];
  findings: Finding[];
  structure?: Structure;
  digest?: string;                         // of the validated text, so the host can prove what it then uses
}

export interface Catalogue {
  version: string; digest: string;
  groups: { kind: string; blocks: Block[] }[];                // in the order a unit is written
  frontmatter: { key: string; type: 'text' | 'longtext' | 'enum' | 'icon' | 'interface';
                 options?: string[]; required: boolean }[];
}
export interface Block {
  kind: string; id: string;
  parameters: { name: string; type: string; optional: boolean; bounds?: string }[];
  outcomes:   { name: string; outcomeClass: OutcomeClass }[];
  usedIn: string[];                                           // the clauses and unit types that take it
  template: string;                                           // the text Insert puts at the cursor
  variants?: { label: string; template: string }[];           // a callable unit with several entries
  notHere?: string;                                           // a reason key: it cannot be inserted in this unit
}

export interface Instance { unit: UnitRef; state: string;
                            frames: { unit: UnitRef; entry: string; callerState: string }[]; }
```

- **These mirror the records of `workflow-api`** (§6) name by name, in camelCase. The package ships a client for
  the interface (`createHost`, §4), so a host writes no adapter. pm's wire today (`display_name`, `outcomes` as
  display strings) is served by its mock only (07 §2): pm takes this shape when its server is built.
- **A structure carries routes as data.** pm's Java structure has them already (`WorkflowStructure.Transition` with a
  state or an exit as target, beside the display strings); its browser type declares the display strings only
  (`outcomes: string[]`). Routes as data are what makes a target a link (WFU-V3).
- **`lastLine`** lets the text pane show a state's lines and the cursor find its state without a parse (WFU-V8).

## 3. The viewer

```ts
// viewer/model.ts: what a host may add per state (WFU-V6)
export interface Decoration {
  status?: { glyph: string; tone: 'neutral' | 'running' | 'attention' | 'danger' | 'success'; label: string };
  bar?: 'success' | 'running' | 'danger' | 'attention' | 'neutral' | 'not_taken';
  facts?: string[];                       // at most two short texts: a duration, a count
  opens?: boolean;                        // the node opens one step down without being a call
}

// UnitFlow, UnitOutline and UnitView take the same props
interface ViewProps {
  structure: Structure;
  label: string;                                         // the drawing's accessible name
  selected?: string | null;                              // a state id; the host's value
  instance?: Instance | null;                            // marks "here"; its frames are the path
  findings?: Finding[];                                  // marked on the state whose lines hold them
  decorations?: Record<string, Decoration>;
  path?: { label: string; onclick: () => void }[];       // one step down: the way back
  resolveUnit?: (id: string) => { name: string; icon?: string } | undefined;
  onSelect?: (stateId: string) => void;
  onOpenCall?: (unit: string, entry: string) => void;
  onOpenState?: (stateId: string) => void;               // for `opens`
}
// UnitView adds:  view: 'flow' | 'outline';  onView: (view) => void;

// UnitText
interface TextProps {
  text: string;                                          // bindable in the editor; a value here
  readonly?: boolean;                                    // true in the viewer
  findings?: Finding[];                                  // gutter marks
  structure?: Structure;                                 // line ranges of the states
  selected?: string | null; cursorLine?: number;         // bindable
  fixed?: { from: number; to: number; reason: string }[];
  onSelect?: (stateId: string) => void;
}

// Findings
interface FindingsProps {
  validation: Validation | null; outdated?: boolean; scopeLabel?: string;
  onSelectLine?: (line: number) => void; extra?: Snippet;       // the host's own view of a result
}
```

- **`UnitFlow` is pm's `FlowRail` with one change of interface:** it takes a `Structure` and builds its nodes
  itself, where the donor takes ready-made `FlowRailNode`s. The node's fields `status`, `duration` and `tasks` become
  `Decoration`. pm's plan view, which has no `Structure` of a running plan, builds one from its process tree; that
  function stays in pm.
- **`UnitOutline` is pm's `OutlineTree`** in the same way.
- **`WorkflowIcon`** resolves an id through the icon port of the base, then through the package's own icons of the
  generic kinds, then shows none.
- **`Findings` is pm's `WorkflowValidationResults`** without "the composed process": that button becomes the snippet
  `extra`.

## 4. The editor

```ts
// editor: the ports a host implements
export interface EditorHost {
  validate(text: string, signal: AbortSignal): Promise<Validation>;
  catalogue(): Promise<Catalogue>;
  units?(): Promise<UnitGroup[]>;                        // the Units tab; left out: no tab
  open?(entry: UnitEntry): Promise<{ text: string; readonly?: boolean }>;
  template?(): Promise<string>;                          // "start from a template"
  drafts?: DraftStore;                                   // left out: no draft is kept
  onFirstChange?(text: string): string;                  // pm: set modified and release, drop the signature
  maxFileBytes?: number;
}
export interface UnitGroup { id: string; label: string; entries: UnitEntry[]; }
export interface UnitEntry { id: string; label: string; secondary?: string; icon?: string;
                             acts?: { id: string; label: string; danger?: boolean; run: () => void }[]; }
export interface DraftStore { read(): Draft | null; write(draft: Draft): void; clear(): void; }
export interface Draft { text: string; unit?: string; savedAt: string; context?: string; }

interface EditorProps {
  host: EditorHost;
  text: string;                                          // bindable
  readonly?: boolean;
  fixed?: { fields?: Record<string, string>;             // frontmatter key -> the host's reason
            lines?: { from: number; to: number; reason: string }[] };
  view?: 'flow' | 'outline';                             // bindable
  head?: Snippet<[EditorState]>;                         // the host's head line
  act?: Snippet<[EditorState]>;                          // the host's act (WFU-E8)
  findingsExtra?: Snippet<[Validation]>;
  onOpenCall?: (unit: string, entry: string) => void;
  onLeave?: (proceed: () => void) => void;               // a changed draft: ask first
}
export interface EditorState {
  text: string; dirty: boolean;
  validation: Validation | null;                         // the latest explicit one
  usable: boolean;                                       // explicit, current and valid
  validating: boolean;
  validate(): Promise<void>;
}
```

- **`validation.svelte.ts`** holds the request logic of WFU-E2 as one class with runes: the counter, the delay of
  one second, the abort of an older request, the difference between a quiet and an explicit result. It is the part of
  the donor's script that moves with the fewest changes (`scheduleQuietValidation`, `runValidation`).
- **`draft.svelte.ts`** writes through `DraftStore` after each change and restores on mount. A host without a store
  gets no draft and no leave guard.
- **`frontmatter.ts` and `lineDiff.ts`** move as they are. The frontmatter parse gets its field list from
  `catalogue.frontmatter` where the donor has it in code.
- **`AboutPanel`** draws one input per catalogue field by its type; `interface` is the list of entries and exits
  with their descriptions; `icon` shows the resolved icon beside the id.
- **`TextDiff`** is the diff table of pm's placing dialog as a component: `before`, `after`, the two labels.

**What pm's view keeps** (07 §2), now around `UnitEditor`:

```svelte
<UnitEditor {host} bind:text fixed={interfaceKept} onOpenCall={openCalledUnit}>
  {#snippet head(state)}   <!-- the unit, its level, "checked against" and the project select -->   {/snippet}
  {#snippet act(state)}
    <Button disabledReason={state.usable ? null : whyNot} onclick={openPlace}>Place…</Button>
  {/snippet}
  {#snippet findingsExtra(v)}   <!-- "Show the composed process" -->   {/snippet}
</UnitEditor>
<!-- pm's own: the placing dialog with TextDiff, the conflict view, the removal dialog -->
```

## 5. Where the donor's code goes

| Donor (pm-web-app) | Lines | Goes to | Change |
|---|---|---|---|
| `FlowRail.svelte` | 706 | `viewer/UnitFlow` | takes a `Structure`; decoration |
| `OutlineTree.svelte` | 505 | `viewer/UnitOutline` | the same |
| `WorkflowValidationResults.svelte` | 287 | `viewer/Findings` | the composed process becomes a snippet |
| `WorkflowIcon.svelte`, the 5 `flow-*` icons | — | `viewer/WorkflowIcon`, `contract/icons` | the other 37 icons stay pm's |
| the text pane and gutter of `ProcessDesigner.svelte` | about 400 | `viewer/UnitText` | becomes a component |
| `BlockPalette.svelte` | 479 | `editor/BlockPalette` | runes; groups from the catalogue |
| `frontmatter.ts`, `lineDiff.ts` | 612 | `editor/` | fields from the catalogue |
| the rest of the editing in `ProcessDesigner.svelte` (07 §2, rows 1 to 7) | about 1,900 | `editor/UnitEditor` and its parts | cut along the host port |
| projects, levels, placing, removing, author (07 §2, rows 8 to 10) | about 1,700 | stays in pm's view | — |

The split of the 4,017 lines is an estimate from the function ranges of 07 §2, not a measurement.

## 6. The REST API: the module `workflow-api`

The wire is defined once, as Java types (owner, 2026-12-22: a Jakarta REST API, not an OpenAPI document). The module
depends on `workflow-core` and on the Jakarta REST API (`jakarta.ws.rs:jakarta.ws.rs-api`, the annotations only). It
holds the interface, the records it sends and takes, and nothing that runs.

```java
@Path("workflows")
@Produces(MediaType.APPLICATION_JSON)
public interface WorkflowResource {

    @GET @Path("units")                       List<UnitGroup> units(@QueryParam("scope") @Nullable String scope);
    @GET @Path("units/{id}")                  UnitText        unit(@PathParam("id") String id,
                                                                   @QueryParam("scope") @Nullable String scope);
    @GET @Path("units/{id}/structure")        Structure       structure(@PathParam("id") String id,
                                                                        @QueryParam("scope") @Nullable String scope);
    @GET @Path("catalogue")                   Catalogue       catalogue(@QueryParam("scope") @Nullable String scope);
    @POST @Path("validate")
    @Consumes(MediaType.APPLICATION_JSON)     Validation      validate(ValidationRequest request);
}

record ValidationRequest(String text, @Nullable String unit, @Nullable String scope) { }
record UnitText(UnitRef unit, String text, boolean readonly, String digest) { }
record UnitGroup(String id, String label, List<UnitEntry> entries) { }
record UnitEntry(String id, String label, @Nullable String secondary, @Nullable String icon) { }
```

- **`Structure`, `Catalogue`, `Validation`** and their parts are the records of the core's package `describe`
  (04C §7). The module adds only the four above. A record's component names are the JSON names, in camelCase; no
  record carries an annotation of a JSON library.
- **`scope`** is the host's word for where a unit lives and what it is checked against (pm: a level and a project;
  Audit Notary: a repository and a document category). The interface passes it through and gives it no meaning.
- **The prefix is the host's.** Audit Notary serves the interface under `/api/v1`, and each operation is a row of
  its `rest-api.adoc` as its rule asks. A refusal is the host's usual error answer; a text that does not validate
  is a `200` with `valid: false`.
- **Audit Notary implements the interface directly:** its server is Quarkus REST with Jackson, which writes records
  by their component names.
- **pm has no Jakarta REST server today** (07 §2): only its mock serves the designer, and `pm-api` is held to
  `jackson-core`. pm either implements the interface in the server it still has to build, or serves the same paths
  and shapes by its own means; the recorded example (05U §1) is the test of that either way. Which one is pm's
  decision.
- **Not in the interface:** an instance (a document's state comes with the document, a plan's with the plan), the
  offered acts, and every write. The host's act of the editor (WFU-E8) calls the host's own API.

**The browser side** is the package's client for exactly these five operations:

```ts
// editor: a ready-made EditorHost for a server that implements WorkflowResource
export function createHost(options: { base: string; scope?: string; fetch?: typeof fetch;
                                      drafts?: DraftStore; onFirstChange?: (text: string) => string }): EditorHost;
```

A host passes its prefix and its own `fetch` (which carries its session and CSRF handling). The types of §2 are
written by hand beside the records; the recorded JSON of the neutral example is produced by a Java test of
`workflow-api` and read by a test of the package, so the two cannot drift unnoticed.

## 7. Decisions still to take

| # | Question | Proposal |
|---|---|---|
| U1 | One package with two entry points, or two packages (`workflow-viewer`, `workflow-editor`) | one package: one version and one release for two parts that change together; the lint rule keeps the viewer free of the editor |
| U2 | The form of the API | **decided by the owner, 2026-12-22:** a Jakarta REST interface with typed records, the module `workflow-api` (§6). Open beside it: whether pm implements the interface or serves the same shapes by its own means |
| U3 | Routes as data in the structure, which pm's wire does not have | yes; pm's Java structure holds them, and pm's wire exists in its mock only (07 §2), so it is completed and not migrated |
| U4 | Where a block's summary comes from: a text in the catalogue, or a message key | a key (`workflow.block.<kind>.<id>`): the core has no texts, and a host translates |
| U5 | How fixed parts of a text are enforced: refused in the text pane, or reported as a finding | a finding from the host's verifier (pm: `INV-GEN-1` today); the pane only shades the lines. A refusal in the pane needs the browser to understand the text |
| U6 | Whether the generic kind icons are new drawings or pm's `flow-*` set | pm's five, which are original line art (`workflow-visual-language.adoc`, "Licensing and Provenance"); a shape for `terminal`, `wait` and `auto` is drawn in the same grammar |
| U7 | The viewer for a running pm plan: the plan view builds a `Structure` from its process tree, or keeps the donor's `FlowRail` | builds one: two rails in one app is what the move is meant to end |
| U8 | Which host moves first | pm, because it is the measure (WFU-Q1); Audit Notary's first use is the viewer in the category editor |
