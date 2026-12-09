# PLAN-03: Configurable content — modules (complete: code, switched on and set through module settings) and document categories (simple: structure only); every switch, setting and display in the configuration repository; the shell keeps its fixed parts — concept, ADR, requirements

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-03-content-structure-concept.md` and is queued as one row file, `queue/PLAN-03.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "The general design should be highly extensible. So we need to find a way, that all content
related elements must be configured in a uniform way including icon, label, mouseover. So aspects of the body like
'Fällig', 'Kataloge', 'Berichte' and config are fixed, but the content elements are completely configurable using
config files, that eventually sit / live in the repo as well: Analyze this thoroughly and come up with a design."

The owner (2026-12-09), refining it: "One aspect regarding modularity with components, e.g. SAMM, ISMS and custom
ones. What I said regarding configurability. I think we need to separate simple (customized) from complex / complete
module like incident reporting. [...] Complex / complete modules are usually more enabled and configured in some
aspects."

So there are two kinds of content element, and the design treats them differently:

- A **module** is complete: SAMM, threat models, incident reporting, ISMS. It ships with the application and carries
  code: its own view, its evaluations and reports, its extension points (`ScoreCalculator`), its requests. An
  installation does not define a module. It **switches the module and its module parts on or off** and **sets the
  module settings the module declares**.
- A **document category** is simple and customised: declared entirely in the configuration repository (schema,
  workflow, template, texts, display descriptor), shown in the generic documents view with the generic document use
  cases. It has no code.

The owner (2026-12-09) also drew the line both kinds stand on: "we need to distinguish between code and data-driven
structure. The latter must always be managed in the repository". PLAN-15 writes that line and the names used here
(*module*, *module part*, *module setting*, *document category*, *structure*, ...) as an ADR and a terms page; this plan
applies both and defines neither. Every switch, module setting, selection of what is used or shown, display descriptor,
group and order in this design is **structure**: it lives in the `configuration` repository with no hidden default.

Today (`9a4ceb5`) the rail is code: `web-app/src/lib/routes.ts` `LENSES` (due, samm, threat-models, incidents, isms,
categories, catalogs, reports, settings), `web-app/src/lib/shell/nav.ts` derives every item's label key, icon and test id
from the lens id, `web-app/src/lib/views/AppRouter.svelte` is one `if` chain over route ids, and the addresses are data
in `web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json`, shared with the server's check of a
login's `return`. A category carries no label, icon or tooltip of its own (its texts are catalogue keys
`category.<c>.name`); the four delivered categories have bespoke lenses, every other category goes to the generic
*Documents* lens. AUN-WEB-3 fixes the lens list. The tooltip of a rail item is a native `title`, and only when the rail
is collapsed (`shell/NavRail.svelte:33`).

The documentation already separates the two kinds, but by how they are delivered, not by what they can do. UC-KND
(`doc/use-cases/09-categories.adoc:39-53`) splits delivered categories (shipped in the `categories` module, read-only,
changed only by a release) from custom categories ("Configuration, never code"). AUN-GEN-1
(`doc/specification/architecture-and-modules.adoc:99-106`), however, states that every category, the four delivered
ones included, is configuration whose "only code [...] is a named extension point", while their bespoke lenses,
evaluations and reports are code in fact. The owner's split makes that code official for modules and keeps the
no-code rule for document categories.

This plan writes the design, DOCUMENTS ONLY, on the owner's decisions (`epic.md` § Decisions): (a) of 2026-12-08 (a
document category's display attributes live in its own definition files; `audit-notary.yaml` lists only the order and
the groups of the rail), (h) of 2026-12-09 (modules and document categories are separate kinds; (h) replaces (b), under
which all four delivered categories were configured entries like any other, distinguished only by their view), (i) of
2026-12-09 (code and structure; structure always in the repository) and the names of (j) as PLAN-15 merged them. The
implementation plans are cut from the concept and staged by the orchestrator after this pull request is merged.

## Deliverables

1. **The concept** (a section "Configurable Content" in `doc/concepts/web-app.adoc`, replacing the fixed lens table of
   _Structure of the App_, or a concept page of its own linked from it; the plan decides), covering:
   - **Three kinds of rail item.**
     - *Fixed*, in code: Due, Catalogs (with the directory pages), Reports, Settings, and the pages outside the shell.
     - *Modules*: SAMM, threat models, incident reporting, ISMS. Each owns its lens and appears only while it is
       switched on.
     - *Document categories*: they appear through the generic documents view in the groups of the order file.
   - **Module and document category, defined.** What makes a module: code in the server, the mock and the web app (its view,
     its evaluations and reports, its extension points, its requests), its document types, schemas and workflows fixed
     by the release, its data model. What makes a document category: files only, the generic view, the generic use cases.
     - **The words** are PLAN-15's terms page, as merged; this concept uses them and adds none. A word the design
       needs and the page lacks goes back to the page in this plan's pull request, with the owner's confirmation.
     - **What a module is not.** An installation cannot add a module through configuration; a new module is a release.
     - **Copying a module.** UC-KND-2 copies a delivered category: the concept states that the copy is a document category,
       what it keeps (schemas, workflow, template, texts) and what it loses (the module's view, evaluations and reports).
   - **What a module lets an installation set**: a closed set of module settings and module parts the module declares,
     all of them structure in the `configuration` repository (PLAN-15), checked by the configuration's validation
     (AUN-CONF-1, _Validation_) and edited in the module's own configuration view (deliverable 4) or in its file.
     - **Common to every module:**
       - on or off;
       - its module parts: each document type and each function the module declares as a part (for example SAMM's
         targets, the comparison, the bridge to the ISMS risk register), each *used*, *shown* or *off*, with what each
         state means for the module's other parts (a part another part relies on cannot be off alone);
         `exclude-kinds` becomes the document-type case of this;
       - its rail entry's display: a label per language over the module's own, an icon from the closed set, its place
         in the order and the groups;
       - the catalogs the module offers for tailoring (PLAN-02).
     - **Per module:** the concept builds the inventory from the module's specification (`category-*.adoc`) and the
       mock at its base, and states each module setting with its default.
       - **Given by the owner (2026-12-09):** SAMM's tailoring, the business functions (e.g. Operations) and security practices (e.g. Threat Assessment) an
         installation leaves out (decision (k)). The concept places it among SAMM's module settings and its files; its
         rules (scores, targets, the assessment's record of it, comparison) are PLAN-16's, which runs after this plan.
       - **Not a module setting:** the content language (decision (l)) is one setting of the installation, which
         PLAN-14 adds; the concept shows where it sits beside the module settings and does not repeat it per module.
       - Known candidates: SAMM's pinned model versions (`samm.yaml` `models`, `category-samm.adoc:27`) and their
         language variants (PLAN-14); the deadlines and channels of incident notification; the risk scale and
         treatments of ISMS.
       - These candidates are leads. The concept reads each one before naming it, and a candidate no specification
         states goes to the owner as a question.
     - **What a module does not let an installation set**, and why: the ids of the values its logic turns on (PLAN-02:
       the ids are code, their labels are structure), its document types' schemas and workflows (a change is a
       release).
     - **Hidden is not computed; left out is declared** (PLAN-15): hiding a part changes what is displayed, not what
       the module computes. A part left out of use changes what is asked, and the module states how its computation
       treats it; for SAMM that is PLAN-16's (decision (k)).
     - **The complete module configuration** (PLAN-15; decision (m)): switching a module on writes its complete
       configuration into the repository — every setting with its value, every part, every list entry with its
       readable name — by the mechanism PLAN-15's ADR decides. The concept shows, for each of the four modules, the
       layout (one file or folder per module; the names are the concept's) and a complete example file, so that an
       administrator reading the repository sees everything that can be changed; and it shows what removing an entry
       and what a release's migration do to that file.
   - **The document category's entry.** One per document category (and, where the concept finds it needed, per document type):
     - `id`: the first path segment of its addresses, fixed once chosen, because a rename breaks bookmarks. Reserved:
       every fixed lens's segment, every module's segment, `categories`, `directory`, `login`, `signed-out`,
       `login-problem`, `welcome`, `api`.
     - The category it shows, and its display descriptor.
     - Its view is always the generic documents view: a document category does not choose a view.
   - **The display descriptor**: the one PLAN-02 defines for catalog entries, reused. Label and description per
     language (en, de; the description is the tooltip), icon (a name from the app's closed icon set), colour.
     - A document category declares it in `category.yaml` and on the document type in `kinds.yaml` (owner decision (a)).
     - A module's descriptor is structure as well: its default comes with the release and is written into the
       repository when the module is switched on (no hidden default); the installation changes it there.
     - How it relates to the catalogue keys `category.<c>.name` / `category.<c>.<kind>.name` and the category's
       `messages_*.properties` today: the concept picks ONE source of a label and states how the other migrates.
   - **The order file.** `audit-notary.yaml` lists the groups of the rail (each with its own label per language) and the
     entries in each, modules and document categories, in order (owner decision (a)). A document category that is switched on but
     not listed appears in a default group (the recommendation keeps today's *Documents* as that group). The concept
     decides and says why, and says where a switched-on module that is not listed appears.
   - **The module registry** (replaces the free view registry of the former decision (b)). The web app and the server
     register each module by id (`samm`, `threat-models`, `incidents`, `isms`; the concept confirms the ids against
     `canonical-addresses.json`) with:
     - its view;
     - the address grammar below its segment;
     - the schema of its module settings and its list of module parts;
     - its section on the settings page.
     A configuration that names an unknown module, or sets a module setting or part the module does not declare, is refused by the
     validation, never at run time.
   - **Addresses.** How `canonical-addresses.json` (shared with the server) follows the configuration: the module
     segments are fixed; the document categories' first segments vary. Either the server generates the file from the active
     configuration, or a static grammar has a variable first segment: the concept decides, with the login-return check
     (`checkReturn`) in view. One canonical address per object stays (AUN-WEB-3). The concept also says what happens to
     a bookmark when a module is switched off or a document category is removed.
   - **The rail, the phone bar and the search.** `NavRail`, `BottomBar` (first four, the rest behind *More*) and the
     command palette (it lists every rail item) read the fixed lenses, the switched-on modules and the document categories.
     The rail's tooltip becomes the descriptor's description through the kit's tooltip: PLAN-11 builds it, and this
     concept uses it and defines no second one.
   - **Rights.** An entry, module or document category, is shown only to a user who may read its category's repository (the
     rule today's lenses follow; the concept cites where it is stated). The administration views of deliverable 4 are shown only
     to those who may change what they show (the concept states the rights per view).
   - **Icons.** The closed icon set of `web-app/src/lib/icons/uiIcons.ts`; an unknown name is a validation error;
     adding an icon is a code change. Whether a configuration repository may ship its own SVG icons is an open question
     of the concept (CSP `img-src`, AUN-WEB-8).
   - **Implementation order**: a closing section listing the implementation plans the orchestrator will stage, each
     under 100 files and split by layer (mock and REST first, then UI, documentation and skill separate: the owner's
     rule of 2026-11-25). The plan proposes; the orchestrator stages. For example:
     1. the configuration format (order file, module switch, module parts and settings, document-category descriptor),
        its validation, the defaults written on switching on, and the mock serving all of it as configuration data;
     2. the shell and the routing from fixed lenses, modules and document categories;
     3. the overview of content elements (deliverable 4): the switches, the order and the groups;
     4. the frame of the configuration view and one configuration view per module (SAMM with PLAN-16's tailoring,
        threat models, incident reports, ISMS), one plan per module or grouped by size;
     5. the document category's configuration view.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-narrative-styles, pm-documents:ref-asciidoc, pm-documents:ref-svg-diagrams
   - Persona: documenter
2. **An ADR** (`doc/adr/`, the next free number after PLAN-15's): content elements are modules or document categories.
   - **The decision:**
     - A module is code, delivered by a release; its switch, its parts and its settings are structure.
     - A document category is configuration only.
     - The shell keeps its fixed lenses.
     - A document category's display attributes live on its definition; the order lives in `audit-notary.yaml`.
   - **Alternatives considered, and why each was rejected:**
     - every content element configured the same way, with the four delivered ones distinguished only by the view they
       bind (decision (b) of 2026-12-08, replaced by the owner on 2026-12-09: complete modules are switched on and
       configured, not defined);
     - one navigation file with every attribute (owner, 2026-12-08);
     - the four delivered lenses kept fixed in code without configuration (owner, 2026-12-08).
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **Requirements and REST rows.**
   - **AUN-WEB** for the administration views of deliverable 4 (their addresses in AUN-WEB-3's list, their rights),
     and **UC-OPS-6** (`doc/use-cases/10-operations.adoc`) and **UC-KND** for what moves from the configuration page to
     the new views.
   - **AUN-GEN-1** is PLAN-15's (rewritten there for the two kinds); this plan cites it.
   - **AUN-WEB-3**: rewritten for fixed lenses, modules and document categories, and their addresses.
   - **AUN-CONF-1** (`doc/specification/configuration.adoc`): the switch of a module, its parts and its settings; the groups and
     the order; _Validation_ holds the refusals of deliverable 1.
   - **The category definition files**: the display block of `category.yaml` and `kinds.yaml`, where the category
     format is specified (the plan finds the page).
   - **The module specifications** (`category-samm.adoc`, `category-threat-models.adoc`,
     `category-incident-reports.adoc`, `category-isms.adoc`): each gains a section *Configuration* that lists the
     module's parts and settings with their defaults.
   - **REST rows**, each `PROVISIONAL` in `doc/specification/rest-api.adoc`:
     - the request that serves the rail's entries to the web app: a shell request of AUN-WEB-9, or a field of an
       existing one;
     - the read and the write of the overview and of each content element's configuration view (deliverable 4): a
       field of the configuration requests, or requests of their own.
   - **The use cases**: `doc/use-cases/09-categories.adoc` uses the words of the concept. Its open point "the lens of a
     custom category" (`doc/UseCases.adoc` lines 281 to 283) is answered.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **The administration views** (owner, 2026-12-09, decision (n): "Plan the admin views as well. There should be one
   view for enabling components and one view for each component to configure"; the owner's "components" are this
   concept's content elements, modules and document categories). A section of the concept in
   `doc/concepts/web-app.adoc`, with a wireframe per view and the requirements of deliverable 3:
   - **The overview of content elements**, a page of the lens *Settings* (address and title the concept's):
     - one row per module the release offers and per document category, with its display (icon, label, description),
       its kind (module or document category), its state and its switch, and a link to its configuration view;
     - switching a module on writes its complete configuration (decision (m)); the concept says what switching off
       does to its file (proposed: the file stays, marked off, so switching on again restores it) and what the users
       of a switched-off module see of its documents (they stay in Git);
     - the order and the groups of the rail are edited here, unless the concept finds a reason to place them
       elsewhere;
     - the category switches leave today's configuration page for this view (`CategoryOverview` at
       `/settings/configuration`, UC-KND).
   - **One configuration view per content element** (address per element, from the overview):
     - a module's view holds its module parts (used, shown, off), its module settings, its display descriptor and the
       catalogs it offers for tailoring, from the module's declaration in the registry. The concept decides how far
       the form is generated from the declared settings and where a module adds a section of its own in code; SAMM's
       view holds the pinned model versions and the tailoring (the business functions and security practices; PLAN-16
       states its content);
     - a document category's view holds its display descriptor and the switch of each document type; its definition
       files stay in the category editor (`/categories/<category>`), which the view links;
     - every view names its file in the `configuration` repository (administrators may also edit it in Git, decision
       (m)) and shows that file's history and differences, reusing the configuration page's history.
   - **The same save for every view** (AUN-CONF-5): the whole resulting configuration validated, a signed commit with
     the administrator in its trailers, step-up when it is on, an overtaken save refused and offered again on the new
     state.
   - **The configuration page** `/settings/configuration` keeps the installation's own settings (repositories,
     rights, step-up, the content language of PLAN-14 and the rest of `audit-notary.yaml`) and the history of the
     whole repository; the concept states the boundary between it and the new views.
   - **Rights:** the switches and the modules' views need `administer-configuration`; whether `administer-categories`
     opens a document category's view (it permits changes under `categories/` only, AUN-CONF-5) is the concept's to
     state.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc, pm-documents:ref-svg-diagrams
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`), and read the project skill
  `/audit-notary-design` and `doc/concepts/visual-design.adoc` before writing about the rail, the tooltip, icons or the
  administration views.
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (a) of 2026-12-08, (h), (i), (k), (l), (m) and (n) of 2026-12-09; (b) is
  replaced by (h); the names are PLAN-15's as merged). A question no decision settles goes to the owner through the question tool, and the concept
  records the answer.
- **No invented module setting or part.** Every setting and part a module declares is read from its specification or
  the mock at the plan's base, is given by the owner (SAMM's tailoring, decision (k)), or is put to the owner; the
  concept names the source of each.
- **No structure in code.** The design leaves no switch, setting, selection, label, icon, group or order in code or in
  a text file of the release beyond the default a module writes on switching on (PLAN-15).
- **The display descriptor is PLAN-02's.** This plan cites it and does not define a second one.
- Every statement about an external product cites the page it was read at; the libraries are linked by absolute
  address into `cuioss/git-document-repository`'s concepts and specifications (`AGENTS.md`).
- Every `/api/v1` request is a row of `rest-api.adoc` marked `SPECIFIED` or `PROVISIONAL`.
- At most 100 files in the pull request (the plan changes about 15). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The concept answers each bullet of deliverable 1: the two kinds, each module's parts and settings with their
  sources and defaults, the files a switched-on module leaves in the repository, the document category's entry, and an
  _Implementation order_ that names the plans to stage.
- The ADR records the decision with the three rejected alternatives and the owner's reasons.
- The administration views of deliverable 4 are described with a wireframe each: the overview, a module's
  configuration view (SAMM as the example), a document category's view, and the boundary to the configuration page.
- AUN-WEB-3, AUN-CONF-1, the category format and the four module specifications state the configurable
  structure; the serving requests are `PROVISIONAL` rows; UC-KND's open point is answered.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: `routes.ts` holds `LENSES` as a constant; `shell/nav.ts` derives `href`, `labelKey` (`lens.<id>`),
  `icon` (`lens.<id>`) and `testId` from the lens id and appends the generic `categories` lens to the work group only
  while `hasDocumentsLens` is true — read at `9a4ceb5` by the decompose leaf.
- OBSERVED: AUN-WEB-3 requires the lenses Due, SAMM, Threat models, Incidents, ISMS, Catalogs, Reports and Settings and
  one canonical address per object kind (`doc/specification/web-app.adoc:70-130` at `9a4ceb5`).
- OBSERVED: AUN-GEN-1 "Categories as Configuration": "the only code of a category is a named extension point for
  behaviour a schema cannot express"; "Adding a category must require no Java source change"
  (`doc/specification/architecture-and-modules.adoc:99-106`, read at `790da05`).
- OBSERVED: UC-KND separates delivered categories ("ship in the `categories` module and are read-only in the
  application") from custom ones ("Configuration, never code"), and a copy of a delivered category is a valid custom
  category (`doc/use-cases/09-categories.adoc:39-53`, read at `790da05`).
- OBSERVED: SAMM's repository configuration `samm.yaml` lists the pinned model versions
  (`doc/specification/category-samm.adoc:27`), and SAMM is "configuration [...] plus the `ScoreCalculator` extension
  point" (`:9`), read at `790da05`.
- OBSERVED: the German labels of the fixed lenses are `lens.due=Fällig`, `lens.catalogs=Kataloge`,
  `lens.reports=Berichte`, `lens.settings=Einstellungen` (`messages_de.properties:38-46`).
- OBSERVED: `audit-notary.yaml` lists `categories: [{id, exclude-kinds}]` (`doc/use-cases/09-categories.adoc:95-104`;
  `doc/specification/configuration.adoc` § _audit-notary.yaml_ from line 67) and is edited at `/settings/configuration`.
- OBSERVED: `NavRail.svelte:33` sets `title` only when the rail is collapsed; no tooltip component is in
  `web-app/src/lib/components/` (read by the decompose leaf).
- HYPOTHESIS: the incident-reporting and ISMS specifications state tailorable settings (notification deadlines and
  channels; a risk scale and treatments). Confirm at outline (verify-at-outline); a candidate not found there is a
  question for the owner, not a module setting.
- HYPOTHESIS: the category file format (`category.yaml`, `kinds.yaml`) is specified in
  `doc/specification/configuration.adoc` or `doc/use-cases/09-categories.adoc`. Confirm at outline (verify-at-outline).
- Verify-first clause: the plan re-reads PLAN-15's ADR and terms page as merged, AUN-GEN-1, AUN-WEB-3, `nav.ts`, `routes.ts` and `canonical-addresses.json` at
  its base; a lens, module or address added since is placed in the design.

## Expected Surface

- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/concepts/visual-design.adoc` [append]
- OBSERVED: `doc/concepts/application-architecture.adoc` [append]
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/architecture-and-modules.adoc` [append]
- OBSERVED: `doc/specification/category-samm.adoc` [append]
- OBSERVED: `doc/specification/category-threat-models.adoc` [append]
- OBSERVED: `doc/specification/category-incident-reports.adoc` [append]
- OBSERVED: `doc/specification/category-isms.adoc` [append]
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/use-cases/10-operations.adoc`
- OBSERVED: `doc/UseCases.adoc`
- OBSERVED: `doc/adr/`
- OBSERVED: `doc/README.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-02, PLAN-15
- Overlaps with: PLAN-02 and PLAN-15 (shared pages, the four module specifications among them; it runs after both).
- Adjacent to: PLAN-11 (the kit's tooltip, which the rail uses) — cited, not waited for; the implementation plans cut
  from this concept run after PLAN-11.
- Adjacent to: PLAN-14 (the SAMM model's language variants, structure of the SAMM module, and the installation's
  content language, decision (l)) — cited, not waited for.
- Adjacent to: PLAN-16 (SAMM tailoring concept) — runs after this plan and uses its module-settings format.
- Adjacent to: the shell code (`web-app/src/lib/shell/`, `routes.ts`, `AppRouter.svelte`) — NOT touched here; the
  implementation plans staged after this one touch it.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-03-content-structure-concept.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
