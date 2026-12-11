# PLAN-15: Code and structure — the data-driven structure always lives in the configuration repository; one set of names for the kinds of content — ADR, terms page, AUN-GEN

epic: ui-extensibility
workstream: WS-03

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-15-code-structure-and-names.md` and is queued as one row file, `queue/PLAN-15.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-09): "The important aspect regarding the design: we need to distinguish between code and
data-driven structure. The latter must always be managed in the repository, e.g. SAMM, categories for controlling
which of the modules / elements are actually used / displayed. Consider this carefully. Beside that: define a clear
naming for the different types if not already happened."

Later the same day the owner added two things this plan's line and names must hold (`epic.md` § Decisions (k), (l)):
SAMM tailoring — "not every organization needs the full-blown catalogue. So we need a way to disable certain modules
and / or practices (the actual questions)" — and two languages — "differentiate (configure) between user language and
content language. Although a user is English speaking, the actual rules must be presented in the judicial language,
e.g. German in a German company."

ADR-0006 already moved the organisation's policy (repositories, rights, the switched-on categories) out of the mounted
file into the `configuration` repository, written only by the application. It does not yet say where the line runs
between the application's code and the structure the configuration decides, and the code holds structure today: the
lens list (`routes.ts` `LENSES`), the value sets (`api/types.ts`), the delivered categories' texts in the release.
There is also no single set of names: the documents say *delivered* and *custom category*, *kind*, *document type*,
*lens*, and the epic's plans introduced *module* and *content type* (decision (h)).

This plan writes the principle and the names, DOCUMENTS ONLY, before the two concepts that build on them (PLAN-02
choices and catalogs, PLAN-03 configurable content). Both concepts use these names and this line, and add nothing to
either.

## Deliverables

1. **The ADR** (`doc/adr/`, the next free number; it extends ADR-0006 and says so): *code and structure*.
   - **Four places a thing can be defined:**
     - *Code*: the release.
     - *Structure*: the configuration — the `configuration` repository at the plan's base; where it sits is PLAN-18's
       placement map, which runs right after this plan (owner, 2026-12-09, decisions (o) and (y): the administrator
       maps each content element and the configuration area to a repository and a path). The ADR names the
       configuration by its role, so PLAN-18 changes its place and not this rule.
     - *Content*: the content repositories.
     - *Start settings*: the container's environment (ADR-0006, unchanged).
   - **The rule for the line:** what the application's logic relies on is code; what decides which parts are used and
     shown, and how they are named, is structure.
     - **Code:** the shell and its fixed lenses; each module's implementation and its contract (the document types,
       schemas and workflows its code reads, the ids of the values its logic turns on); the closed icon set and colour
       tokens; the validation; the texts of the application's own interface.
     - **Structure:**
       - which modules and which module parts are switched on, and which are shown;
       - the module settings;
       - the document categories;
       - which catalogs exist and how they are shown: each catalog's declaration, schema, display descriptor and
         `tag` block;
       - the module catalogs (the value sets a module offers for an installation to tailor), with their entries;
       - every display descriptor (label and description per language, icon, colour), the labels of a module's values
         among them;
       - the rail's groups and order;
       - SAMM's pinned model versions and their language variants;
       - SAMM's tailoring: the business functions (e.g. Governance) and security practices (e.g. Threat Assessment) an
         installation leaves out (decision (k));
       - the content language (decision (l)).
     - **Not structure: the entries of the organisation catalogs** (teams, roles, services, systems, external parties,
       the entries of tag catalogs). They are organisation data, maintained in daily work with the right *administer
       catalogs* (AUN-DIR-4), not configuration. Where they live is PLAN-18's placement map (decisions (o), (y)): only
       personal data goes with `persons`, and by default the catalogs share the repository beside it
       (libraries-iteration-2 PLAN-18, D11: "Catalogs live in `content`, not in `persons`"). Structure or content
       decides who writes a thing and how it is checked, not which repository holds it. The ADR states this
       distinction; PLAN-18 places the repositories.
   - **Structure is always in the repository.** Structure lives only in the configuration (named by its role; PLAN-18 places it): written by the
     application as a signed commit, validated before it takes effect, versioned (ADR-0006). It never lives in a
     constant of the code, in a text file of the release, in a mounted file, in the browser or in a store beside Git
     (AUN-GEN-3).
   - **No hidden default: the complete configuration** (decision (m), owner 2026-12-09: "every application module
     like SAMM, Incident, writes a full config into the repository … can reconfigure it by adapting / removing. On an
     update these files can be adapted"). The repository holds the effective structure, complete, so that what an
     installation uses can be read from it and everything that can be changed is visible.
     - When a module is switched on, the application writes the module's COMPLETE configuration: every module setting
       with its value, every module part, every entry of a list the module offers (for SAMM every business function,
       security practice of the pinned model, each with its readable name beside its id). The same holds
       for the installation's own settings in `audit-notary.yaml`.
     - Reconfiguring is adapting a value or removing an entry, in the web app's editor or in the file.
     - **Removing** (decision (m), confirmed by the owner on 2026-12-09): an entry of a list or a set of parts may be
       removed and then means *off / left out*; the application's next write lists it again, marked off, so the file
       stays complete. A scalar setting cannot be removed: validation names the missing key. An unknown key is
       refused.
     - **Update:** a release adapts the files as a migration, per release step from the `application-version` the
       configuration records (ADR-0006, AUN-CONF-4): it adds only what the step introduces (with defaults), renames or
       moves keys, never re-adds what an administrator switched off or removed, and is written by the application as
       a signed commit in the configuration history.
     - **A changed default** (owner, 2026-12-09, decision (p)): when a release changes a default already written (a
       corrected label, a new icon, a better description), the migration merges three ways against the previous
       release's default. A value still equal to that default takes the new one; a value an administrator changed is
       kept, and the migration commit's message names it ("kept; the release default changed to …").
     - The ADR decides the mechanism within these rules. If two mechanisms remain, the choice goes to the owner
       through the question tool.
   - **Two writers** (decision (m), "technically with access to the repo"; confirmed by the owner on 2026-12-09
     although it changes an accepted record): the web app's editor stays the usual way, and a configuration
     administrator may also push commits signed with a key listed in `audit-notary.signing.allowed-signers`, only
     under the configuration path (decision (x), owner 2026-12-09: the configuration shares its repository with other
     content, so a human key is scoped to the configuration's path; a commit outside it stops the application reading
     that repository at the last valid commit; library requirement R6; PLAN-18 places the path). AUN-CONF-4 is
     otherwise unchanged: every new commit is verified and validated, and an unsigned or invalid one is not
     applied. The ADR amends ADR-0006's "the application is its only writer" and says so; AUN-CONF-5's interim
     exception becomes the permanent rule.
   - **Hidden is not computed; left out is declared.** A module setting that only hides a part does not change what the
     module computes. A setting that leaves a part out of use (SAMM's tailoring) changes what is asked, and the module
     states how its computation treats the part. For SAMM the ADR states the rule of decision (k), settled by the
     owner on 2026-12-09:
     - two levels, business function and security practice, so a security practice in use keeps exactly the
       toolbox's score;
     - a left-out security practice counts as not performed with a target of 0 in the business function and overall
       averages, with the maximum achievable shown ("Model as proposed");
     - an open assessment follows the current tailoring, and an assessment records the tailoring in force when it is
       released (owner, 2026-12-09, decision (s)).

     It cites the SAMM blog posts of 2023-02-28 and 2025-01-21 that `epic.md` § (k) names and leaves the details to
     PLAN-16. The other modules are left to PLAN-03's inventory.
   - **Two languages.** The *user language* is the interface's, chosen per user (AUN-WEB-7). The *content language*
     is the installation's binding language and is structure. A *binding text* — a text that states what the
     organisation is measured against or bound by, first of all the SAMM model's questions, answer options and quality
     criteria — is shown in the content language whatever the user language; the interface around it stays in the
     user language. The ADR states the test for *binding* and lists the classes of text known to be binding; the
     classification of each class of reference text is PLAN-14's sweep.
   - **Alternatives considered:**
     - defaults in code with only the deviations in the repository, rejected because the structure in use would not be
       readable from the repository (owner, 2026-12-09: "must always be managed in the repository");
     - structure in a store of the application beside Git, rejected by ADR-0006 and AUN-GEN-3.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
2. **The terms page** (`doc/concepts/terms.adoc`, linked from `doc/README.adoc` and from `AGENTS.md` § Naming): one row
   per term, with the English word, the German UI word, its definition, where it is defined (code, structure, content,
   start setting) and its file, if any.
   - **The names, confirmed by the owner on 2026-12-09** (decision (aa): the orchestrator's proposal of (j), (k) and
     (l), with *Darstellung* instead of *Anzeige* for the display descriptor, because *Anzeige* also means a notice or
     an advertisement). They are final; the pull request does not ask for them again:

     | Term | German (UI) | Meaning | Defined in |
     |------|-------------|---------|------------|
     | Code | — | The application as released: what its logic relies on | the release |
     | Structure | Struktur | What decides which parts are used and shown, and how they are named | the configuration (its repository: PLAN-18) |
     | Content | Inhalt | The documents | content repositories |
     | Start setting | Starteinstellung | What the container needs to start (ADR-0006) | environment |
     | Fixed lens | — (its own name) | A rail entry of the code: Due, Catalogs, Reports, Settings | code |
     | Module | Modul | A complete area with code of its own: SAMM, Threat models, Incident reports, ISMS; switched on and set, never defined, by an installation | code (contract) + structure (settings) |
     | Module part | Modulteil | A part of a module that can be switched on or hidden: one of its document types or one of its functions (for example SAMM's targets) | code (exists) + structure (on/shown) |
     | Module setting | Moduleinstellung | A value of a module's structure: a switch, a selection, a value, a list | structure |
     | Document category | Dokumentkategorie | A simple, customised area: documents only, defined entirely as structure, shown in the generic documents view | structure |
     | Document type | Dokumenttyp | One kind of document in a module or a document category (the library's *kind*, `kinds.yaml`) | module: code; document category: structure |
     | Category definition | Kategoriedefinition | The files of `categories/<id>/` | module: its contract in code; document category: structure |
     | Content element | Inhaltselement | A module or a document category: what holds documents and has a rail entry | — |
     | Module catalog | Modulkatalog | A catalog a module brings: *fixed* (ids are code) or *tailorable* (the entries are structure) | code / structure |
     | Organisation catalog | Organisationskatalog | A catalog the organisation declares (teams, services, its own lists) | declaration: structure; entries: content (placed by the map, PLAN-18) |
     | Display descriptor | Darstellung | Label and description per language (the description is the tooltip), icon, colour | structure |
     | Rail group | Gruppe | A heading of the rail that holds content elements | structure |
     | Tailoring | Zuschnitt | The parts of a module's reference model an installation leaves out (SAMM: business functions and security practices; single questions are a later extension) | structure |
     | User language | Benutzersprache | The language of the interface, chosen per user | the user's choice |
     | Content language | Inhaltssprache | The installation's binding language, in which every binding text is shown | structure |
     | Binding text | verbindlicher Text | A text that states what the organisation is measured against or bound by (SAMM's questions, answer options, quality criteria) | the module's reference data |

   - **SAMM keeps SAMM's proper names** for its own parts (owner, 2026-12-09: "use the proper names here"), and the
     terms page uses them with SAMM's own examples:
     - *business function* (Geschäftsfunktion): Governance, Design, Implementation, Verification, Operations;
     - *security practice* (Praxis, the interface's word): three per business function, for example
       Threat Assessment (Design) or Architecture Assessment (Verification);
     - *stream* (Strang): two per security practice, for example Threat Modeling;
     - *activity* and its *question* (Frage): one question per activity and maturity level.

     The page reads the names from the pinned model, not from memory. The interface's German words are those of
     `messages_de.properties` (`Geschäftsfunktionen`, `Praxis`, `Strang`, `Frage`); the German names of the business
     functions and practices themselves are PLAN-14's glossary. *Module* never names a part of SAMM, though the
     owner's message of 2026-12-09 called the business functions "modules"; the terms page says so.

   - **Words retired**, each with its replacement:
     - *delivered category* becomes *module*, where it means the capability;
     - *custom category* becomes *document category*;
     - *configured aspect* and *content type* (used only in this epic's plans) become *module setting* and *document
       category*;
     - *kind* stays the library's term and the file name `kinds.yaml`. New prose about the application says *document
       type*. Existing pages are not swept for *kind*: it appears in about 30 pages, most of them about the library's
       format.
   - **Clashes the page checks:** *Bereich* is SAMM's scope in the German interface (`kind.scope=Bereich`), so no new
     term uses it. *Dokumentkategorien* is already the German title of the generic documents lens
     (`documents.categories.title`), and the new term matches it.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-narrative-styles, pm-documents:ref-asciidoc
   - Persona: documenter
3. **The requirements and the pages that use the retired words.**
   - **AUN-GEN-1** (`doc/specification/architecture-and-modules.adoc:99-106`, "Categories as Configuration") is
     rewritten:
     - a document category needs no Java source change (the test category supplied as resources stays the check);
     - a module may carry code, and the rewrite names where it may.
   - **A new AUN-GEN requirement** (next free number): structure lives only in the configuration (named by its role, so
     that PLAN-18 moves it without rewording the requirement), with no hidden default (deliverable 1).
   - **AUN-CONF-4 and AUN-CONF-5** (`doc/specification/configuration.adoc`): the complete configuration, the removal
     rule, the migration per release step and the second writer the owner confirmed (deliverable 1).
   - **Every page under `doc/` that uses a retired word** is changed to the new one: at least
     `doc/use-cases/09-categories.adoc`, `doc/specification/configuration.adoc`,
     `doc/specification/architecture-and-modules.adoc` and `doc/concepts/web-app.adoc`. A search for *delivered
     categor* and *custom categor* at `790da05` found 11 pages (listed under Expected Surface). The plan lists any page
     it leaves for PLAN-02 or PLAN-03 because that plan rewrites the page anyway. An accepted ADR is a record and is not
     reworded: ADR-0006 keeps its words, and the new ADR names the change.
   - **Not changed here:** the interface's message files and the code. The UI words change with the implementation
     plans cut from PLAN-03.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **The inventory of structure held in code today**: a table in the ADR or in an appendix of the terms page. One row
   per place where structure sits in code, a release text file or the mock's code at the plan's base, with the plan
   that moves it:
   - the lens list (`routes.ts` `LENSES`, `shell/nav.ts`): PLAN-03;
   - the value-set constants of `api/types.ts`: PLAN-06;
   - the catalog list `CATALOGS`: PLAN-05;
   - the modules' texts and descriptors in the release: PLAN-03;
   - the SAMM model files, and the model's language taken from the interface (`getSammModel`, `api/client.ts`): PLAN-14;
   - the mock's literal tables, among them the risk-draft table: PLAN-09;
   - what the search finds beyond these: a row with no plan, which the orchestrator stages.

   This is a read-only survey; it changes no code.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no message file, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`).
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions: (h), (i), (k), (l), (m), the spec review's
  (o), (p) and (s), and the third review's (x), (y) and (aa) of 2026-12-09).
  - The names of (j), with those added by (k) and (l), are confirmed by the owner (decision (aa), *Darstellung* for the
    display descriptor) and written as final.
  - A question no decision settles goes to the owner through the question tool.
- Every statement about an external product cites the page it was read at; the libraries are linked by absolute
  address into `cuioss/git-document-repository`'s concepts and specifications (`AGENTS.md`).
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

- The ADR states the four places, the rule for the line with both lists, "structure is always in the repository", the
  complete configuration with the removal rule and the migration (the three-way merge of a changed default among it),
  the second writer the owner confirmed, "hidden is not computed; left out is declared" with SAMM's rule as the owner
  confirmed it, structure versus the organisation catalogs' entries, the two languages with the test for a binding text, and both rejected alternatives.
- The terms page holds every term of deliverable 2 with the owner's confirmed names, and `doc/README.adoc` and
  `AGENTS.md` § Naming link it.
- AUN-GEN-1 is rewritten, the new AUN-GEN requirement exists, and a search of `doc/` finds *delivered category* and
  *custom category* only in the terms page's list of retired words, in ADR-0006, and in the pages left to PLAN-02 or
  PLAN-03 by name.
- The inventory lists every place found, each with its plan or marked unplanned.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`.

## Claim Labels

- OBSERVED: ADR-0006 decides that "everything else [than start settings] lives in a repository of its own,
  `configuration`, which only the application writes", and names durable state outside Git as what AUN-GEN-3 excludes
  (`doc/adr/0006-The_configuration_lives_in_a_configuration_repository_written_by_the_application.adoc`, _Context_ and
  _Decision_, read at `790da05`).
  - verdict: corroborated | checked_at: 233aea2 | by: ui-extensibility/analyze | rescoped: n/a | evidence: ADR-0006 l.58 'which only the application writes', l.34-35 durable state outside Git; ADR-0006 unchanged by 233aea2
- OBSERVED: AUN-GEN-1 "Categories as Configuration": "the only code of a category is a named extension point";
  "Adding a category must require no Java source change" (`doc/specification/architecture-and-modules.adoc:99-106`, read
  at `790da05`).
  - verdict: corroborated | checked_at: 233aea2 | by: ui-extensibility/analyze | rescoped: n/a | evidence: AUN-GEN-1 at 790da05 carried both phrases; rewritten at 233aea2 architecture-and-modules.adoc:99ff
- OBSERVED: the SAMM concept cites the SAMM core team's advice against changing the calculation for activities declared
  not applicable (`doc/concepts/category-samm.adoc:78-81`, read at `790da05`).
  - verdict: corroborated | checked_at: 233aea2 | by: ui-extensibility/analyze | rescoped: n/a | evidence: category-samm.adoc:79-82 cites the SAMM core team's advice against changing the calculation (2023-02-28 post); text holds
- OBSERVED: the German interface uses `kind.scope=Bereich`, `kind.category=Kategorie`,
  `documents.categories.title=Dokumentkategorien`, `documents.categories.types=Dokumenttypen: {types}`
  (`web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties:103,405,407,408`, read at
  `790da05`).
  - verdict: corroborated | checked_at: 233aea2 | by: ui-extensibility/analyze | rescoped: n/a | evidence: text holds; line numbers drifted: kind.scope l.103, kind.category l.411, documents.categories.title l.413, types l.414 (claim said 103,405,407,408)
- HYPOTHESIS: there is no terms or glossary page under `doc/` yet (a search for "glossary" at `790da05` found only a
  history note in `rest-api.adoc`). Confirm at outline (verify-at-outline).
  - verdict: corroborated | checked_at: 233aea2 | by: ui-extensibility/analyze | rescoped: n/a | evidence: 233aea2^ has no terms or glossary page under doc/; ADR-0007 is the next free number
- Verify-first clause: the plan re-reads ADR-0006, AUN-GEN-1 and AUN-GEN-3 at its base. If an ADR or requirement added
  since decides part of this, it is cited and not repeated.

## Expected Surface

- OBSERVED: `doc/adr/`
- HYPOTHESIS: `doc/concepts/terms.adoc` (new)
- OBSERVED: `doc/README.adoc` [append]
- OBSERVED: `AGENTS.md` [append]
- OBSERVED: `doc/specification/architecture-and-modules.adoc`
- OBSERVED: `doc/specification/configuration.adoc`
- OBSERVED: `doc/use-cases/09-categories.adoc`
- OBSERVED: `doc/UseCases.adoc`
- OBSERVED: `doc/concepts/web-app.adoc`
- OBSERVED: `doc/concepts/staged-documents.adoc`
- OBSERVED: `doc/concepts/application-architecture.adoc`
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/use-cases/10-operations.adoc`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: PLAN-02 and PLAN-03 (shared pages: `doc/concepts/web-app.adoc`, `architecture-and-modules.adoc`,
  `configuration.adoc`, `09-categories.adoc`); both run after this plan and use its names.
- Adjacent to: PLAN-18 (the repository topology ADR, decision (o)) runs right after this plan and places the
  configuration and the catalogs; this plan names the configuration by its role and does not decide its repository.
- Adjacent to: PLAN-14 (runs after this plan: it uses the content language and the test for a binding text) and
  PLAN-16 (the SAMM tailoring concept, after PLAN-03: it details the rule this ADR states).
- Adjacent to: PLAN-05, PLAN-06, PLAN-09, PLAN-14: the inventory names them as the plans that move structure out of
  code. Cited, not waited for.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-15-code-structure-and-names.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
