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
group and order in this design is **structure**: it lives in the configuration with no hidden default (its repository
is PLAN-18's).

Today (`9a4ceb5`) the rail is code: `web-app/src/lib/routes.ts` `LENSES` (due, samm, threat-models, incidents, isms,
categories, catalogs, reports, settings), `web-app/src/lib/shell/nav.ts` derives every item's label key, icon and test id
from the lens id, `web-app/src/lib/views/AppRouter.svelte` is one `if` chain over route ids, and the addresses are data
in `web-app/src/main/resources/META-INF/audit-notary/canonical-addresses.json`, shared with the server's check of a
login's `return`. A category carries no label, icon or tooltip of its own (its texts are catalogue keys
`category.<c>.name`); the four delivered categories have bespoke lenses, every other category goes to the generic
*Documents* lens. AUN-WEB-3 fixes the lens list. The tooltip of a rail item is the kit `Tooltip` since PLAN-11 (#143;
`shell/NavRail.svelte:46-50`); it was a native `title` while the rail was collapsed when this plan was written.

The documentation already separates the two kinds, but by how they are delivered, not by what they can do. UC-KND
(`doc/use-cases/09-categories.adoc:39-53`) splits delivered categories (shipped in the `categories` module, read-only,
changed only by a release) from custom categories ("Configuration, never code"). AUN-GEN-1 as it read when this plan
was written (`doc/specification/architecture-and-modules.adoc:99-106`) stated that every category, the four delivered
ones included, is configuration whose "only code [...] is a named extension point", while their bespoke lenses,
evaluations and reports are code in fact. The owner's split makes that code official for modules and keeps the
no-code rule for document categories; PLAN-15 has since rewritten AUN-GEN-1 that way (now `:99-112`).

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
     all of them structure in the configuration (PLAN-15; its repository is PLAN-18's), checked by the configuration's
     validation (AUN-CONF-1, _Validation_) and edited in the module's own configuration view (PLAN-17) or in its file.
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
     - `id`: the first path segment of its addresses, fixed once chosen, because a rename breaks bookmarks and every link
       to the category's documents (decision (z): the id is their first segment). Reserved: every fixed lens's segment,
       every module's segment, `categories`, `catalogs`, `persons`, `directory`, `login`, `signed-out`,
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
   - **Addresses** (owner, 2026-12-09, decision (z); the form is PLAN-18's ADR): one REST-style form for links and web
     addresses, `<element>/<type>/<id>`, nested by further `/<type>/<id>` pairs only where needed — for example
     `/samm/scope/shop/assessment/<ulid>` and `/isms/risk/R-042` (a document's id segment is the id its specification
     gives it, a ULID for a SAMM assessment); a version stays a query (`?at=`). The first segment is
     a fixed lens, a module or a document category; one generic parser reads every address and knows no types, and
     the element answers "not found" for a type it does not have. `canonical-addresses.json` (shared with the server)
     shrinks to the fixed lenses and the generic rule, and the login-return check (`checkReturn`) uses the same parser.
     The concept rewrites AUN-WEB-3 to this form (one canonical address per object stays) and says what happens to a
     bookmark when a module is switched off or a document category is removed. Today's addresses change with the
     routing plan cut from this concept; no installation exists yet, so no bookmark of a user breaks.
   - **The rail, the phone bar and the search.** `NavRail`, `BottomBar` (first four, the rest behind *More*) and the
     command palette (it lists every rail item) read the fixed lenses, the switched-on modules and the document categories.
     The rail's tooltip becomes the descriptor's description through the kit's tooltip: PLAN-11 builds it, and this
     concept uses it and defines no second one.
   - **Rights.** An entry, module or document category, is shown only to a user who may read that content element:
     rights are granted per content element and enforced by the application (owner, 2026-12-09, decision (y); PLAN-18
     states it), no longer per repository. The rights of the administration views are PLAN-17's.
   - **Icons.** The closed icon set of `web-app/src/lib/icons/uiIcons.ts`; an unknown name is a validation error;
     adding an icon is a code change. Own SVG icons shipped by the configuration are a deferred extension (owner,
     2026-12-09, decision (ah)); the concept lists it with its questions (cleaning the SVG, CSP `img-src`, AUN-WEB-8).
   - **Implementation order**: a closing section listing the implementation plans the orchestrator will stage, each
     under 100 files and split by layer (mock and REST first, then UI, documentation and skill separate: the owner's
     rule of 2026-11-25). The plan proposes; the orchestrator stages. For example:
     1. the configuration format (order file, module switch, module parts and settings, document-category descriptor),
        its validation, the defaults written on switching on, and the mock serving all of it as configuration data;
     2. the shell and the routing from fixed lenses, modules and document categories, with the address form of
        decision (z) (the generic parser, `canonical-addresses.json` reduced, `checkReturn`); stored links change later,
        with the topology epic (decision (ai));
     3. to 5. the administration views — the overview, the frame with one configuration view per module, the
        document category's view — as PLAN-17 describes them; PLAN-17 proposes their split, and this list names them
        only so the order is complete.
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
       existing one. The requests of the administration views are PLAN-17's.
   - **The use cases**: `doc/use-cases/09-categories.adoc` uses the words of the concept. Its open point "the lens of a
     custom category" (`doc/UseCases.adoc` lines 281 to 283) is answered.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. The configuration can still be saved when the address of the Git server changes (residue of PLAN-18's landing, layer 3 major, re-read at c0cf02f): doc/specification/configuration.adoc:240-242 (and data-protection.adoc:175-177, ADR-0008:389-392) make save and apply refuse a configuration in which the remote of the repository entry that the catalogs alias names differs from the applied one, while the configuration area sits in that same repository and shares its remote (configuration.adoc:295-296), so a changed Git server address can neither be saved nor applied and no way out is specified; the same page keeps the stale wording 'the configuration repository included' (configuration.adoc:160). What a changed remote of that repository means is a design question: asked at the plan's outline, not settled here
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
5. One definition of a switched-off category in the configuration specification and the categories use case (found by the ingestion session of data-contracts-ingestion-2026-12-14, re-read at fa8acc5)
6. The shell has no user menu: the three places that say it has are corrected (decision (ak), false claim, re-read at c5a2e85)

## Standing Constraints

- **Re-grounded 2026-12-13 at `e44322c` (cleanup, after PLAN-18):** (1) Vocabulary: ADR-0008 splits "the configuration repository" into the *configuration area* (a path in the repository the `configuration` entry of the placement map names) and the repositories; this spec's title, Objective and constraints say "configuration repository" and mean the area, and the concept writes "configuration area" (`terms.adoc:35,127`, `configuration.adoc:34-36,75-87`); pages still saying "configuration repository": `09-categories.adoc:19,41,61,66,90,120,143`, `deployment.adoc:55,84,111,143,150`, `authentication.adoc:150,159,241,248`, `rest-api.adoc:1153,5481,5686,6163`, `configuration.adoc:160` (the last is deliverable 4's). (2) AUN-CONF-1 and AUN-CONF-5 already require the complete placement map and a `placement` entry when a module is switched on or a category added (`configuration.adoc:34-38,597-603`); deliverable 3 extends them with the groups, the order file and the module registry and does not restate them. (3) The first segment of an address is "a content element, `catalogs` or `persons`, resolved through the map" (ADR-0008:316-318,340-342), narrower than "a fixed lens, a module or a document category" below: the concept aligns the wording and the list of reserved segments with the ADR.
- **Documents only.** No code, no mock, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`), and read the project skill
  `/audit-notary-design` and `doc/concepts/visual-design.adoc` before writing about the rail, the tooltip, icons or the
  administration views.
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (a) of 2026-12-08, (h), (i), (k), (l) and (m) of 2026-12-09, the spec
  review's (o), (p) and (r), and the third review's (y), (z), (ac), (ah) and (ai) of 2026-12-09; (b) is replaced by (h); (n), the administration views, is PLAN-17's since
  the split (r); the names are PLAN-15's as merged). A question no decision settles goes to the owner through the question tool, and the concept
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
- AUN-WEB-3, AUN-CONF-1, the category format and the four module specifications state the configurable
  structure; the serving requests are `PROVISIONAL` rows; UC-KND's open point is answered.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; The pages state what happens when the remote of the repository that holds the catalogs and the configuration area changes, including how a changed address is applied; no page says the configuration repository where it means the configuration area; the AsciiDoc validation and link check report no new finding on the changed files; doc/specification/configuration.adoc:146 (was :129-136 before #155) says a category that is switched off stays in the list, marked off (off: true), so that the file stays complete (AUN-CONF-5), while doc/use-cases/09-categories.adoc:403-405 says categories is a list of {id, exclude-kinds} naming every enabled category and anything not listed is off; after the plan both pages state one rule for how a category is switched off and how the validation reads a missing one, and a search of the use case for the phrase 'anything not listed is off' finds either no match or a sentence that names the rule of AUN-CONF-5 as the one that holds; the top bar of the web app holds a link to the profile page (web-app/src/lib/shell/TopBar.svelte:83-95, aria-label from shell.user.profile) and a separate sign-out button (:97-99), and no menu, while doc/concepts/web-app.adoc:57 (the alt text of the shell figure) says the top bar has a user menu, doc/resources/diagrams/web-app-shell-layout.svg:48 labels one 'user menu', and doc/use-cases/01-access.adoc:157 says 'Built: the act Log out in the user menu of the top bar'; after the plan a search of doc/ for the phrase 'user menu' finds no match, the figure's label and alt text name what the top bar holds (the profile link and the sign-out act), and the use case names the sign-out act of the top bar

## Claim Labels

- OBSERVED: `routes.ts` holds `LENSES` as a constant; `shell/nav.ts` derives `href`, `labelKey` (`lens.<id>`),
  `icon` (`lens.<id>`) and `testId` from the lens id and appends the generic `categories` lens to the work group only
  while `hasDocumentsLens` is true — read at `9a4ceb5` by the decompose leaf.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: routes.ts:11 LENSES const; nav.ts:20-27 item(), :45-50 categories lens only if documents (leaf read at 2bcc778)
- OBSERVED: AUN-WEB-3 requires the lenses Due, SAMM, Threat models, Incidents, ISMS, Catalogs, Reports and Settings and
  one canonical address per object kind (`doc/specification/web-app.adoc:70-130` at `9a4ceb5`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: web-app.adoc:74-78 AUN-WEB-3: eight lenses and one canonical address per object kind (leaf read at 2bcc778)
- OBSERVED (re-grounded 2026-12-12 at `fb315d6`, cleanup: PLAN-15 rewrote it, as the verify-first clause expects):
  AUN-GEN-1 is now "Modules and Document Categories" (`doc/specification/architecture-and-modules.adoc:99-112`): a
  document category "is defined entirely as structure" and "Adding one must require no Java source change"; a module
  "may carry code, and only in two places", its implementation and its contract, and the named extension points. Before
  PLAN-15 it read "Categories as Configuration": "the only code of a category is a named extension point for behaviour a
  schema cannot express" (read at `790da05`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: architecture-and-modules.adoc:99-112 AUN-GEN-1 defined entirely as structure (leaf read at 2bcc778)
- OBSERVED: UC-KND separates delivered categories ("ship in the `categories` module and are read-only in the
  application") from custom ones ("Configuration, never code"), and a copy of a delivered category is a valid custom
  category (`doc/use-cases/09-categories.adoc:39-53`, read at `790da05`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 09-categories.adoc:39-41, :49, :52-53 (leaf read at 2bcc778)
- OBSERVED: SAMM's repository configuration `samm.yaml` lists the pinned model versions
  (`doc/specification/category-samm.adoc:27`), and SAMM is "configuration [...] plus the `ScoreCalculator` extension
  point" (`:9`), read at `790da05`.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: category-samm.adoc:26-27 samm.yaml row, :9 (leaf read at 2bcc778)
- OBSERVED: the German labels of the fixed lenses are `lens.due=Fällig`, `lens.catalogs=Kataloge`,
  `lens.reports=Berichte`, `lens.settings=Einstellungen` (`messages_de.properties:38-46`).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: messages_de.properties:77,83,84,85 (cited :38-46 drifted; leaf read at 2bcc778)
- OBSERVED: `audit-notary.yaml` lists `categories: [{id, exclude-kinds}]` (`doc/use-cases/09-categories.adoc:95-104`;
  `doc/specification/configuration.adoc` § _audit-notary.yaml_ from line 67) and is edited at `/settings/configuration`.
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 09-categories.adoc:95-104; configuration.adoc section from :89, categories row :140 (drifted; leaf read at 2bcc778)
- OBSERVED (re-grounded 2026-12-12 at `fb315d6`, cleanup: PLAN-11 replaced it, as of #143): `NavRail.svelte` wraps each
  entry in the kit `Tooltip` (`components/Tooltip.svelte`, imported at `NavRail.svelte:4`, used at `:46-50`) and sets no
  `title`; before it, `NavRail.svelte:33` set `title` only when the rail was collapsed and no tooltip component existed
  (read by the decompose leaf).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: NavRail.svelte:4 imports Tooltip, used :89-107; no title attribute on entries (drifted; leaf read at 2bcc778)
- HYPOTHESIS (re-grounded 2026-12-11 at `551779d`, cleanup: not borne out as written — AUN-IR-2
  (`category-incident-reports.adoc:46-63`) makes the deadlines data of the delivered category's `workflow.yaml`, not a
  module setting, the channels are a schema enum, and `category-isms.adoc:71` fixes the rating and treatments;
  `configuration.adoc:67-144` has no key for them and `09-categories.adoc` makes a delivered category read-only, so a
  tailored deadline would need a custom copy. The outline treats each as a question for the owner, as this claim
  already says): the incident-reporting and ISMS specifications state tailorable settings (notification deadlines and
  channels; a risk scale and treatments). Confirm at outline (verify-at-outline); a candidate not found there is a
  question for the owner, not a module setting.
  - verdict: contradicted | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: yes | evidence: Hypothesis false as written: AUN-IR-2 deadlines are workflow data, ISMS rating and treatments fixed enums (category-isms.adoc:44-45), and since #154 the incident-report channels are a tailorable module catalog (category-incident-reports.adoc:~56-80); spec already records it as not borne out (leaf read at 2bcc778)
- HYPOTHESIS: the category file format (`category.yaml`, `kinds.yaml`) is specified in
  `doc/specification/configuration.adoc` or `doc/use-cases/09-categories.adoc`. Confirm at outline (verify-at-outline).
  - verdict: corroborated | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: 09-categories.adoc:70-73 layout lists category.yaml and kinds.yaml, :407; configuration.adoc has neither (leaf read at 2bcc778)
- Verify-first clause: the plan re-reads PLAN-15's ADR and terms page as merged, AUN-GEN-1, AUN-WEB-3, `nav.ts`, `routes.ts` and `canonical-addresses.json` at
  its base; a lens, module or address added since is placed in the design.
  - verdict: unverifiable | checked_at: 2bcc778 | by: ui-extensibility/cleanup | rescoped: n/a | evidence: An instruction to the plan, not a repository fact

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
- OBSERVED: `doc/UseCases.adoc`
- OBSERVED: `doc/adr/`
- OBSERVED: `doc/README.adoc` [append]
- OBSERVED: `doc/specification/data-protection.adoc` [append]
- OBSERVED: `doc/resources/diagrams/web-app-shell-layout.svg`
- OBSERVED: `doc/use-cases/01-access.adoc`

## Dependencies and Sequencing

- Depends on: PLAN-02, PLAN-15, PLAN-18
- Overlaps with: PLAN-02, PLAN-15 and PLAN-18 (shared pages, the four module specifications among them; it runs
  after all three).
- Adjacent to: PLAN-17 (the administration views, split off this plan by decision (r)) — runs after PLAN-16 and
  draws its views on this concept's settings and parts.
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
