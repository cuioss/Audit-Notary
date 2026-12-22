# RESULT INV-01: UI reuse, view contribution, and a shared UI library

Read at Audit-Notary `5d94cb17` (`git rev-parse --short HEAD`, 2026-12-21, clean `main`). Every `file:line` below is
at that commit. INV-00 binds this result.

Question C is decided by the owner (2026-12-22): a shared technical base is extracted, as the module `ui-base` of
the new repository `cuioss/cui-workflow`, and may move to a repository of its own later. §5, §8 and §9 state it;
the evidence of §3.C stands. The modelling is in `workflow/` (07, 02B, 03B, 04B, 05U).

## 1. Question as understood

Three questions, all of them about the web app first and about the server and the mock second:

- **A.** How much of the generic document machinery do the four modules (SAMM, threat models, incident reports, ISMS)
  really use, and where is a module's identity written into the shell? Measured, not estimated.
- **B.** Can a module contribute its UI (view, tabs, panels) through a contract, within ADR-0007 (code by release, no
  runtime plugins, no new dependency, static build) and ADR-0009 (module registry, display descriptor)?
- **C.** What of `web-app` and `/Users/oliver/git/pm-mcp-clients/pm-web-app` could become one shared library, and at
  what cost?

Readings I chose:

- "Reuse" means import edges of non-test `.ts`/`.svelte` files plus line overlap of parallel files. I do not count
  tests, CSS files or the message catalogue as code.
- The server has no document code at this commit (§3.A.4), so for the server I compare the **specification**: which
  requests are generic and which are a module's.
- "Contribute a view" is read inside the release (ADR-0007): a module is code in the same build. Runtime loading of
  foreign code is out of scope and is not discussed further.
- Transition buttons (`TransitionBar`, `StageActBar`, step-up) belong to INV-02 and access to INV-03; I only say who
  shares which component.

## 2. Evidence base

- **Import graph.** A script (in the session scratchpad, not in the repository) parsed every `import … from` and `import()` of
  the 276 non-test `.ts`/`.svelte` files of `web-app/src` (63,975 lines), resolved `$lib/` and relative paths, and
  grouped files into areas (`lib/<dir>`, `views/<dir>`). Counts are of files and physical lines (`\n` + 1).
- **Line overlap.** For parallel files (sheet, release view, list column, lens view) the matching lines of
  `difflib.SequenceMatcher` over the trimmed, non-comment lines, against the generic counterpart in `views/documents`.
  **Baseline:** two unrelated views share 10–14 % (`DocumentSheet` vs `CategoryEditorView` 14 %, vs `PersonsView`
  10 %; `DocumentReleaseView` vs `ConfigurationView` 10 %). Two list columns built on the same column template share
  48 % (`DocumentListColumn` vs `catalogs/EntryListColumn`).
- **Server and mock.** File and line counts of `audit-notary/src/main/java` and `web-mock/src/main/java`; the request
  rows of `doc/specification/rest-api.adoc` (`== Requests`, lines 98–1419) grouped by first path segment; scenario
  data files grouped by file-name prefix.
- **Pages read:** ADR-0007 (sections _The Line Between Code and Structure_, _Structure Is Always in the Configuration_),
  ADR-0009 (whole), `concepts/configurable-content.adoc` (_Three Kinds of Rail Item_, _Module and Document Category_,
  _The Document Category's Entry_, _The Display Descriptor_, _Order and Groups_, _The Module Registry_, _Rail, Phone
  Bar and Search_, _Icons_, _Implementation Order_), `concepts/choices-and-catalogs.adoc` (_The Display Descriptor_),
  `concepts/staged-documents.adoc` (intro, _In the Web App_, _Open Questions_), `concepts/visual-design.adoc` (intro),
  `specification/architecture-and-modules.adoc` (_The Module Registry_), `specification/web-app.adoc` (AUN-WEB-3
  address paragraph), `specification/category-incident-reports.adoc:255-266`, `use-cases/09-categories.adoc` (UC-KND-2);
  the epic's decisions (a), (b), (h), (j), (ah) by grep; the specs of PLAN-06, -07, -08, -21, -22.
- **Part C** evidence: §3.C, gathered by one read-only research agent over both repositories and checked by me where
  it decides a verdict.

## 3. Findings

### A. Reuse inside Audit Notary — BUILT (web app)

**A.1 Size of the areas** (non-test files / lines):

| Area | Files | Lines |
|---|---:|---:|
| `lib/documents` (controller, fields, diff, history, display, saveLabel, leave, categories, LeaveGuard) | 9 | 1,732 |
| `views/documents` (the generic documents view) | 13 | 3,944 |
| `lib/components` (the kit) | 46 | 8,958 |
| `lib/forms` (schema form, pickers) | 28 | 5,078 |
| SAMM: `lib/samm` + `views/samm` | 9 + 16 | 708 + 5,453 = 6,161 |
| Threat models: `lib/threats` + `views/threats` | 3 + 11 | 1,338 + 4,367 = 5,705 |
| Incidents: `lib/incidents` + `views/incidents` | 5 + 11 | 876 + 3,337 = 4,213 |
| ISMS: `lib/isms` + `views/isms` | 5 + 10 | 615 + 2,405 = 3,020 |
| Module reports in the fixed lens: `views/reports` + `lib/reports` | 7 + 2 | 2,245 + 323 |

**A.2 Shared / module-only / duplicated, per module.** "Uses" = distinct files imported from the shared areas.

| | SAMM | Threat models | Incidents | ISMS | Generic view |
|---|---|---|---|---|---|
| Own files / lines | 25 / 6,161 | 14 / 5,705 | 16 / 4,213 | 15 / 3,020 | 22 / 5,676 (incl. `lib/documents`) |
| Uses `lib/documents` | 5 of 9: controller, fields, categories, saveLabel, LeaveGuard | 5: controller, history, categories, saveLabel, LeaveGuard | 5: controller, history, categories, saveLabel, LeaveGuard | 5: diff, fields, history, categories, saveLabel | 8 |
| Uses `views/documents` | 1: `ReleaseFlow` | 5: ConflictPanel, DiffValue, ReleaseFlow, RevisionPicker, TransitionBar | 5: the same five | **6: `DocumentSheet`, `NewDocumentSheet`, `DocumentReleaseView`**, DiffRecord, DiffValue, ReleaseFlow | — |
| Uses kit components | 28 | 21 | 18 | 12 | 18 |
| Own sheet frame | yes, own: `PracticeSheet` has its own conflict UI (`views/samm/PracticeSheet.svelte:117-245,441-475`), `AssessmentSheet` calls `apiClient.transition` itself (`AssessmentSheet.svelte:188`) instead of `TransitionBar` | copied: `ThreatModelSheet` shares 41 % of its lines with `DocumentSheet` | copied: `IncidentSheet` 41 % | none: renders `DocumentSheet` (`views/isms/RisksView.svelte:472`, `IsmsView`) | — |
| Own release view | 334 lines, 25 % overlap | 386 lines, **65 %** overlap | 426 lines, 45 % overlap | 34 + 53 lines: thin adapters over `DocumentReleaseView` through its `DocumentLens` prop (`views/isms/IsmsRiskReleaseView.svelte:36-50`) | — |
| Own list column | `AssessmentListColumn` 49 % | `ServiceColumn` 36 % | `YearColumn` 28 % | `DocumentsColumn` **68 %**, `RiskListColumn` 38 % | `DocumentListColumn` |
| Duplicated helpers | `lib/samm/history.ts` (50 lines) has the structure of `lib/documents/history.ts` (63) with SAMM's practice name and key prefix (37 diff lines); `versionOf` (`views/samm/workflow.ts:43`) = `versionOfTag` (`lib/documents/history.ts:14`) | — | `lib/incidents/history.ts` wraps the generic one (reuse, not a copy) | — | — |

The component sets make the frame visible. `DocumentSheet` imports Sheet, SheetHead, SaveState, TransitionBar,
RevisionPicker, ConflictPanel, HistoryList, StepUpDialog, LeaveGuard, SchemaForm. `IncidentSheet` imports the same
frame plus StageTabs, StagePanel, DeadlineClock, ReportPreview. `ThreatModelSheet` imports the same frame plus
ThreatTable, CountermeasureEditor. `AssessmentSheet` and `PracticeSheet` import neither TransitionBar, ConflictPanel nor
RevisionPicker.

**Overlap above the baseline** (matching lines minus 12 % of the file): `ThreatModelSheet` ~257, `IncidentSheet` ~216,
`ThreatModelReleaseView` ~208, `IncidentReleaseView` ~142: **about 820 lines of parallel frame code** in the threat
and incident sheets and release views. The SAMM files are near the baseline: SAMM is its own, not a copy.

**Misplaced shared code.** `views/samm/workflow.ts` (`stateTone`, `versionOf`) is imported by 7 files outside SAMM,
among them the shell (`shell/CommandPalette.svelte:19`, `views/documents/DocumentSheet.svelte:32`,
`views/incidents/IncidentSheet.svelte:49`). The shell's store reaches into SAMM: `stores/app.ts:9,99,133` calls
`clearModels` of `samm/store` when a configuration is applied.

**A.3 Where a module's identity is hard-coded (BUILT) and what ADR-0009 decides (SPECIFIED).** ADR-0009 is not built:
"Nothing of it is built yet" (ADR-0009, _Status_); "Not built yet: today the web app holds the lenses as constants"
(`architecture-and-modules.adoc`, _The Module Registry_). The rail's only dynamic element is the generic *Documents*
entry (`shell/nav.ts:43-55`, `railGroups(documents)`).

| Place (code) | What is fixed | With a registry + descriptor | ADR-0009 / concept |
|---|---|---|---|
| `routes.ts:11-21` `LENSES` | 4 module ids + `categories`, in rail order | ids from the registry, order from `rail` | **decided** (_The Module Registry_, _Order and Groups_) |
| `shell/nav.ts:21-38` | label `lens.<id>`, icon `lens.<id>`, groups | name/description/icon from the descriptor, groups from `rail` | **decided** (_Rail, Phone Bar and Search_) |
| `views/AppRouter.svelte:1-41,79-159` | 34 static view imports, one `if` per route (12 branches for the module lenses, 4 for module reports) | the registry entry names the module's view and hands it the address below the segment | **decided** that the entry names the view and the grammar (_The Module Registry_; AUN-WEB-3); **open**: how a module's release, compare and report pages are named (one view per module, or several) |
| `shell/CommandPalette.svelte` | nothing per module: it reads `allItems()`; one stray import (`:19`) | — | decided (palette reads the list) |
| `views/DueView.svelte:63-69` `KINDS`, `:192-194` | lens → kind mark; the incident deadline wording | mark from the descriptor's icon; wording stays the module's | **partly**: the icon is decided; the per-module line of Due is **open** |
| `stores/app.ts:9,99,133` | SAMM's model cache cleared on `configuration-applied` | a registry hook "configuration applied" | **open** (not in ADR-0009) |
| `icons/uiIcons.ts:32-35,81-86` | 4 lens icons | stays code: the closed set (ADR-0007, _The Line Between Code and Structure_; decision (ah)); the descriptor names one | decided |
| Catalogue `messages_en.properties` | `lens.*` 11 keys; `category.<id>.*` 480 keys (incident-reports 172, isms 86, threat-models 37) | module name + description move to the descriptor; field, state, transition texts stay | decided (_The Display Descriptor_, "One source of a label") |
| `canonical-addresses.json` | 53 addresses, 28 of them a module's (samm 7, threat-models 5, incidents 5, isms 11) | fixed lenses + generic rule only; module grammar in the registry | decided (AUN-WEB-3); building it is Implementation Order item 2 |
| `views/reports/*`, `lib/reports/reports.ts:19-28` | 4 module reports in the fixed lens *Reports* | a registry field "reports" | **open**: no page says what *Reports* shows when a module is off |
| Mock (`web-mock`) | engine generic; one module handler, `RISK_DRAFT` (`scenario/Handler.java:56`, `runtime/RiskDraft.java`, 326 lines) | none needed | the registry "in the mock" (architecture-and-modules) has nothing to hold but ids today |
| e2e (`web-e2e`) | the sweep table `tests/helpers/sweep-views.js` (31 module rows, 7 `/categories` rows) is checked against `canonical-addresses.json` | unchanged: sweeps stay address-driven | — |

**A.4 Server and mock.** BUILT: `audit-notary/src/main/java` has 48 files, 4,029 lines in `config`, `security`,
`service` (repository lifecycle and health), `web` (auth, session, events, due, messages, status). **No generic document
use case and no module code exist**; `ScoreCalculator` exists only in the specification
(`architecture-and-modules.adoc:144`: "The only extension point is `ScoreCalculator`"). SPECIFIED: the request rows of
`rest-api.adoc` split into generic ones (`documents/{repository}` 12 rows, `drafts` 5, `categories/{category}` 2,
`search`, `references`, `render`, `releases`) used by modules through their repositories (`documents/samm-assessments`,
`threat-models`, `isms-core`, `isms-register`: 8 rows), and module requests (`samm` 10, `threat-models` 5 +
`categories/threat-models` 3, `incidents` 4, `isms` 3 + 1, `incident-reports` 1, `reports` 3). The mock's Java is
generic (runtime 2,598 + scenario 1,652 lines) except `RiskDraft`; module identity sits in scenario data (by file
prefix: isms 116, generic documents 80, incidents 78, threats 56, samm 46 files).

**A.5 Verdict on reuse.** The **machinery** is reused highly: the document controller (`lib/documents/controller.svelte.ts`,
855 lines, "extracted from the SAMM practice sheet so that every lens uses the same behaviour", its header) serves SAMM,
threats, incidents and, through `DocumentSheet`, the ISMS; `ReleaseFlow` (633 lines) serves all four. The **frames**
are reused lowly: two modules copy the sheet and the release view of the generic view (~820 lines over baseline), and
the ISMS document list is a 68 % copy of the generic list. So it is one machinery with two kinds of frame on top, not
two separate ways. ISMS shows the other path already works: a module that renders the generic sheet and release view
with a small adapter (`DocumentLens`, `moreFacts`, `addressFor`, `releaseAddress`, `aside`).

### A.3-bis One realistic case: a copied incident category (UC-KND-2)

The specification itself names the case: "An organisation that needs other deadlines copies the category definition
into a document category, which keeps the deadline rules as data and shows its documents in the generic documents view,
without the stage tabs and the deadline clock of the incident lens" (`category-incident-reports.adoc:259-263`; same in
`configurable-content.adoc:76-80`). And `staged-documents.adoc` (_Why No Process Is Built In_) sends every organisation
that "needs other stages" the same way: copy the module's category definition.

What the user gets, by piece:

| Piece of the incident lens | Copy (generic view) today | Domain or view? |
|---|---|---|
| Stages (`gdr-split` parts) as tabs, status, complete/reopen | **lost**; the generic sheet edits only the first part: `partName = Object.keys(doc.parts)[0]` (`views/documents/DocumentSheet.svelte:108`), likewise the release view (`DocumentReleaseView.svelte:221`). The other stages of the copy have no editor at all | **view**: `staged-documents.adoc` defines the stage as "one generic structure"; its _In the Web App_ section describes tabs, guidance, Complete, Reopen generically |
| Deadline clock | lost | **view over data**: the deadlines are data of `workflow.yaml` (AUN-IR-2) |
| Release diff grouped by stage | kept: `lib/documents/diff.ts` groups by part already | generic |
| Notifications table, protection needs, report preview in the content language | lost | **domain** (AUN-IR-1, the report's language decision (t)) |
| Year columns | lost (generic list) | domain of the address grammar |

So the copy loses exactly what it was copied for (other deadlines, other stages), and part of its document cannot be
edited. The differences that are the module's real domain are the notifications, protection needs and the report; the
stage tabs and the clock are a view that the specification itself calls generic.

### B. View contribution — BUILT and SPECIFIED

- **BUILT:** no registry, no slot vocabulary. But the generic components already take contributions as props:
  `DocumentReleaseView` takes a `DocumentLens` (`views/documents/DocumentReleaseView.svelte:10-31`: category, addresses,
  crumbs, words, `explain`); `DocumentSheet` takes `addressFor`, `releaseAddress`, `moreFacts` (`DocumentSheet.svelte:73-77`);
  `NewDocumentSheet` takes `aside`, `note`, `initial`, `origin` (`views/isms/RisksView.svelte:446-460`). The page
  templates (`TriagePage`, `DashboardPage`, `WizardPage` in `lib/templates`) are a closed set of presentations in code,
  used by every lens.
- **No lazy loading:** every view is a static import of `AppRouter`; the build is one route node (`build/_app/immutable/nodes/2.*.js`,
  739,213 bytes, a local build of 2026-12-19, not necessarily `5d94cb17`).
- **SPECIFIED:** the registry is code and its entry holds the module's view, the address grammar, the settings schema
  with the module parts, and the configuration view (`configurable-content.adoc`, _The Module Registry_;
  `architecture-and-modules.adoc`, same section). "A document category does not choose a view: a view is code, and a
  document category has none" (`configurable-content.adoc`, _The Document Category's Entry_). Decision (h) replaced (b)'s
  "an entry names the view it is shown in" by the registry: "the module registry replaces the free view binding".
- **The display descriptor** is `name` and `description` per language, `icon` (closed set), `color` (closed set), the
  declared order (`choices-and-catalogs.adoc`, _The Display Descriptor_); ADR-0009 reuses it unchanged.

### C. pm-web-app against web-app

Read at pm-mcp-clients `acade92d`. A = `Audit-Notary/web-app`, B = `pm-mcp-clients/pm-web-app`.

- **Lineage, BUILT and SPECIFIED.** A copied B on purpose and diverged: `web-app/src/styles/tokens.css:5-6` pins B's
  token contract at a commit; `lib/templates/columnWindow.ts:2-7` "Copied unchanged from `pm-mcp-clients/pm-web-app/…`
  (doc/concepts/web-app.adoc: parts of pm-web-app are copied until a shared component package exists)";
  `lib/i18n/format.ts:3` "Taken over from pm-web-app". The shared package is an open question in two pages
  (`concepts/web-app.adoc`, _Open Questions_ 1; `concepts/visual-design.adoc`, _Open Questions_ 1).
  `visual-design.adoc:11-14` keeps B's *structure* (shell, page templates, closed vocabulary, tag grammar, column engine)
  and replaces its visual language with "The Register".
- **Owner, organisation, licence.** A: `github.com/cuioss/Audit-Notary`, `LICENSE.md` FSL-1.1-ALv2, `package.json`
  `license` set. B: `github.com/plan-marshall/pm-mcp-clients`, `LICENSE.md` "LicenseRef-Proprietary … All rights
  reserved", no `license` field. Same copyright holder. Neither `package.json` has `exports`/`files`/`publishConfig`; no
  root workspace; neither publishes nor consumes an npm package of the other; both ship as a Maven resource JAR.
- **Stack.** Same majors (Svelte ^5.57, Kit ^3.2, adapter-static ^4, Vite 8, Vitest 5, Testing Library 5.4). B alone has
  `marked`, `qrcode-generator`, `@testing-library/user-event`; stylelint 17 against A's 16.
- **Component syntax gap.** A is runes only (173 of 184 `.svelte` files use `$props()`, none `export let` or `<slot`).
  B is mixed (97 of 229 runes, 72 `export let`, 11 `<slot`); B's Button, Chip, Dialog, EmptyState, IconButton,
  StatusLabel, Toggle, Breadcrumb, Card, ActionBar, ActMenu use legacy syntax (I checked Button, Chip and Dialog).
- **40 component pairs compared** (props interfaces; `diff` share of differing lines):

| Verdict | Count | Members |
|---|---:|---|
| IDENTICAL API | 1 | `Icon` (A `Icon.svelte:10-19` = B `:11-20`; 28 % differing lines: comments, forced colours) |
| SAME ROLE | 14 | SegmentedControl, StatusLabel (A adds `sealed`), CheckboxGroup/CheckGroup, ChoiceGroup/RadioGroup, LiveRegions/FormStatus, OtherErrors/FieldError, Breadcrumb (A: inside `TopBar`), BrandMark, AppShell, NavRail, TopBar, BottomBar, CommandPalette, DashboardPage |
| DIFFERENT API | 22 | Button, Chip, IconButton, Dialog/ConfirmDialog, EmptyState, Notice/Toast, Link, ReasonBadge, RowLink, TextField, TextArea, Toggle (a switch in A, a pressed icon button in B), Select, FieldFrame/Field, Stepper/StepBar, StageTabs/Tabs, DataTable, GapStrip, LeaveGuard/UnsavedChangesGuard, TriagePage, WizardPage |
| DOMAIN-SPECIFIC | 3 | KindMark (each app's `Kind` union), MascotFigure, FilePicker/ConfinedFilePicker |

  Only in A and generic: Tooltip (413 lines), Combobox (681), Disclosure, Sheet, SheetHead, SaveState, HistoryList,
  GridTable. Only in B and generic: ActionBar, ActMenu, Card, Spinner, Skeleton, FilterInput, KeyValueList. The rest of
  each side is domain (A: seals, scores, charts, `forms/`; B: chat, plans, epics, pairing).
- **Tokens.** A has 126 custom properties, B 167, 86 shared; **55 are identical in every theme**: spacing, type scale,
  line heights, weights, radii, durations, easing, focus ring, control height, z-layers, breakpoints, mono font. **Every
  brand and semantic colour differs** (`--color-brand` `#2b3fa0` against `#5b4bdb`). The theme mechanism is the same
  (light `:root`, `prefers-color-scheme`, `[data-theme]`); `layers.ts` differs in one comment line; `InterVariable.woff2`
  is byte-identical; A adds Source Serif 4.
- **Icons.** Same mechanism (one SVG per icon, a `?url` map, a CSS mask in `currentColor`); 46 UI icons each, **18 shared
  names, all byte-identical**; the maps (`uiIcons.ts`) differ in 186 lines.
- **i18n.** The same call `$t(key, params)` over a derived store; different module APIs (`translate(key, …)` against
  `translate(locale, key, …)`; B loads per area), different catalogues and requests. Literal lint: A has one script
  (`scripts/text-literal-lint.mjs`), B a vocabulary lint script plus a Vitest guard.
- **Focus and shortcuts.** A has a central registry (`components/shortcuts.ts`, 803 lines, and `focus.ts`); B handles
  keys per component. Different designs.
- **Tests and a11y.** Both use Vitest + jsdom and Playwright + `@axe-core/playwright`; `src/test/colourMetrics.ts` is
  byte-identical; A has the a11y and theming sweeps as a target of their own, B has none. Each has its own scenario mock
  (A `web-mock` in Java, B `pm-mock-runtime`).
- **The IDENTICAL population** (identical or near-identical, A's lines): `Icon` 69, `uniqueId.ts` 10, `columnWindow.ts`
  385 (51 differing diff lines: A's `objectMin`), `layers.ts` 16, `theme.ts` 155 (storage key, init), `colourMetrics.ts`
  215 (test), 18 SVGs, one font, 55 tokens: **about 650 lines of production code** out of A's 63,975. `i18n/format.ts`
  against B's `formatString` was not diffed (UNVERIFIED).

## 4. Options

### Question B: how a module contributes its UI

1. **Leave as is** (i). Cost: ADR-0009 cannot be built without touching the router, rail and palette anyway
   (Implementation Order item 2); each module change keeps touching 5–7 shell files (table A.3); the ~820 lines of copied
   frame stay, and every cross-cutting change pays per copy — PLAN-08 deliverable 3 already lists five list columns to change
   one by one. A copied incident category stays unusable for its stated purpose. Forecloses nothing.
2. **Registry only** (ii): the typed registry ADR-0009 already specifies, one entry per module id; router, rail, bottom
   bar, palette and go-to keys read it plus the configured `rail`. Changes `routes.ts`, `nav.ts`, `AppRouter.svelte`,
   `canonical-addresses.json`, the mock's address check. Cost: Implementation Order item 2, which is planned anyway.
   Leaves the frame copies and the copy problem as they are.
3. **Registry plus contributions to the generic sheet, and presentation by declaration** ((ii) + a small (iii) + the
   honest part of (iv)): the registry as in 2; the generic sheet and release view take named contributions (the props
   they half-have today); and the generic view draws what a document type **declares** — stages (`gdr-split` parts with a
   stage declaration) as tabs, `deadlines` of `workflow.yaml` as the clock — for every document type, a copy included.
   Nobody chooses a presentation; it follows the schema and the workflow. Cost: two web-app plans (§8) and a changed
   sentence in two pages. Forecloses: a document category that wants a module's *domain* UI (OTM table, SAMM scores) —
   which ADR-0009 forecloses already.

A **chosen presentation in `kinds.yaml`** ((iv) as asked: `presentation: stage-tabs | matrix | sheet`) is not among
the options: it reintroduces the view binding that decision (h) replaced, and the only presentations the code actually
has besides the plain sheet are the stage tabs (declared by the schema already) and the module domain editors (which
no configuration can drive). Option 3 gives the stage tabs without a selector.

### Question C: shared library

Three options: *none*, *align* (keep copying, record each copy) and *extract* (a package). The owner chose
*extract*, in two steps (§9, decision C).

## 5. Recommendation

**Option 3, built in the order: tidy, contributions and stages, registry. For the shared library: extract the
technical base into a module of `cui-workflow`, and move it to its own repository later (decision C).**

The five questions of the brief, answered:

1. **Reuse, in numbers:** high for the machinery (the controller, 855 lines, serves three modules directly and the ISMS
   through `DocumentSheet`; `ReleaseFlow`, 633 lines, serves all four), low for the frames (about 820 lines of copied
   sheet and release frame in threats and incidents; the ISMS document list a 68 % copy). §3.A.2, §3.A.5.
2. **Generic presentations in module clothing:** the ISMS sheets and release pages (already the generic ones); the
   incident stage tabs, stage panel, stage acts and deadline clock (generic by `staged-documents.adoc`); the frame of
   the threat and incident sheets and release views. Not generic: SAMM's practice and assessment views, the threat
   table and countermeasures, the incident notifications, protection needs and report.
3. **Minimal contract:** the registry ADR-0009 already specifies, plus four named contributions to the generic sheet
   and release view, three of which exist as props today; the generic view draws declared stages and deadlines. No
   presentation selector.
4. **Shared library:** a technical base, `ui-base`, as a module of the new repository `cui-workflow`. It holds what
   a control *does* (19 general controls, the overlay, id, portal and icon mechanisms) and a contract of token
   *names*; every colour, the seal, the serif and the sheet stay Audit Notary's, so the Register is untouched. It is
   not cut from the ~650 identical lines: each control is written once, in runes, with both apps' needs in its
   interface, which is also the rewrite pm's 11 legacy controls are due for. First users are the shared workflow
   viewer and editor; each app keeps its own kit and replaces a control by the base's one at a time.
5. **Staged plans whose surface changes:** PLAN-08 (amend spec: one shared tag-chip and filter piece instead of five
   copies); PLAN-22 (a later plan if follow-ups join the epic); PLAN-07: none. §7.

Sketch of the registry entry (web app; Java and mock entries are the server's lists of ids and parts, unchanged from
the concept):

```ts
// lib/modules/registry.ts — code; the id joins it to the descriptor and the module file of the configuration
export interface ModuleEntry {
  id: 'samm' | 'threat-models' | 'incident-reports' | 'isms';
  view: Component<{ address: Address; onnavigate: Navigate }>; // the module's root view, below its segment
  routes: readonly string[];                                  // its address grammar (AUN-WEB-3)
  configurationView?: Component;                              // the settings section (configurable-content)
  reports?: readonly { route: string; view: Component }[];    // only if decision D is "yes"
  onConfigurationApplied?: () => void;                        // SAMM's clearModels (stores/app.ts:99)
}
```

Sketch of the contributions to the generic sheet — the existing props, named and completed; every slot has a current
user:

| Contribution | Current user | Exists today as |
|---|---|---|
| `facts` (lines under the title) | ISMS review date, incident deadline clock | `moreFacts` (`DocumentSheet.svelte:76-77`) |
| `aside` (the margin) | ISMS risk origin, incident report preview | `aside` on `NewDocumentSheet` only |
| `partEditor(part)` (a module's editor for one part) | threat model part `model` (ThreatTable, CountermeasureEditor) | — (the reason `ThreatModelSheet` is a copy) |
| release `DocumentLens` (+ `diffValue`) | ISMS documents and risks; threats (`ThreatDiffValue`) | `DocumentLens` (`DocumentReleaseView.svelte:10-31`) |

Stages: `StageTabs` (kit), `StagePanel` and `StageActBar` move from `views/incidents` to `views/documents`; the generic
sheet draws them whenever the document type declares stages. The incident sheet becomes the generic sheet plus
`facts` (clock), `aside` (report preview) and its notifications and protection-needs sections as a part editor.

What stays where:

- **Display descriptor (structure, YAML):** name, description, icon, colour, order. Nothing about views.
- **Registry (code, TypeScript):** view, grammar, configuration view, reports, hooks, part editors.
- **The access declaration (INV-03)** belongs beside the descriptor in the definition files, not in the registry: it is
  structure an administrator sets. The two share the **key** (the content element id, the document type id), not one
  record; so no second configuration language appears, and the registry never carries a right.

SAMM keeps its own sheets: its practice view (answer scale, scores, maturity, targets, gaps) is domain and is near the
baseline overlap, so moving it onto the generic sheet buys nothing.

## 6. Deliberately not doing

- **A presentation selector in `kinds.yaml`** (matrix, list-with-detail, sheet). Trigger: a document category that needs
  a presentation that is neither the plain sheet nor declared stages, with a named organisation case.
- **Lazy loading of module views** (`() => import(...)`). Trigger: a size budget for the route node that the 739 KB node
  breaks, measured on a minified production build.
- **Slots for list columns, header actions, detail sections.** Trigger: a second module that needs the same slot. Today
  every list column has its own domain columns (risk rating, year, service), and the one cross-cutting need (PLAN-08's tag
  chips) is served by one shared chip piece (§7), not by a slot.
- **Moving SAMM onto the generic sheet.** Trigger: SAMM's practice becomes a schema-driven form (no such specification).
- **Icons of the installation's own.** Deferred by decision (ah).
- **Module registry in the mock beyond ids.** Trigger: a second module-specific handler besides `RISK_DRAFT`.

## 7. Impact on the plans

| Plan or area | Effect | What changes |
|---|---|---|
| PLAN-06 (running) | none | It edits `DocumentListColumn`, `RiskListColumn`, threat views; the follow-ups (§8) start after it lands and take its state |
| PLAN-07 (staged) | none | Directory views, `PersonPicker`, `Chip`; nothing of §5 touches them. `Chip` and `Combobox` are not among the base's 19 controls (02B §1), so they stay this app's own |
| PLAN-08 (staged) | amend spec | Deliverable 3 adds tag chips and the tag filter to five list columns separately (`DocumentListColumn`, `views/isms/DocumentsColumn`, `RiskListColumn`, `ServiceColumn`, `YearColumn`). Amend: the chips and the filter are one shared piece in `lib/documents` (or `views/documents`) that each list renders, so the five lists do not get five copies |
| PLAN-21 (running) | none | Documents only, configuration contracts; §5 adds no configuration file and no key |
| PLAN-22 (staged) | later plan | If the follow-ups join this epic, PLAN-22 (the final sweep) waits for them as for every plan of the epic |
| `configurable-content.adoc`, `category-incident-reports.adoc:259-263` | later plan | "without the stage tabs and the deadline clock" becomes "with the stages and the deadlines the copy declares" if decision A is yes |
| Implementation Order item 2 of `configurable-content.adoc` (not staged) | amend before it is cut | Gains the registry entry shape of §5 and decision D |
| `views/samm/workflow.ts`, `lib/samm/history.ts` | later plan | Move to `lib/documents` (F1) |

## 8. Proposed follow-up plans

**F1. Shared document helpers in their place** (no change of look; ~12 files). 1. `stateTone`, `versionOf` move from
`views/samm/workflow.ts` to `lib/documents` (7 importers). 2. `lib/samm/history.ts` folds into
`lib/documents/history.ts` with a part-name function. 3. Tests moved with them. Depends on PLAN-06 landed.

**F2. Staged documents in the generic view** (~25 files; `/audit-notary-design` applies). 1. `StagePanel`,
`StageActBar` move to `views/documents`; `DocumentSheet` draws stages for a type that declares them. 2. The generic
release view groups by stage (the diff does already). 3. The deadline clock under the title for a type whose workflow
declares `deadlines`. 4. `IncidentSheet` becomes `DocumentSheet` plus its contributions; test ids kept so `incidents.spec.js`
and the sweeps stay green. 5. A mock scenario with a copied incident category and its e2e rows. 6. The two page
sentences (§7). Depends on F1 and decision A.

**F3. Contributions for the threat model** (~15 files). 1. `partEditor` contribution; `ThreatModelSheet` becomes the
generic sheet plus ThreatTable and CountermeasureEditor for part `model`. 2. `ThreatModelReleaseView` onto
`DocumentReleaseView` with `DocumentLens` + `diffValue`. 3. Tests. Depends on F2 (same sheet).

**F4. The registry** is Implementation Order item 2 of `configurable-content.adoc`, cut by the orchestrator after the
owner's review of that concept; it takes the entry shape of §5. Independent of F1–F3, but cheaper after them (fewer
module views to register).

**The shared base is not a follow-up plan of this epic.** It is built in `cui-workflow`, in the order of
`workflow/05-rollout/ui.md` §2: the contract and the mechanisms, the controls the workflow viewer needs, the viewer,
then the remaining controls and the editor. What it leaves for Audit Notary's own plans:

- a token test against the base's contract (Audit Notary defines all 64 names the donor's controls read today);
- the viewer in the category editor and on the document sheet, then the editor (U8, U9 there);
- the answer to _Open Questions_ 1 of `concepts/web-app.adoc` and of `visual-design.adoc`: the shared package is
  `ui-base`, as far as its 19 controls go; the files copied from pm-web-app that are outside it (`columnWindow.ts`,
  `theme.ts`, `i18n/format.ts`) stay recorded copies with their source and commit, and join the base only when a
  second user needs them there.

## 9. Owner decisions needed

**A. Stages and deadlines in the generic view?** Should a document type that declares stages (and `deadlines`) get the
stage tabs (and the clock) in the generic documents view, so that a copied incident category keeps what it was copied
for? Options: *yes* / *no* (the copy keeps the first part only). **Default: yes.** It reverses no lettered decision; it
changes a stated consequence in `configurable-content.adoc:76-80` and `category-incident-reports.adoc:259-263`.

**B. A presentation selector in `kinds.yaml`?** Options: *no* (presentation follows the declaration) / *yes* (closed
vocabulary). **Default: no.** "Yes" reverses decision (h)'s "the module registry replaces the free view binding".

**C. Shared UI library with pm-web-app?** Options: *none* (each app keeps its copies) / *align* (keep copying, and
record for each copied file its source and commit) / *extract* (a package). **Decided by the owner, 2026-12-22:
extract, in two steps.** First the technical base is a module, `ui-base`, of the new repository `cui-workflow`,
beside the workflow engine and the shared workflow viewer and editor that are its first users. Later, when an app
adopts controls for their own sake, the module moves to a repository of its own; it is built so that this needs no
change to its code (it imports nothing of the repository and names no workflow).

What stood against *extract* when this result was written, and what became of it:

| Objection | Now |
|---|---|
| the identical population is about 650 lines | true, and not the measure: the base is not the intersection of the two kits. Each control is written once with both apps' needs in its interface (the 22 DIFFERENT API pairs are decided there, one at a time) |
| B's controls need a migration to runes | an improvement pm owes itself anyway, done once in the base instead of in two places (owner) |
| two organisations, two licences; a package needs an owner, a registry and a release | no obstacle: both repositories are the owner's own, so the owner may license the donor code as needed (owner, 2026-12-22). The owner is `cuioss`, the home `cui-workflow`. How the packages are published is still open (`workflow/05-rollout/ui.md` §4) |
| a new dependency of both apps | approved by this decision, for the base and for the workflow UI on it |
| sharing more than the neutral tokens costs the Register | the base ships no colour, no font and no brand: it reads token names, and each app sets the values. The 55 values that are identical today are an optional file |

What the decision does not change: each app keeps its shell, its page templates, its column engine, its shortcut
registry and its own controls (two kits side by side for a time is accepted); the sweeps and the mock stay each
app's own, and the base's gates run in both apps' token sets before an app sees a control.

**D. Module reports when a module is off.** Should the registry entry carry a module's reports, so that *Reports* shows
only the reports of switched-on modules? Options: *yes* / *no* (Reports stays fixed). **Default: yes.** No page states
the case today.

**E. If C is *extract*: who owns the package?** **Decided with C: `cuioss`**, in the repository `cui-workflow`. The
donor code is the owner's own in both repositories, so no licence stands in the way; which licence the two UI
packages carry is the owner's to state when they are first published.

## 10. Notes for the other two investigations

Assumed: neither INV-02 nor INV-03 is available; both may propose changes to `workflow.yaml` and the rights model.

- **For INV-02 (workflow):** the transition buttons are shared by threats and incidents (`TransitionBar`), and by the
  generic view; SAMM does its own (`AssessmentSheet.svelte:188`), incidents add `StageActBar` for complete/reopen. F2
  moves `StageActBar` to the generic view; any change of the stage or transition model lands in one place after F2.
  Deadlines read from `workflow.yaml` feed the clock in the generic view (decision A).
- **For INV-03 (permissions):** the access declaration fits beside the display descriptor in `category.yaml` /
  `kinds.yaml` / the module file, joined to the registry by id only; the registry should carry no right. Today the
  lenses read rights through `documents/categories.ts` (`actionsOn`) and `samm/rights.ts` (20 lines); the rail must
  filter entries by "may read" (_Rail, Phone Bar and Search_).
- **For both:** the server has no document code at `5d94cb17`; any "server change" is a specification change.
