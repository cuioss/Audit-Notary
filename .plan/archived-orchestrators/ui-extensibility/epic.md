# Epic: UI extensibility — dialog keys, configurable content, catalog-backed choices, tags, person combobox, guidance, defects

slug: ui-extensibility

> Hand-written narrative for one epic under `.plan/orchestrator/ui-extensibility/`. The layout and
> authority contract live in the central standard — see
> `persona-plan-orchestrator/standards/orchestration-model.md`. The ledger JSON files
> (`status.json`, the `queue/{PLAN-ID}.json` rows) and `resume_anchor.md` are the machine
> authority; any statement here that conflicts with them is stale prose.
>
> START HERE and the Ordered Queue are not in this file. They live in the generated,
> git-tracked `queue-view.md` next to it (see the Persist / Stop-Resume Contract in that
> standard). `queue-view.md` is never hand-edited. A merge conflict in it is never merged by
> hand: merge the source files, run
> `python3 .plan/execute-script.py plan-marshall:plan-orchestrator:orchestrator regenerate-view --slug ui-extensibility`
> on the merged tree, and `git add` the result.

> Condensed 2026-12-22 (generation 4; the earlier generations are 1 to 3 in the same file): the full narrative up to
> this point is `history.md:2973-3934`. Vision and Decisions are carried over verbatim; queue annotations, open defects and
> watches are digests citing their range.

## Vision

The owner's UI findings of 2026-12-08 on the Audit Notary web app, in five strands:

1. **Dialogs save from the keyboard.** Escape closes every dialog; nothing saves. Cmd+S (Mac) / Ctrl+S saves a
   dialog that has a save act, so Return stays free for text areas (owner: "The second is preferred ... So we can use
   return in the modals as well, e.g. for textareas").
2. **Configurable content.** The fixed parts of the shell (Due "Fällig", Catalogs "Kataloge", Reports "Berichte",
   Settings) stay in code; content elements are configured in the configuration repository with one uniform display
   (label, tooltip (mouseover), icon) (owner: "the content elements are complete configurable using config files").
   Refined by the owner on 2026-12-09: simple, customised document categories are declared entirely in configuration,
   while complete modules (SAMM, threat models, incident reporting, ISMS) ship with their code and "are usually more
   enabled and configured in some aspects". And the line beneath both: "we need to distinguish between code and
   data-driven structure. The latter must always be managed in the repository".
3. **Every choice is a state or a catalog** (owner: "It must be not plain text in the application but either a state
   or a catalog"): no hard-coded option list, no free text where a choice is meant.
4. **Tags in the UI**: the tags of `libraries-iteration-2` (WS-07, PLAN-18 to PLAN-20 of
   `cuioss/git-document-repository`) are maintained in the UI, set and removed on persons and documents, and filter
   lists.
5. **Selecting a person** through a combobox grouped by team (teams first), replacing the select with a narrowing field.

Six more findings of the owner, the same day (second message of the session):

6. **"Add risk" ends in a 404** (`/samm/organisation` → `/isms/risks/new?origin=…organisation-2026-h1%23sm`); a TDD fix
   with the missing test (owner: "There seems to be a missing integration test at least").
7. **Mixed German and English content**, at least in SAMM: use both language variants completely, verified with the
   browser MCP; no integration test ("this is a data issue").
8. **More tooltips for guidance**: the maturity seal has none, although the table view holds the information ("so you
   have to use it").
9. **Keyboard shortcuts for the core interactions**, as a follow-up to the save key: a full assessment, "but do not
   overdo it, make sensible selections".
10. **The incident report preview shows AsciiDoc source** (tables): analyse, fix, find similar issues.
11. **The user's name in the top bar** links to the user's information instead of being plain text.

Too large for one plan: it touches the dialog kit, the shell, the form kit, the catalogs lens, the directory views, the
mock and five specification documents, and the configurable structure needs a design the owner reviews before code.
Done when every staged plan has landed, the configurable-content implementation plans staged after the concepts of
PLAN-03, PLAN-16 and PLAN-17 have landed, the topology's implementation epic is staged after PLAN-18 (decision (o)),
and the library requirements sent to `libraries-iteration-2` are either in its plans or answered.

## Queue annotations

- **PLAN-08** tags on documents (WS-05) shipped on 2026-12-22 as #202, #207 and #210; analysed in landings/PLAN-08.md. Its plan-marshall lifecycle is still open (see Watches).
- **PLAN-40** (documents and `land-pr.sh`, 5 deliverables) shipped on 2026-12-22 as #212, `53096a99`; analysed in landings/PLAN-40.md.
- **PLAN-41** (web app, mock and tests, 6 deliverables) shipped on 2026-12-22 and 2026-12-23 as #214, #216, #222, #223 and #224; analysed in landings/PLAN-41.md.
- **PLAN-22** (documents, 5 deliverables) shipped on 2026-12-24 as #234, `31463abf`; analysed in landings/PLAN-22.md. The queue is empty.
- **Implementation plans that are not staged.** Those of the configurable content (PLAN-03) and of the administration views (PLAN-17) go to the successor epic `configurable-content-implementation`; those of the SAMM tailoring (PLAN-16) are cut once the owner has reviewed the concept and answered the open points 173, 176, 177 and 178 and the questions 172 and 176/177. (history.md:3044-3044, history.md:3059-3062, history.md:3058-3058)
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to PLAN-20; this epic builds against the mock. (history.md:3070-3072)
- **Closed:** the annotations of the shipped plans PLAN-01 to PLAN-07, PLAN-09 to PLAN-21, PLAN-23 and PLAN-24 and the slot order of 2026-12-09. (history.md:3033-3072; landings/)

## Decisions

- 2026-12-08 — **Epic created** from the owner's five UI findings (pasted in the session of 2026-12-08). Answers to
  the init questions: a NEW epic rather than workstreams in `quality-improvements` (whose `epic.md` is 199 KB and is
  the UI-audit epic); parallelization scope **2**; plan profile **default**; lane **plan-marshall** for every plan.
- 2026-12-08 — **Design decisions of the owner** (four questions, every recommendation accepted):
  (a) a content element's display attributes (label and description per language, icon, colour) are declared in its
  own definition files (`category.yaml` and the document type's entry in `kinds.yaml`); `audit-notary.yaml` lists only
  the order and the groups of the rail;
  (b) [replaced by (h), 2026-12-09] SAMM, Threat models, Incidents and ISMS become configured content entries like any category; an entry names the
  view it is shown in — the generic documents view or a specialised view the app registers by id (`samm`,
  `threat-models`, `incidents`, `isms`);
  (c) value sets fixed by a method or a format (STRIDE kinds, threat status, mitigation status, scope subject kinds)
  become catalogs that the category delivers, read-only where the method fixes them, stored as `<catalog>:<id>` like
  every other catalog reference;
  (d) the dialog save key is Cmd+S / Ctrl+S (the owner's preference, stated in the finding).
- 2026-12-08 — **Analysis read at `9a4ceb5`** (Audit-Notary) and `7a24435` (git-document-repository), by one
  read-only leaf (decompose Step 2) plus the orchestrator's own reads: 14 files host a `Dialog`
  (`grep -rln "<Dialog\b"`), `Dialog.svelte` has no key handler; `CATALOGS`, `WORKFLOW_STATES`, `THREAT_TREATMENTS`,
  `STRIDE_CATEGORIES`, `MITIGATION_STATUSES` are constants in `web-app/src/lib/api/types.ts`; the rail is
  `shell/nav.ts` + `routes.ts` `LENSES` + `AppRouter.svelte`; `PersonPicker` is a `Select` with a narrowing field
  (decided in `.claude/skills/audit-notary-design/SKILL.md:60`, now overruled by the owner's finding 5).
- 2026-12-08 — **Library requirements sent** to `libraries-iteration-2`'s inbox (see that message; the plan ids it
  names are the library epic's): a link field restricted to named catalogs and checked by the library on save
  (`x-catalog` is an application keyword the library ignores today, `GDR-FORMS-8` checks existence only); catalog
  entries with a name and description per language; a declared display order of a catalog's entries; a text
  criterion in `PersonQuery` and `CatalogQuery` for a combobox; whether `anyMembership` covers sub-teams. Landed in
  that epic's inbox as `audit-notary-ui-extensibility-001.md` (git-document-repository PR #126, merge `0f7c7f8`).
- 2026-12-08 — **Owner answers to the three open questions** (second message of the session):
  (e) **enum or catalog**: "If it is a fixed set that is usually the same it can stay an enum, especially for numbers and
  such." A choice is a workflow state, a catalog reference, or an `enum` of the category's schema with translated
  labels — never a list in the application's code. This narrows (c): a method-fixed set that nobody tailors may stay an
  `enum`; PLAN-02 decides per value set by the criterion, PLAN-06 implements it.
  (f) **catalog colours** map onto the app's existing colour tokens: "Yes" (PLAN-02).
  (g) **a changed dialog asks before it closes**: "Yes" — added to PLAN-01 as deliverable 5; the Watch is closed.
- 2026-12-08 — **Six new findings staged** as PLAN-09 to PLAN-14 in three new workstreams: WS-06 defects (PLAN-09 risk
  draft for every origin, PLAN-10 AsciiDoc preview tables), WS-07 guidance (PLAN-11 tooltips, PLAN-12 shortcuts, PLAN-13
  user link), WS-08 content language (PLAN-14). Causes read at `9a4ceb5`: the mock answers the risk-draft request from a
  fixed table of 12 origins while its gap answers offer about 85; the mock's AsciiDoc renderer has no tables while the
  app's allow-list keeps them; the kit has no tooltip; the SAMM model fixture is English only.
- 2026-12-08 — **SAMM in German: own translation** (owner's answer). No official German OWASP SAMM model exists (the
  `owaspsamm` organisation's `i18n-*` repositories, read through the GitHub API on 2026-12-08, hold no German one). The
  translation is a separate file, marked unofficial, CC BY-SA 4.0 like the original.

- 2026-12-09 — **Emit of PLAN-09 and PLAN-10 withdrawn** by the owner before either started: every plan waits for
  further review rounds of the specs. The emit record stays in the append-only decision log; see the withdrawal entry.
- 2026-12-09 — **(h) Modules and content types** (owner, replacing (b)): "I think we need to separate simple
  (customized) from complex / complete module like incident reporting. [...] Complex / complete modules are usually
  more enabled and configured in some aspects."
  - **A module** (SAMM, threat models, incident reporting, ISMS) ships with its code (view, evaluations, reports,
    extension points, requests). An installation switches it on or off and configures it in a closed set of aspects the
    module declares; it never defines it.
  - **A content type** (renamed *document category* by (j)) is a custom category made of configuration files only and
    shown in the generic documents view.
  - **Consequences:**
    - PLAN-03 is rewritten around the two kinds: the module registry replaces the free view binding, and AUN-GEN-1
      ("the only code of a category is a named extension point") is to be rewritten, because the modules' lenses,
      evaluations and reports are code already.
    - PLAN-02 marks each module value set as fixed by the module or tailored by the installation.
    - PLAN-06 keeps module ids fixed in code comparisons.
    - PLAN-14 is cited as a source of the SAMM module's aspects.
  - Decision (a) stands for document categories. (The first wording, that a module's descriptor ships with the module
    and the installation overrides only its display, is replaced by (i): the descriptor is structure.)
- 2026-12-09 — **(i) Code and structure** (owner): "we need to distinguish between code and data-driven structure. The
  latter must always be managed in the repository, e.g. SAMM, categories for controlling which of the modules /
  elements are actually used / displayed. Consider this carefully."
  - **The line:** what the application's logic relies on is code (the shell, the modules' implementations and
    contracts, the ids of the values a module's logic turns on, the closed icon and colour sets, the validation). What
    decides which parts are used and shown, and how they are named, is structure: module switches, module parts,
    module settings, document categories, catalogs and their entries, every display descriptor and label, the rail's
    groups and order, SAMM's pinned model versions and their language variants.
  - **Structure lives only in the `configuration` repository** (it extends ADR-0006): never a code constant, a text
    file of the release, a mounted file, the browser or a store beside Git.
  - **No hidden default:** switching a module on writes its structure with defaults into the repository; a release that
    adds a setting writes it as a migration.
  - **Shown is not computed:** hiding a part does not change a module's computation unless the module states it; SAMM's
    scores keep the whole model (SAMM core team's advice, cited in `doc/concepts/category-samm.adoc`). [For parts
    SAMM's tailoring leaves out, see (k).]
  - **Consequences:**
    - PLAN-15 is staged (documents only: ADR, terms page, AUN-GEN-1 moved there from PLAN-03, and the inventory of
      structure held in code today) and runs before PLAN-02 and PLAN-03.
    - PLAN-03 makes every switch, part, setting and display structure, adds module parts (used / shown / off) and the
      files a switched-on module leaves in the repository.
    - PLAN-02 and PLAN-06 treat labels as structure, ids as code.
    - PLAN-14 places the SAMM language variants in the configuration repository.
- 2026-12-09 — **(j) Names** (proposed by the orchestrator at the owner's request "define a clear naming for the
  different types"; the owner confirms or changes them in PLAN-15's pull request):
  - Places: *code*, *structure* (Struktur), *content* (Inhalt), *start setting* (Starteinstellung).
  - Rail and content: *fixed lens*; *module* (Modul); *module part* (Modulteil); *module setting* (Moduleinstellung);
    *document category* (Dokumentkategorie; already the German title of the generic documents lens); *document type*
    (Dokumenttyp; the library's *kind*); *category definition* (Kategoriedefinition, the files of `categories/<id>/`);
    *content element* (Inhaltselement, a module or a document category).
  - Catalogs and display: *module catalog* (Modulkatalog, fixed or tailorable); *organisation catalog*
    (Organisationskatalog); *display descriptor* (Anzeige); *rail group* (Gruppe).
  - Retired: *delivered category* becomes *module*; *custom category* becomes *document category*; this epic's *content
    type* and *configured aspect* become *document category* and *module setting*. *Bereich* is avoided, because it is
    SAMM's scope.
  - Added with (k) and (l): *tailoring* (Zuschnitt), *user language* (Benutzersprache), *content language*
    (Inhaltssprache), *binding text* (verbindlicher Text). SAMM's own parts keep SAMM's proper names (owner, 2026-12-09:
    "use the proper names here"): *business function* (Geschäftsfunktion), for example Governance or Design;
    *security practice* (Praxis, the interface's word), for example Threat Assessment or Architecture
    Assessment; *stream* (Strang); *activity* and its *question* (Frage). *Module* never names a part of SAMM.
- 2026-12-09 — **(k) SAMM tailoring** (owner): "SAMM consists of a number of modules and practices. Not every
  organization needs the full-blown catalogue. So we need a way to disable certain modules and / or practices (the
  actual questions)." Clarified by the owner the same day: "modules, e.g. Governance, Design, Practices: like Threat
  Assessment or Architecture Assessment. Use the proper names here." So the owner's "modules" are SAMM's *business
  functions* and the "practices" its *security practices*. SAMM v2.2.0's five business functions are Governance, Design, Implementation, Verification and Operations; its 15
  security practices are Strategy and Metrics, Policy and Compliance, Education and Guidance (Governance); Threat
  Assessment, Security Requirements, Secure Architecture (Design); Secure Build, Secure Deployment, Defect Management
  (Implementation); Architecture Assessment, Requirements-driven Testing, Security Testing (Verification); Incident
  Management, Environment Management, Operational Management (Operations) — read from
  `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.json` on 2026-12-09.
  - **Settled by the owner:** an installation can leave out business functions (e.g. Operations) and security
    practices (e.g. Threat Assessment, Architecture Assessment) of the SAMM model. The tailoring is structure of the
    SAMM module, in the `configuration` repository (decision (i)); a left-out part is neither shown nor asked.
  - **Two levels to start with** (owner, 2026-12-09, answering the scoring question: "We start with enabling /
    disabling 2 levels: leave out the individual question"): business function and security practice. A single
    question (and a single stream) is NOT tailorable in this step; it is a later extension, listed as deferred.
    Every security practice in use is therefore asked in full, and its score stays exactly the toolbox's.
  - **The scoring rule, settled by the owner (2026-12-09: "Model as proposed")** (it replaces the bullet "shown is not
    computed: SAMM's scores keep the whole model" of (i) for left-out parts). It concerns only the business function
    and overall scores, the averages over security practices:
    - decided: the toolbox formula stays unchanged (AUN-SAMM-5); a left-out security practice counts as *not
      performed* (0.0), the SAMM core team's advice for work an organisation chooses not to do (SAMM blog,
      2023-02-28, "The Not Applicable Question"), with a target of 0 (SAMM blog, 2025-01-21, "Percent to Target and
      Progress to Date"); beside each business function and overall score the views show the maximum achievable
      under the tailoring, as the 2023 post recommends;
    - rejected: business function and overall scores average only the security practices in use. It changes the
      formula, and the SAMM core team says changed scores no longer compare with other assessments or the benchmark
      (2023 post);
    - either way every assessment records the tailoring it was taken with, as it records its model version, so
      released assessments stay readable when the tailoring changes.
  - **Consequences:** PLAN-16 is staged (the SAMM tailoring concept, documents only; it runs after PLAN-03, whose
    module-settings format it uses). PLAN-03 names the tailoring as an owner-given SAMM module setting; PLAN-15 adds
    the term and states the principle for left-out parts.
- 2026-12-09 — **(l) User language and content language** (owner): "we need to differentiate (configure) between user
  language and content language. Although a user is English speaking, the actual rules must be presented in the
  judicial language, e.g. German in a German company."
  - **User language:** the language of the interface, per user (`GET /api/v1/messages?lang=`, AUN-WEB-7).
  - **Content language:** the binding language of the installation, a setting of structure in the `configuration`
    repository (decision (i)). Every *binding text* is shown in it whatever the user language: the texts that state
    what the organisation is measured against or bound by — first of all the SAMM model's questions, answer options
    and quality criteria. The interface around them stays in the user language.
  - **Consequences:** PLAN-14 serves the SAMM model in the content language, not in the interface's, adds the setting,
    and marks binding texts with their language for assistive technology; it now runs after PLAN-15, which defines
    the terms and the rule for what is binding. The incident report's English text (an earlier decision) is listed as
    a candidate for the content language, not changed.
- 2026-12-09 — **(m) Complete module configuration** (owner): "It is often difficult to un-configure something where
  you do not know the keys. What about this (not only for SAMM): every application module like SAMM, Incident, writes
  a full config into the repository. So a user (optimally using the UI as admin, but technically with access to the
  repo) can reconfigure it by adapting / removing. On an update these files can be adapted."
  - **Settled by the owner** (it makes (i)'s "no hidden default" concrete, for every module):
    - switching a module on writes its COMPLETE configuration into the `configuration` repository, one file (or
      folder) per module: every module setting with its value, every module part, every entry of a list the module
      offers (for SAMM every business function and security practice of the pinned model, each with its
      readable name beside its id), so that everything that can be changed is visible in the file;
    - reconfiguring is adapting a value or removing an entry, in the editor of the web app or in the file;
    - a release adapts the files as a migration (new keys and parts with their defaults, renamed or moved keys),
      written by the application as a signed commit, visible in the configuration history;
    - the same holds for the installation's own settings in `audit-notary.yaml` (the content language among them).
  - **Proposed by the orchestrator, confirmed by the owner (2026-12-09, "confirmed"):**
    - *removing* is accepted for entries of a list or a set of parts and means *off / left out*; the application's
      next write lists the entry again, marked off, so the file stays complete and an entry can be switched back on
      without knowing its id. A scalar setting cannot be removed: validation names the missing key, because a removed
      value would be a hidden default again;
    - a migration runs per release step from the `application-version` the configuration records (AUN-CONF-4), adds
      only what that step introduces, and never re-adds what an administrator switched off or removed;
    - an unknown key is refused by validation (a typo does not pass silently).
  - **Confirmed by the owner (2026-12-09, "Yes"), changing an accepted record:** "technically with access to the
    repo" ends ADR-0006's rule that the application is the only writer (today hand-written commits are an interim
    exception until the editor is built, AUN-CONF-5). A configuration administrator may also push commits signed with
    a key listed in `audit-notary.signing.allowed-signers`; AUN-CONF-4 is unchanged — every new commit is verified
    and validated, and an unsigned or invalid one is not applied. PLAN-15's ADR amends ADR-0006 accordingly.
  - **Consequences:** PLAN-15's ADR states the complete configuration, the removal rule, the migration and the second
    writer; PLAN-03 shows each module's complete file and its layout; PLAN-16 writes SAMM's tailoring as part of the
    SAMM module's complete file; PLAN-14's content language is a key of the complete `audit-notary.yaml`.
- 2026-12-09 — **(n) Administration views** (owner): "Plan the admin views as well. There should be one view for
  enabling components and one view for each component to configure." The owner's "components" are the content
  elements: modules and document categories.
  - **An overview** in the lens *Settings*: every module and document category with its display, state and switch,
    and the rail's order and groups; the category switches move there from the configuration page.
  - **One configuration view per content element:** a module's parts, settings, display descriptor and tailorable
    catalogs (SAMM: pinned model versions and the tailoring); a document category's descriptor and document-type
    switches, linking its definition files in the category editor. Each view names its file in the `configuration`
    repository and shows its history, and saves as every configuration change does (AUN-CONF-5).
  - **The configuration page** keeps the installation's own settings (`audit-notary.yaml`) and the whole history.
  - **Consequences:** PLAN-03 gains deliverable 4 (the views, with wireframes) and lists them in its implementation
    order (overview; the frame and one view per module; the document category's view); PLAN-16 describes the
    tailoring in SAMM's view. The implementation plans are cut after the owner has reviewed PLAN-03, as decided.

- 2026-12-09 — **Spec review by the owner** (the separate review the owner asked for before any landing or emit; the
  orchestrator's questions, two rounds, each answered "as proposed" unless noted):
  - **(o) Catalogs and the repository topology** (owner): "The goal (other repo) is to split a usual runtime up to 2
    repos. One for Persons and organisations (Directory) and the other one for all the other stuff. Reason being DSGVO /
    Data-Privacy. Therefore all Non Person data must live in the main / content repo. Each other catalog." Every
    catalog (teams, roles, services, systems, external parties, tag catalogs, module catalogs; declaration and entries)
    lives in `content`; `persons` holds only personal data (person entries, memberships, a person's tags). Structure or
    content decides who writes a thing and how it is checked, not its repository: module catalogs are structure, the
    organisation catalogs' entries are organisation data. This corrects PLAN-15's list ("the catalogs and their
    entries" were structure) and settles the watch on the catalog repository. **PLAN-18** is staged (documents only,
    ADR) right after PLAN-15; building the topology is a later epic.
    Confirmed by the owner after the review (2026-12-09): "Organisation catalogs: confirmed, only DSGVO relvant aspect
    should land outside. There referencing is done using th epseudonyms / ULIDs" — organisation catalogs (teams,
    external parties, …) are in `content`; only what the GDPR makes personal data lives in `persons`; `content` refers
    to a person only by pseudonym (the existing rule of `doc/specification/data-protection.adoc`: "A field that names
    a person must store a pseudonym") and to a document by its ULID, never by a name.
  - **(p) A changed default:** a release that changes a default already written merges three ways against the previous
    release's default — an unchanged value takes the new default, an administrator's value is kept and named in the
    migration commit (PLAN-15).
  - **(q) Step-up:** the step-up dialog does not take Cmd+S (Token Sheriff owns step-up, `AGENTS.md`, ADR-0004); only
    the kit-wide `preventDefault` reaches it (PLAN-01).
  - **(r) PLAN-03 split:** the administration views (former deliverable 4) become **PLAN-17**, after PLAN-16.
  - **(s) SAMM tailoring:** one tailoring per installation, none per scope (deferred). The tailoring is **live** for
    open assessments (owner chose this over the proposed snapshot): answers of a practice left out are kept, hidden
    and counted 0, and return when it is switched on; a practice switched on shows its questions unanswered, and they
    count 0 like any unanswered question (AUN-SAMM-5; AUN-SAMM-4 asks no completeness before a release — corrected
    2026-12-09 after the review, owner: "yes"); the tailoring is recorded at release. Comparison and trend across tailorings compare with a notice naming the
    differing practices, no refusal (PLAN-15, PLAN-16).
  - **(t) Incident report language:** the generated report follows the content language (answers the incident
    concept's open point (25)); **PLAN-19** is staged after PLAN-14.
  - **(u) PLAN-14** puts the content-language key into the specification, the schema and the mock's fixtures; the
    migration that writes it is built by PLAN-03's configuration-format plan.
  - **(v) PLAN-06** depends on PLAN-03 and its configuration-format plan; its value labels come from the configuration,
    never a message file (a contradiction inside PLAN-06 corrected; decision (i) already said so).
  - **(w) Parallelization scope 3** (owner changed the proposed 2 to 3), with the slots of the queue annotations.
  - Corrections without a decision: PLAN-14 — the release carries the SAMM variants only as the default SAMM writes
    on switching on; the glossary's *Strang* for stream.
  - Owner (2026-12-09, "write it and commit"): written and committed locally only — no ledger landing and no emit
    until the owner's word.

- 2026-12-09 — **Third review: the owner's questioning session** (24 questions in five rounds, the orchestrator's
  recommendation given with each; accepted unless noted). Decisions (x) to (ai):
  - **(x) The configuration stays in the shared repository; a human signer is limited to its path** (owner chose this
    over a repository of its own for the configuration). A configuration administrator's key may sign commits only
    under the configuration path. A commit signed with such a key that touches another path stops the application
    reading that repository at the last valid commit, with one `ERROR` naming the commit, as AUN-CONF-4 does for an
    invalid configuration; an administrator repairs it with a revert. Library requirement **R6** (allowed signers
    scoped by path). This narrows the second writer of (m) (PLAN-15) and replaces the topology half of (o) (PLAN-18).
  - **(y) The placement map** (owner: "Why not make it a standard design, saying for each type, there is a path
    defined and a repo, identified by the name. So, simple Use-Cases can even been implemented by one repo and the
    admin decides how many repos"; and: "It is a user decision: We are not smarter than the user and decide for him").
    - One entry per content element (module or document category), plus the configuration area, the organisation
      catalogs and `persons`; a document type may override its element's entry. Each entry names a repository and a
      path; the path defaults to the element's id, and overlapping paths are refused. The map is structure in
      `audit-notary.yaml`, written complete (m); the configuration's own location (remote and path) stays a start
      setting.
    - **Default:** two repositories, `persons` and one for everything else (the libraries' default). One repository
      for everything is the administrator's documented choice: then there is no rotation, an erased entry stays in
      the history, and the configuration and the erasure dialog say so; the validation accepts it.
    - **Rights per content element** (and for the configuration area and the catalogs), enforced by the application;
      a repository keeps its confidentiality class and retention period (AUN-CONF-2). Direct Git access to a
      repository sees everything in it, so a real boundary needs a repository of its own.
    - **No yearly incident repositories** (owner asked whether they were needed; they were the concept's design, not
      a requirement: the report holds no personal details): `isms-incidents-<year>` leaves the default layout, and the
      open question of how one document type addresses a repository per year is closed. Corrected after the review
      (owner "yes", 2026-12-09): deleting a repository deletes every incident in it (AUN-DP-4) and a move takes the
      existing documents along, so yearly deletion needs a **rollover**: a map entry may name a further repository
      from a date on — new documents of the element go there, the earlier ones stay where they are and stay readable,
      and links are unaffected (z). An organisation that wants yearly deletion rolls incidents over each year and
      deletes the old repository when its retention period ends.
    - **A move** (owner: "The movement is done using [Audit Notary] and can therefore ensure consistency"): changing
      the placement of an element that holds documents is performed by the application as one operation. Links are
      unaffected (z); the source keeps its history and stays readable; before the move the administrator is told that
      the old versions stay in the source's history, so a stricter access or retention applies from the move on.
      Specified in PLAN-18's ADR, built by the later topology epic.
  - **(z) One REST-style form for links and web addresses** (owner: "if we follow rest principles we can model it like
    isms/1234/risk/0815, Then it is uniform and expressive"; "isms/risk/R-042 is ok if it is complete").
    `<element>/<type>/<id>`, nested by further `/<type>/<id>` pairs only where needed. The first segment is the
    content element, resolved through the map (y); the parser knows no types, and the element answers "not found"
    for a type it does not have. The web address has the same form, so `canonical-addresses.json` shrinks to the
    fixed lenses and the generic rule, and the login's return check uses the same parser; a version stays a query
    (`?at=`). The path is logical, not the file layout. The owner confirmed the examples
    `isms-register:risk/R-042` → `isms/risk/R-042`, `samm-assessments:assessment/<ulid>#sm` →
    `samm/scope/<scope>/assessment/<ulid>/practice/sm` (corrected after the review: an assessment's id is its ULID,
    AUN-SAMM-2; the review's `organisation-2026-h1` / `2026-h1` were the mock's fixture id, an illustration only),
    `team:platform` → `catalogs/team/platform`, a pseudonym
    `p-…` → `persons/person/p-…`. A document's id segment is the id the specification gives it (a ULID where it
    has one). An element's id is fixed once chosen. Library requirement **R7** (this grammar, and
    logical aliases mapped to a repository and a path, several sharing one repository). The question of unique
    document-type ids per repository is withdrawn: the element's path separates them.
  - **(aa) Names confirmed** (the open part of (j)): the table of PLAN-15 as proposed, with *Darstellung* instead of
    *Anzeige* for the display descriptor (*Anzeige* also means a notice or an advertisement). PLAN-15 writes them as
    final.
  - **(ab) SAMM model texts:** the official original is read-only, checked against the release's copy; a translation
    may be edited and must keep the original's ids and structure (PLAN-14's structural check, run as validation).
  - **(ac) A tailorable module catalog** is edited only in its module's configuration view (PLAN-17); the Catalogs
    lens lists it read-only with "tailored in ‹module›'s configuration" and a link there.
  - **(ad) Cmd+S / Ctrl+S:** the browser's "save page" is prevented app-wide (PLAN-01); PLAN-12's registry takes over
    the dialog save key; on a document sheet the key saves only when there are changes and never runs a status act
    (submit, release).
  - **(ae) Content language:** `en` or `de` for now, held as a language code and checked by the validation against the
    variants that exist; any language with a variant of every binding text in use is deferred. The reading aid (the
    original beside the binding text) is deferred.
  - **(af) Report language:** recorded with the incident when its report is first generated; a released report keeps
    it (PLAN-19).
  - **(ag) PLAN-09's tests accepted:** the mock's consistency test and the browser test; the server-side integration
    test is named in `testing.adoc` for the plan that builds the draft request on the server.
  - **(ah) Icons:** the application's closed icon set only; own SVG icons from the configuration are deferred.
  - **(ai) Sequencing:** PLAN-09 fixes the 404 in today's link format and does not wait for (z); PLAN-03's routing plan
    builds the new web addresses; stored links change with the later topology epic (they need R7).
  - Consequences: PLAN-18 is rewritten as the placement-map ADR; PLAN-01, 02, 03, 05, 09, 12, 14, 15, 16, 17 and 19
    are amended; R6 and R7 are sent to `libraries-iteration-2`'s inbox. No landing and no emit until the owner's word,
    after the owner has read the diff of the specs.
- 2026-12-10 — **Inbox drain, PLAN-01's twelve candidate lessons** (`dialog-save-shortcut-001` to `-012`), each
  checked against the lessons store first (18 lessons):
  - **promoted** — `001` → `2026-12-10-06-001` (deliverable module by `which-module` and the module that declares the
    verification canonical); `002` → `2026-12-10-06-002` (read-only survey scope against
    `declared_scope_reconciliation`); `004` → `2026-12-10-06-003` (async save act invalidated at the discard
    decision); `005` → `2026-12-10-06-004` (changed state from the opening value); `007` → `2026-12-10-06-005`
    (dialog-level Escape and the close-watcher limit); `009` → `2026-12-10-06-006` (survey the tests of a changed
    interaction); `010` → `2026-12-10-06-007` (no whole-tree per-task gate on a frontend plan); `012` →
    `2026-12-10-06-008` (5-execute agent usage per dispatch).
  - **folded** (dedup, no surface: lessons, not specs) — `003` into `2026-12-10-06-002` (same authoring habit as
    `002`); `006` into `2026-12-10-06-004` (the second bot on the same line); `008` into `2026-12-10-06-003` (the
    second round of the same race); `011` into the existing `2026-12-06-19-010` (the ~180 s Bash ceiling, a
    recurrence; a recurrence section was added to its body).
  - The three web-app lessons are filed under the local component `audit-notary-design` (the design skill is where
    the rule lands); the five plan-marshall lessons are filed here with `--allow-foreign-store`, as the earlier
    plan-marshall lessons of this store were, for the `lessons` verb to route.
- 2026-12-10 — **PLAN-01 shipped** (#131, `8c9ac49`, inbox `dialog-save-shortcut-013`, complete landing): all five
  spec deliverables trace; the three-layer read found no blocker and no major. Minors kept in `landings/PLAN-01.md`
  (no save-key test in a removal question; Return tested on an input; `isComposing` untested; the select +
  three-Escape window the owner accepted; the Done-when "anywhere in the app" against the shell-less pages, a
  documented carve-out). `review_body_findings_total` 3 against a re-read 0 is undecidable (all records predate the
  merge). Sonar was not composed into the manifest (`n/a`). Slot 2 moves on to PLAN-04 (running); PLAN-12's
  dependency on PLAN-01 is met.
- 2026-12-10 — **Inbox drain, PLAN-10's seventeen candidate lessons** (`asciidoc-preview-tables-001` to `-017`),
  each checked against the lessons store first (26 lessons). Messages 007 to 011 said "to be confirmed against the
  log": the orchestrator read the archived plan's work and script logs, and each cause below is the logged one.
  - **promoted** — `001` → `2026-12-10-15-001` (bound every number parsed from markup, where the value is final);
    `002` → `2026-12-10-15-002` (check a hand-written AsciiDoc subset against the documented syntax, with the
    landing's unverified trailing-empty `cols` policy); `005` → `2026-12-10-15-003` (one parity table for the mock
    renderer and its TypeScript twin); `007` → `2026-12-10-15-004` (`review_completeness` pair-form and bare-form
    bot flags, refused once each in four seconds); `012` → `2026-12-10-15-005` (task left `done` before verification
    had a result); `013` → `2026-12-10-15-006` (re-poll a running build-server job inside the leaf, plus a recurrence
    section on `2026-12-06-19-010` for the ~180 s background move); `014` → `2026-12-10-15-007` (hand-backs counted
    as operator turns); `016` → `2026-12-10-15-008` (a filter for `manage-logging read`).
  - **folded** (dedup, no surface: lessons, not specs) — `003` and `006` into `2026-12-10-15-001` (the second bot on
    the same parse; the bound applied to one source of the value only); `008` into `2026-12-06-22-004` (logged:
    `--plan-id` after the verb again, `misplaced_router_flag`, second epic); `009` into `2026-12-06-22-003` (logged:
    the invented `query` verb again, third occurrence); `015` into `2026-12-10-06-008` (5-execute floor again, now
    6-finalize too); `017` into `2026-12-06-19-008` (content search misses module resource trees as it missed
    `.svelte`).
  - **discarded** — `004` (pin a fixture set by name, not a count: already a rule of the module-tester persona,
    "role-derived guard populations instead of cross-slice filename pins"; the "repository path instructions" the
    message cites are not in the repository); `010` (logged: `--phase` on `manage-status read`, one refusal that named
    the sibling verb, no recurrence); `011` (logged: a source-tree commit refused in 6-finalize by the step-id guard,
    which worked as designed and named its remedy; one occurrence, cause not establishable from the log).
  - The three mock-renderer lessons are filed under the local component `audit-notary-web-mock`; the five
    plan-marshall lessons with `--allow-foreign-store`, as before. In the same pass the doubled title line that
    `set-body` left in 16 earlier lesson bodies (the body carried its own `#` title) was removed.
- 2026-12-10 — **PLAN-10 shipped** (#134, `e5c4f14`, inbox `asciidoc-preview-tables-018`, landing facts incomplete —
  see Open Defects): tables and description lists render in the mock, escape-first holds, D1 and D4 as specified. The
  three-layer read found **one major** (layer 2): the five `document-test-note-n9*.json` fixtures keep their ordered
  lists as source, the Javadoc does not list them as unsupported, and the `testing.adoc` _Shared fixtures_ rule the PR
  wrote is broken at `e5c4f14`; the spec's `link:` premise was false (title text, no macro). Minors kept in
  `landings/PLAN-10.md`. Slot 3 moves on (PLAN-10's row archived).
  - **(aj) PLAN-10's leftovers folded into PLAN-09** (owner, 2026-12-10, asked at the landing; offered: stage a new
    plan, fold into PLAN-09, Open Defect only): PLAN-09 deliverable 6 — ordered lists in the mock and its twin, the
    fixture test widened to every rendered fixture, the two silent table limits named, and the phone cell width
    (`min-inline-size: 7ch`, the patch the lane prepared but could not commit). `## Expected Surface` 14 → 20 in the
    same edit; six deliverables on the owner's word.
- 2026-12-11 — **PLAN-04 shipped** (#133, `fe2d086`, inbox `combobox-person-picker-007`, landing facts incomplete — see
  Open Defects): the kit has a `Combobox`, the person picker is built on it, the REST rows (`team`, `initials`,
  `PROVISIONAL`) and the mock (138 persons, three team levels) are in, and the design skill no longer states the
  select-plus-field shape. The three-layer read found **no blocker and no major**: nine minors on layer 3, three
  findings on layer 2, two on layer 1 (`landings/PLAN-04.md`). Settled: Escape on an open list closes only the list,
  the second clears, the third reaches the dialog (the PLAN-01 Watch is closed); `blanksTrimmed` is linear; the
  pseudonym is never shown on a shipped path. Open in the record: the Combobox announces nothing itself (the spec
  said it would), the "why" of the sub-team and once-per-team decisions is not recorded, and the spec's Sonar
  Done-when is unmet as written (`n/a`). The merge was the operator's exception to the merged-head review rule (Watch).
  Slot 2 is free after PLAN-04's row is archived; PLAN-11 and PLAN-12 follow it.
- 2026-12-11 — **PLAN-13 shipped** (#137, `31b463b`, inbox `plan-13-user-name-links-profile-016`, landing facts
  incomplete — see Open Defects): the avatar and the name in the top bar are one link to `/settings/profile`, named
  "Your profile, signed in as {name}", current while the entry is open; the profile page serves the entry, the first-login
  invitation, and a read failure with "Try again". The three-layer read found **no blocker and no major**: five minors
  and two infos on layers 2 and 3, two on layer 1 (`landings/PLAN-13.md`). Settled: the spec's 1280 px was wrong (the
  name hid below 1024 px at `9a4ceb5` too); the retry-and-focus path is scoped to its page instance; no session view
  was added. Open in the record: the avatar's initials are not in the accessible name below 1024 px and nothing draws
  the current state for a sighted user (Watch); the screenshot critique was not done before the merge (the standing
  constraint, lesson `2026-12-11-09-005`); `local` and `no-rights` get only "Try again" because the mock answers no
  `directory/me` (an owner decision, Watch). **PLAN-11 re-grounded**: its claim that the top bar's user uses a native
  `title` is `contradicted` (`rescoped: yes`) and its text corrected in the same act. Slot 3 is free after PLAN-13's row
  is archived.
  - **PLAN-13's fifteen candidate lessons** (`plan-13-user-name-links-profile-001` to `-015`), each checked against the
    lessons store first (38 lessons): **promoted** — `001` → `2026-12-11-09-001` (an `aria-label` that differs from the
    visible text fails axe only in the e2e tier), `004` → `2026-12-11-09-002` (focus after an async act), `006` →
    `2026-12-11-09-003` (tests delegate to the scenario mock), `012` → `2026-12-11-09-004` (cheap poll for the
    rate-window wait), `014` → `2026-12-11-09-005` (the screenshot critique needs an owning step), `015` →
    `2026-12-11-09-006` (survey the scenarios for every kind of user). **Folded** (dedup, no surface: lessons, not
    specs) — `005` into `2026-12-11-09-002`; `007` and `008` into `2026-12-06-22-003` (invented or ill-placed script
    verb and flag, now five occurrences); `009` into `2026-12-11-07-003` (`execute_commits_unrecorded`); `010` into
    `2026-12-06-19-008` (the inventory gap, fourth, now `.properties` too); `011` into `2026-12-06-19-010` (the ~180 s
    ceiling, with its 228,065-token cost); `013` into `2026-12-06-22-009` (step-id prefix mismatch). **Discarded** —
    `002` (an outline's occurrence count drifted, accepted as info, one occurrence), `003` (the missing mapping row
    is already added in the shipped PR). The `plan-marshall` lesson (`2026-12-11-09-004`) is filed with
    `--allow-foreign-store`, as before.
  - **PLAN-04's six candidate lessons** (`combobox-person-picker-001` to `-006`), each checked against the lessons
    store first (34 lessons): **promoted** — `001` → `2026-12-11-07-001` (keep the last fix commits of a review round
    small), `002` → `2026-12-11-07-002` (participation predicate against the merged-head rule), `003` →
    `2026-12-11-07-003` (five script and gate frictions of one finalize), `004` → `2026-12-11-07-004` (`create-pr`
    drops the outline's PR split). **Folded** (dedup, no surface: lessons, not specs) — `005` into `2026-12-06-19-008`
    (the inventory gap, third recurrence: `.svelte`, `.properties`, scenario JSON, `.claude`), `006` into
    `2026-12-06-22-009` (keyless dispatch-boundary rows, 25 now, plus the `blocked_user_review` label). The four
    plan-marshall lessons are filed with `--allow-foreign-store`, as before.
- 2026-12-11 — **`cleanup` pass over the spec corpus** (HEAD `551779d`): 15 rows and 15 specs reconcile both ways; the
  three running rows (PLAN-09, PLAN-11, PLAN-15) are enumerated and excluded from re-scoping. **Re-grounding:** one
  read-only leaf corroborated the 71 claim labels of the twelve staged specs at HEAD (its headline said 73 and its
  totals 52/4/17; its per-plan rows sum to 71 and my own tally is **54 corroborated, 4 contradicted, 13 unverifiable**);
  the orchestrator re-read the four contradictions and persisted all 71 through `corpus set-verdict` (producer
  `ui-extensibility/cleanup`; the corpus now holds 72 verdicts, 0 blocking, 0 stale). **The four contradictions, each
  absorbed in the spec (`rescoped: yes`):** PLAN-03 hypothesis 8 (no module setting for deadlines, channels or the ISMS
  scale; AUN-IR-2 makes deadlines workflow data of a read-only delivered category); PLAN-06 hypothesis 3 (the mock's
  Java holds none of the literals, only `ReportsLensTest` does); PLAN-07 hypothesis 2 and its surface line (the
  first-login view is `views/WelcomeView.svelte`, which does not use `MembershipsEditor`; `views/access/` holds only
  the login views; the surface line now names `WelcomeView.svelte` and `welcome.test.ts`); PLAN-12 hypothesis 2
  (PLAN-01 added a fourth window key listener, `AppShell.svelte:78`, and `Dialog.svelte` and `Combobox.svelte` handle
  keys on their elements). The thirteen unverifiable claims depend on plans not landed (PLAN-02, -05, -06, -14, -15,
  -18, libraries PLAN-19 and PLAN-20) or on external sources (owaspsamm.org, the GitHub API). **Declared surfaces:** all
  15 are `declarative` (`indeterminate_count` 0); every declared `rewrite` or `append` path exists at HEAD except the
  twelve files the plans create; the one understatement found is PLAN-07's `views/access/`. **Done-when lint:** 0
  findings over 15 specs. **Skills declarations:** 12 of 12 declared, all emit-allowed. **Duplication:** no
  supersession; the cross-check's three `source_origin_matches` are each running plan matching its own spec, and its 476
  file overlaps are shared documents among plans already ordered by `Depends on`. **Distribution:** no fold proposed
  (default profile: the operator's word applies one). **Archive drain:** refused, as always (no epic-wide quiescence
  signal). **Restart:** `not_ready` on `running_plans` (PLAN-09, PLAN-11, PLAN-15); the other signals ready once the
  worktree is committed.
- 2026-12-11 — **`handle-open` at threshold 70** (per-run argument; the knob is 90): 12 open items (2 defects, 10
  watches), no open operator question. **Decided (1):** the landing-facts defect, confidence 86 — PLAN-04's and PLAN-10's
  entries merged into one, follow-up named and filed as the plan-marshall lesson `2026-12-11-12-001` (`emit-landing`
  never sources the three review counts; `review-gate` computes them), no plan staged; the entry stays open. **Not
  decided, owner or operator choice:** the mock route for `local`, `no-rights` and three more scenarios (confidence 66 in
  the recommended proposal, capped because no specification says what a real server answers for a local account), the
  account link's name and `aria-current` mark, and the `personName` pseudonym fallback. **Armed, nothing to decide now**
  (trigger named in each entry): the library's contract (R1 to R5), R6 and R7, the German translation's quality, the
  review-bot capacity rule, the Combobox multiple mode for PLAN-07 and PLAN-08, the sweeps on `main`, and the save key
  for PLAN-12.
  - **Answered in the same run:** the mock route item, operator, proposal 1 (add the route to the mock scenarios with a
    signed-in user, plus the scenario-coverage test; no specification row). The operator then asked for such items to go
    into plans already working in the area, and for a collector plan only if needed: see the next entry.

- 2026-12-11 — **Open items routed into existing plans** (operator: "why not adding to an existing plan working in that
  area? ... if necessary create a follow-up plan for collecting multiple open items"). Rule applied: a staged spec is
  edited in place (Expected Surface lines added and read back through `corpus surfaces`, `indeterminate_count` 0,
  Done-when lint 0); a running plan's spec is never edited, so it gets a `finding` in its mailbox; a collector plan only
  for what fits nowhere — **none was needed**. **PLAN-07** (staged, owns `ProfileView`, the prefilled persons and
  `PersonPicker`): the mock's `GET /api/v1/directory/me` in every scenario with a signed-in user plus a scenario-list
  test (deliverables 1 and 4); the failed-again read announced, the unbound entry, one name for "profile" and "entry"
  (deliverable 2); `personName` no longer falls back to the pseudonym (deliverable 3); one Done-when bullet; seven surface
  lines. No deliverable was added, so PLAN-07 stays at five and the scope guard is not triggered. **PLAN-12** (staged,
  the keyboard registry): the save-key predicate once in the registry and key-against-code decided (deliverable 2); the
  keyboard test gaps of PLAN-01's landing and the layout hand-over test of PLAN-13's (deliverable 5). **PLAN-11**
  (running): the account link's hover text, current mark and name-against-label as a finding in its mailbox.
  **PLAN-15** (running, rewrites `doc/concepts/web-app.adoc`): the stale "user menu" alt text, as a finding in its
  mailbox. **Left in the landing records, not routed:** the info-level minors of PLAN-01 and PLAN-04 (an orphan draft
  after discard, a native `disabled` act that cannot take focus, the `a11y.js` wait). **Process finding:** `queue
  --transition running` does not stamp `plan_marshall_plan_id`, and `inbox write --target-plan` accepts only that id
  (not `PLAN-NN`), so a first write fell through to the epic queue and had to be archived; both running rows are now
  stamped (lesson `2026-12-11-13-001`).
- 2026-12-11 — **PLAN-09 landed** (`plan-09-risk-draft-for-every-origin`, PR #141 merged as `dd2c0b3`; the landing
  message carries `pr=#139`, the closed predecessor): see `landings/PLAN-09.md` for the reconciliation. Inbox drain of
  the plan's ten messages (`plan-09-risk-draft-for-every-origin-001` to `-010`).
  - **PLAN-09's nine candidate lessons** (`-001` to `-009`), each checked against the lessons store first (46
    lessons): **promoted** — `002` → `2026-12-11-17-002` (`review_completeness` ends in a bare traceback), `003` →
    `2026-12-11-17-003` (a build timeout is not a verdict; one log line per poll), `004` → `2026-12-11-17-004` (an
    invocation-error build row stays in the verdict tie), `005` → `2026-12-11-17-005` (step docs miss the accepted call
    forms), `006` → `2026-12-11-17-001` (twin mock handlers derive their inputs from schema and app), `008` →
    `2026-12-11-17-006` (duplicate dispatch-boundary rows, none for finalize). **Folded** (dedup, no surface: lessons,
    not specs) — `001` into `2026-12-11-07-002` (participation credit against the merged-head rule, second, and the
    `re-review` refusal `review_on_record_done`); `007` into `2026-12-06-19-010` (the ~180 s foreground window, now with
    the tier-decision remedy); `009` into `2026-12-06-19-008` (the inventory gap, fifth: scenario JSON, views, TS).
    **Discarded** — none. The five plan-marshall lessons are filed with `--allow-foreign-store`, as before.
  - **Proactive emit, same session** (parallelization scope 3, in flight 2 — PLAN-11 and PLAN-15 — so one slot free):
    the one staged plan that passes all four admission tests is PLAN-12 (dependency PLAN-01 shipped; 0 blocking
    verdicts; skills declared, `emit_allowed`; surface declarative). Its weighted overlap with the running PLAN-11 is
    12.0 (design skill, `visual-design.adoc`, `web-app.adoc`, `web-app/README.adoc`, `components.test.ts`,
    `shell.test.ts`, `DueView.svelte`, `due.test.ts`, `AssessmentSheet.svelte`, `sheets.test.ts`, the two message files)
    and with PLAN-15 1.0. **Overlap prompt answered by the operator: hold PLAN-12 back until PLAN-11 lands.** Nothing
    emitted. The `emit-state` verdict `outstanding_emit: true` for PLAN-12 is the prose of the 2026-12-11T09:09 line
    ("PLAN-12 is also admitted and waits"), which the `emit-record:` reader takes for an emit; PLAN-12 was never emitted.
    Every other staged plan is blocked: PLAN-02 (depends on PLAN-15 at running, PLAN-18 at staged), PLAN-14 and PLAN-18
    (PLAN-15 at running), PLAN-16 (PLAN-03 at staged); PLAN-03, -05, -06, -07, -08, -17 and -19 read `dependency
    declaration unreadable` (Open Defect above), and each waits on a plan that has not landed anyway.
- 2026-12-11 — **PLAN-15 landed** (`plan-15-code-structure-and-names`, PR #135 merged as `233aea2`; the landing message
  `plan-15-code-structure-and-names-009.md` arrived while the PLAN-09 pass was running and was drained in a second pass):
  see `landings/PLAN-15.md`. Documents plan (ADR-0007, `terms.adoc`, AUN-GEN-1 and AUN-GEN-7, AUN-CONF-4 and AUN-CONF-5,
  the inventory), 40 files, six review rounds. The three-layer read (one level-3 leaf, points re-read) found no blocker
  and three majors:
  - **The premise "documents only" was false** (layer 1): `ConfigurationAdminTest.shouldBeTheBlockOfTheRegister`
    compares the `rest-api.adoc` schema block with the mock's schema file, so the review fix that added the member `off`
    changed 19 mock fixtures, `CategoryOverview.svelte` and its test. The spec is terminal; the correction is lesson
    `2026-12-11-19-003`. The five claim labels are persisted `corroborated`.
  - **The inventory is not complete** (layer 2, Done-when (d)): the repository aliases fixed in the web app
    (`SAMM_REPOSITORY`, `THREAT_REPOSITORY`, `DOCUMENTS_REPOSITORY`, `REGISTER_REPOSITORY`, `isms-incidents-${year}`)
    are structure held in code and are neither listed nor marked `unplanned`.
  - **A stale rule survives** (layer 3): `09-categories.adoc:21-23` and `10-operations.adoc:276-279` still describe the
    interim writer that ADR-0007 makes permanent. Reported to the operator in the same turn; Open Defect.
  - Surface: 14 declared paths, all touched, plus 26 undeclared (five pages swept for the new rules, the web-app view and
    its test, 19 fixtures); spec count "5 of 5" against four deliverables is the lane's.
  - **Merge:** the merged head `b52494b` was never reviewed by CodeRabbit (the owner decided to merge): the third
    operator exception after #133 and #141. The provider's `review-gate` read after the merge: 0 threads, **3 review-body
    findings, 0 handled** (`merge_allowed: false`, `body_findings_undisposed`), where the lane recorded `unknown`; Sonar 0
    and the gate `OK`. Their content was not read (third-party text).
  - **PLAN-15's eight candidate lessons**, each checked against the lessons store first (53 lessons): **promoted** —
    `002` → `2026-12-11-19-001` (type mixed-optional fixtures; svelte-check at task level), `003` →
    `2026-12-11-19-002` (a project-wide rule needs a sweep deliverable), `005` → `2026-12-11-19-003` (check a
    documents-only outline against the tests that read the pages). **Folded** (recurrences, no surface) — `001` into
    `2026-12-06-19-004` (scope-creep check, third), `004` into `2026-12-11-17-005`, `2026-12-06-22-003` and
    `2026-12-10-15-004` (the 17 `script_failure` lines read at the source: 13 invented or misplaced verbs and flags, 2
    `malformed_bot_flag`, 2 ledger refusals), `006` into `2026-12-06-19-011` (the commit step must write the ledger row),
    `007` into `2026-12-06-22-001` (the pre-push tie needs test-compile and module tests beyond `verify -Ppre-commit`),
    `008` into `2026-12-11-07-001` (the review quota, third waiver). **Discarded** — none.
  - **Slots after PLAN-15:** only PLAN-11 is running (R=1, two slots free). PLAN-14 and PLAN-18 lose their dependency
    on PLAN-15; PLAN-02 still waits on PLAN-18. The emit decision of the entry above ("hold PLAN-12") stands.
- 2026-12-13 — **(ak) Standing rule for leftovers** (operator; replaces the earlier leftover rule and the cap-5 part of
  the plan-size rule for leftover additions). A leftover is a major, a false claim or a cannot-fail test that a landing
  analysis, an issue gather or a review leaves without an owner. Where it goes, in this order:
  1. **An existing STAGED plan that works on a similar location** (same files, package or concern; read the declared
     surfaces with `corpus surfaces`). For such an addition the receiving plan may grow to **8 deliverables**. A plan
     staged from scratch keeps the normal cap of 5.
  2. **If no staged plan fits: ONE specialised leftover plan**, meant to take later incoming issues too, and kept
     filling. Never a new plan per finding, never one set of issues spread over several fresh plans.
  
  Why: the hard limit is the review bot's, and it counts plans (pull requests) per hour, not the size of a plan. Fewer,
  fuller plans.
  How it is applied: at every `analyze` and every "gather the open issues" request, search the staged plans first,
  extend the best fit (Expected Surface, deliverable, Provenance line) with `corpus append-deliverable`, re-run
  `corpus cross-check` (a wider surface can start to collide with a running plan), log it, and tell the operator where
  each item went. Never ask "who owns it". Only a STAGED plan can be extended: a launched or running plan keeps its
  size and gets a mailbox finding instead; use the next fitting staged plan or the shared leftover plan. Still valid:
  only majors, false claims and cannot-fail tests become deliverables; minors and infos stay in the landing record; a
  design decision (what an invariant should mean) is asked at the plan's outline, with the item already placed in the
  plan. Spec prose never carries the words "depends on" outside the `- Depends on:` bullet (the dependency parser reads
  them as a stray declaration and marks the spec unreadable).
  - [keep: standing_rule — read at every analyze and every gather of open issues]
- 2026-12-13 — **PLAN-12 landed; analyzed the same day** (landings/PLAN-12.md). PLAN-12 shipped as #150 (`ab45d15`, 52 files),
  read on three layers by one read-only leaf, the major and the two false claims re-read at their lines: **one major**
  (the registry drops the completing digit of the sequence G then 1 to 4 while the focus is in the practice sheet, because the
  sheet answers the digit first and `shadowed()` then drops the sequence: the key changes an answer instead of going to the
  lens) and **two false claims** (the README row and the Tooltip comment say a dialog's opening gives no keyboard focus, but a
  dialog opened by a key does; the design page lists Alt with all arrow keys, the reserved set has three Alt keys). **Placed
  under decision (ak):** no staged plan claims the keyboard surface, so all three went into **PLAN-20**, deliverables 3 and 4
  (4 deliverables; PLAN-20 was staged from scratch and keeps the cap of 5). The Escape defect is **narrowed, not closed**
  (Open Defects). The save-key watch is closed. The producer gap recurs (eighth landing). **Lessons:** the three of the
  retrospective (`plan-12-keyboard-shortcuts-013` to `-015`, all plan-marshall's) join the three of PLAN-18 in `inbox/`, held:
  six lessons wait for the operator's route. The leaves' 180-second Bash bound, which PLAN-12's retrospective names as its largest cost driver, is the subject of `-013`.
  **Operator word, same day:** "land and emit next"; **emitted PLAN-02 and PLAN-14** before this landing arrived (the overlap of PLAN-14
  with PLAN-12 is gone with PLAN-12's landing; the overlap of PLAN-02 and PLAN-14 on `category-samm.adoc` and `rest-api.adoc`
  was accepted by the operator).
- 2026-12-13 — **PLAN-18 landed; the inbox drained (34 messages)** (analyze, inbox scan; landings/PLAN-18.md). **PLAN-18**
  shipped as #149 (`c0cf02f`, ADR-0008 and ten amended pages; the merged head `d8b8a83` was not reviewed by CodeRabbit,
  the operator's ruling of 2026-12-13). The three-layer read (one leaf; the points re-read) found no blocker, **one
  layer-2 major** (the per-year open question is still listed on three use-case pages) and **two layer-3 majors** (the
  catalogs repository's remote cannot change, the erasure and history statements contradict the rotation default); a
  third major of the leaf (no requirement states the per-element filter) is a disclosed deferral to the later epic's
  rights plan and is recorded as a minor. **Leftovers placed under decision (ak):** the two layer-3 majors and the three
  false claims go into PLAN-02 (deliverable 5) and PLAN-03 (deliverable 4); the layer-2 major and the earlier
  interim-writer major go into PLAN-17 (deliverable 5); ADR-0007's inventory defect is closed (ADR-0008 answers it);
  **PLAN-20** is staged as the standing leftover plan (WS-09) for the two items that fitted no staged plan: a shell test
  that cannot fail and the disagreeing end-to-end test counts. PLAN-02, PLAN-03 and PLAN-17 stay within the 8 of an
  addition (5, 4 and 5 deliverables). The three design questions (what an erasure promises, what a changed remote means,
  the per-table wording) are asked at the outline of the plan that carries them. **The 17 findings of the closed epic
  `quality-improvements`** (its stream-end marker read; the epic closed on the operator's word of 2026-12-13): absorbed
  as `observed` Watches carrying its own dispositions, one entry each, with 11 claims re-read at `c0cf02f` by one leaf
  (the orchestrator re-read the two that became deliverables): **corroborated** C2 (UA-110), C3 (the shell test), C6, C8,
  C9, C10, C11, **corrected** C1 (4 tables on the configuration page, not 8) and C7 (the counts), **contradicted** C4 and
  C5 (the Chip guard works; the port comment is current); none of the others is a major, a false claim or a cannot-fail
  test, so they stay Watches. The producer gap of the landing facts recurs (entry 'PLAN-04's landing facts incomplete':
  seventh landing, and five carried over). **Lessons:** 15 candidate lessons dispositioned by one drafting leaf
  (proposals adjudicated here): 3 messages promoted as 2 lessons (`2026-12-13-19-001` the e2e no-writes helper from
  `plan-12-…-004`, `2026-12-13-19-002` the shortcut hint and 'mounted is not active' from `-007` and `-008`), 7 folded as
  recurrences into `2026-12-06-19-008`, `2026-12-06-19-004` (two), `2026-12-11-07-002`, `2026-12-11-17-005` (two) and
  `2026-12-12-16-001`, 2 discarded (`-002`, whose fix ships with the open #150, and `-010`, a placeholder without a
  failure), and **3 held**: the plan-marshall lessons of PLAN-18 (`-001` a fix loop that adds a rule per round,
  `-002` head-bound records stale after inline rounds, `-003` `fetch_findings` misses a bot's follow-up in a thread) were
  refused by the `wrong_store` guard and are not filed anywhere until the operator names the route. PLAN-12 is still open
  (#150): its 12 lessons were drained as candidate messages, its landing is still owed.
- 2026-12-14 — **PLAN-02 landed; analyzed** (analyze, inbox scan; landings/PLAN-02.md). **PLAN-02** shipped as #154 (`f1013f4`, 21
  files, documents only, 5 of 5 deliverables). The merge followed the operator's ruling that one `coderabbit` review on record is
  enough: the final head `e5f21ed` was not reviewed (quota), and the provider reads 1 review-body finding, 0 handled,
  `merge_allowed: false`; its text was not read (the operator's word is needed). The three-layer read (one leaf, 70 tool uses; the
  points re-read at `f1013f4`) found no blocker, no layer-1 defect (the spec premise "AUN-DP-3 says pseudonym and date only" was
  the stale side; the landing followed the library's GDR-DIR-6), two layer-2 minors and **two layer-3 majors**: the `data-classes`
  of a service are still free strings in the register and in two mock files against AUN-DIR-5, and three incident vocabularies the
  concept closed (owner answers of 2026-12-14) are still provisional or open in the register and in the incident concept. **Placed
  under decision (ak):** the first major into **PLAN-05** (deliverable 6; the plan already rewrites `rest-api.adoc` and the mock
  files), the second into **PLAN-19** (deliverable 5; the plan already rewrites both pages), and the false citations (two rule
  numbers in four code comments after the renumbering of AUN-WEB-4's table, one tag-catalog definition in `terms.adoc`, one
  misattributed library source in the concept) into **PLAN-20** (deliverable 5; PLAN-20 is full at 5). PLAN-05 and PLAN-19 stay
  within the 8 of an addition. The leaf's conformance row "a concept page states not-yet-built behaviour with *must*" cited
  `AGENTS.md`, which carries no such rule (searched): recorded as an unverified lead. **Found and fixed here:** PLAN-05's
  re-grounding note of 2026-12-13 carried the words "depends on" in prose, so `corpus dependencies` read its declaration as
  unreadable; reworded ("waits for library R7"). **Lessons:** 13 candidate lessons dispositioned (one orchestrator reading, no
  leaf): 2 filed as `2026-12-14-11-001` (from `-004`, a schema block of `rest-api.adoc` is web-mock test input) and
  `2026-12-14-11-002` (from `-006`, with `-005` folded in, the restatement sweep); `-013` is the review-policy question (Open
  Defects, a decision for the operator); the other nine are plan-marshall's and held with the six earlier ones (15 now).
  The 14th message (the landing) is reconciled, archived and `archive-plan` moved the pair. The producer gap recurs (ninth landing).
  **Operator word, same day:** "analyze, land and emit". **Landed** as #157 (`fa8acc5`, 26 paths; main also carried #156, a message
  from the ingestion session `data-contracts-ingestion-2026-12-14`, drained the same turn: one defect into PLAN-03 deliverable 5, ten
  proposals kept as a Watch). **Emitted PLAN-03 and PLAN-20** (3 slots, PLAN-14 running): the operator accepted PLAN-03's 3.0 overlap
  with PLAN-14 and held PLAN-05 back (24-file overlap with PLAN-14: client, types, register, messages, mock data); PLAN-05 is emitted
  after PLAN-14 lands. Neither emitted plan is recorded `launched` until the operator confirms a launch.

- 2026-12-14 — **handle-open** (operator word: "distribute the open issues according to the standing instructions"; threshold 90 from the knob). Inventory: 7 open defects, 30 watches, 6 open operator questions (43 items); one read-only analysis leaf over all of them, every load-bearing point of the items decided below re-read inline at `c5a2e85`. **Decided:** (1) the stale "user menu" (Open Defect) is a false claim in three places, not one, and is placed under (ak) into **PLAN-03** deliverable 6 (PLAN-03 is emitted, not launched; 6 deliverables); (2) PLAN-09's first minor, the web-mock README contradiction about a blank `origin`, is a false claim and is placed into **PLAN-19** deliverable 6 (PLAN-19 6 deliverables; the README sentence at `:2660` is the wrong one, `RiskDraft.java:30` and `README.adoc:2294` agree); (3) the `corpus dependencies` reader defect no longer shows here (0 indeterminate, 0 unreadable after the re-run), the entry stays as the pointer to plan-marshall's lesson; (4) the save-key watch is retired on a positive account (#150, `SAVE_KEY` at `shortcuts.ts:175`). **Not decided here:** the red sweeps on `main` (Watch "The sweeps on `main` after #133"): six consecutive red runs since `fe2d086`; the four failing sweep tests have no owner and no staged plan has their surface, so the item goes to the operator (its placement is below the threshold). Stale ledger lines noted by the leaf and left to the next condense: the producer gap's "states no source", the account link's partial, "no staged plan claims `TableField.svelte`" (PLAN-20 lists it for comments), and the line numbers of the REACH_IN scan.

- 2026-12-14 — **handle-open, second pass at threshold 70** (operator word: "set the confidence level and the knob to 70% and revisit all open questions"; `orchestrator.decision_confidence_threshold` set from 90 to 70 in `.plan/marshal.json`, uncommitted: a repository file, the operator's call to commit). The red sweeps: the operator started `/e2e-sweep-findings` in a separate window (proposal 1). **Decided at 70 (each claim re-read in this run):** already placed and still stated by the spec, no further action (the interim writer rule in PLAN-17 d5, the Escape statements in PLAN-20 d4, `directory/me` and `personName` in PLAN-07, the configuration-format defect in PLAN-03 d5); kept armed with the claim re-read (the Combobox key, PLAN-11's titles, UA-110, the Owner-role picker, `land-pr.sh`, the shell tests); corrected in place (the account link's partial, the default job's `continue-on-error` as no evidence of flakiness, `TableField.svelte` on PLAN-20's surface, the REACH_IN line). The remainder is presented one per turn: the review policy against rule 6 first.

- 2026-12-14 — **Review policy decided (operator, handle-open proposal 1):** rule 6 of `AGENTS.md` is relaxed to one `coderabbit` review on the pull request and no unresolved thread, and `re_review_on_branch_cleanup` is set to `false`, so a run no longer waits for a re-review of a changed head. Follow-up named: the operator's chore pull request (`AGENTS.md` rule 6, `.plan/marshal.json`); the orchestrator edits neither, and the Open Defect stays armed until it merges. The "merged-head rule" Watch (review-bot capacity) loses its second arming condition with it.

- 2026-12-14 — **The 15 held lessons routed (operator, handle-open proposal 1):** each body was staged with a source line and written to the plan-marshall `lessons-routing` inbox through `inbox write` (sender `ui-extensibility`, `-003` to `-017`; `-001` and `-002` were an earlier routing); the 15 originals are archived in `inbox/archive/`. The delivery is committed on the plan-marshall ledger worktree only (`521018c41`); landing it there is that repository's cycle, not this epic's. Follow-up named: none for this epic; the lessons are plan-marshall's to disposition. The producer-gap Open Defect still counts recurrences, and its lesson `2026-12-11-12-001` is one of those routed.

- 2026-12-14 — **Review-body findings read (operator, handle-open proposal 1):** the five counted findings of #135 (3), #149 (1) and #154 (1) were extracted by the read-only reader (11 candidates: the latest review body of each PR holds none, the counted ones sit in earlier bodies), validated by `validate_struct` and triaged at `main`. 8 closed by later text, 3 minors not shown closed (no leftover under (ak)); detail in the Open Defect. Follow-up named: none; the three minors stay in the landing records, and the `review-gate` `body_findings_undisposed` of the three PRs is a provider-side count that only a disposition posted by a plan lifecycle clears.

- 2026-12-14 — **Key-opened dialog and the close act's tooltip (operator, handle-open proposal 1):** keep the behaviour, fix the statements. A dialog opened by a key keeps the tooltip on its first focus; the first Escape dismisses the tooltip and the second closes the dialog (`keyboard.spec.js:32-41`, `Tooltip.svelte:305-308`). Follow-up named: PLAN-20 deliverable 4 (`web-app/README.adoc:210`, `Tooltip.svelte:63-66`); no behaviour-change plan is staged.

- 2026-12-14 — **PLAN-21 staged: a collection plan for proposals (operator word at `handle-open`: "make it a separate plan that acts as collections for other findings as well").** The operator declined to fold the ten configuration-format proposals into PLAN-03 (already 6 deliverables) and asked for one separate plan that also collects other findings. Cut: **WS-10 proposals** (charter `workstreams/WS-10-proposals.md`, registered in the header) and **PLAN-21** (`plans/PLAN-21-proposals.md`, row staged, lane plan-marshall). It is the sibling of PLAN-20: PLAN-20 takes defects under (ak), PLAN-21 takes proposals, so a proposal never goes to PLAN-20 (the ingestion message's remark that unplaced items go to PLAN-20 stays a misreading). Five deliverables, documents only, grouping C1 and C2; C8 and C9; C3, C6 and C7; C5; C4. C10 is not carried: it is PLAN-14's deliverable 3 and a mailbox finding on the operator's word. Every choice inside a proposal (a page section or an ADR, recommended or required, the format of the version) is asked of the owner at PLAN-21's outline. Sequencing: `Depends on: PLAN-03, PLAN-17`, because the plan extends the configuration, category and REST pages those two settle; `corpus dependencies` reads the declaration as parsed and blocked on both. Checks: `corpus enumerate` 0 rows without spec and 0 specs without row, `lint-done-whens` 0 findings, `spec-skills` `emit_allowed: true`, surface declarative with 6 entries, cross-check against running PLAN-14 2.0 (prompt required when it becomes emittable). Rule going on: a proposal (not a defect) that an analysis, an issue gather or the operator raises is appended to PLAN-21 while it is staged, up to 8; once it is launched the next proposal waits for a successor. Noted in passing: PLAN-03 deliverable 5 cites `configuration.adoc:129-136`, and at the head the sentence is at `:146` (the lines moved with #155); the spec's own re-read at the outline covers it, no edit here.
- 2026-12-14 — **Per-table 'Add row' wording placed in PLAN-21 (operator word "1" at `handle-open`).** Re-read: `TableField.svelte:132-156` passes neither `addLabel` nor `rowName` to `DataTable`; `DataTable.svelte:216-218` falls back to `form.table.add` ('Add row'). Three pages state the present rule as design, "every table has the same *Add row* act": `web-app.adoc:533`, `visual-design.adoc:934`, `rest-api.adoc:8644` (also `screenshot-critique.adoc:148,191`, a record, not a rule). So the item is a design question first and a view change second. Appended to **PLAN-21** as deliverable 6 (now 6 of 8; documents only; surface `web-app.adoc`, `visual-design.adoc` [append], `rest-api.adoc` already declared); `corpus lint-done-whens` 0 findings; `cross-check` shared with running PLAN-14 is `rest-api.adoc` (and `configuration.adoc`), prompt required when PLAN-21 becomes emittable. The wording is the operator's and is asked at PLAN-21's outline; a name per table changes `TableField.svelte`, two message files, `table.test.ts` and about 27 e2e lines, and is staged as a plan only on the operator's word. Follow-up named: PLAN-21 outline.
- 2026-12-14 — **PLAN-14 landed and analysed (inbox scan, message `plan-14-samm-model-in-german-018.md`, #155 `474f628`, the operator's word "analyze landed").** Row `shipped`, `pr` 155, `landing` stamped, pair archived. Landing `landings/PLAN-14.md`: one read-only leaf (54 tool uses, wrote nothing); the orchestrator re-read the spec lines 56-61 and 153-154, the base `samm/store.ts:14-21`, `configuration.adoc:272-280`, `ADR-0007` rows 300-311, `DueView.svelte:187-195, 282-284`, `store.test.ts:50-67` and the absence of `GridCell` from `visual-design.adoc`. **No blocker; three majors, none placed under (ak):** L1-1 (the spec contradicts itself on who builds the refusal) and L1-2 (a premise that was vacuous at the base) are spec points of a shipped plan, this record only; L2-1 (the refusal of a language with no variant is not built) has an owner, the configuration-format implementation plan cut from PLAN-03, and the pages state the gap truthfully, so it is a Watch, not a deliverable. Minors kept in the record: `GridCell` is absent from the closed-vocabulary section of `visual-design.adoc`, `DueView` marks no `lang` on a title that may carry a model name, the stale ADR-0007 row, the partial `lang` test coverage. Lessons: nine project-local ones promoted (`2026-12-14-19-001` to `-009`; the two documentation ones under the colon-free component `audit-notary-doc-development` because the `wrong_store` guard refuses `audit-notary:doc-development`, never bypassed); eight are plan-marshall components' and are HELD for the operator's route (`plan-14-samm-model-in-german-001`, `-002`, `-003`, `-013` to `-017`). The landing is `complete: false` (the tenth of the producer gap). Review: the merged head had no CodeRabbit review (the operator's waiver, then the policy of the same day); the provider reads 0 threads and 0 body findings. Follow-up named: none new; PLAN-19 and PLAN-05 are emittable.

- 2026-12-14 — **PLAN-15's missing label key placed in PLAN-17 (operator word "1" at `handle-open`).** Re-read: `messages_en.properties:2338-2341` and `messages_de.properties:2337-2340` hold the keys `categories`, `.help`, `.id` and `.exclude-kinds` of `category.configuration.audit-notary.field.categories` and no `.off`; `forms/texts.ts:4` shows a property without a key by its raw name. PLAN-17 moves the category switches into its own view (they are rows of the `categories` list in the schema form of `/settings/configuration`), so the label belongs with it. Appended as deliverable 6 of PLAN-17 (6 of 8): the key in both languages and a test that every property of the schema of `audit-notary.yaml` has a label in both. `lint-done-whens` 0 findings. `corpus append-deliverable` reports `overlap_prompt_required: true` (7.0 shared against the running plans, through the two message files and `rest-api.adoc`): it matters at PLAN-17's emit, not now, because PLAN-17 waits for PLAN-03 and PLAN-16. The three wording points of the same Watch (path scope of an administrator's commit, "written completely", the bare word *category*) stay with PLAN-02 and PLAN-03, which rewrite those pages.

- 2026-12-14 — **PLAN-14's owner decisions answered (operator word "1" at `handle-open`: confirm the key and the rule, drop the screenshots).** Re-read in the body of #155: (1) the key is `content-language` and its default is `en`: confirmed, no rename; (2) the rule in `category-samm.adoc` that a model version with no variant in the content language shows its official original: confirmed; (3) the eight screenshots in the plan's scratch worktree are not committed and not attached (the PR is merged). Consequence for the open major of the landing (L2-1): the fallback is the rule for a model version without a variant, and the refusal of a configured language that no model version supports stays a separate rule, owned by the configuration-format implementation plan cut from PLAN-03 (not staged); the Watch on the key's validation is unchanged. The doubtful German translations ("anlassbezogen" for ad-hoc, "Datenschutz", the English terms kept inside German sentences) are not answered and stay with the operator.

- 2026-12-14 — **Proposal C10 (the limit of each presence check) placed in PLAN-21 (`handle-open`, decided by the orchestrator at 85, above the threshold 70, under the standing rule for proposals).** The plan C10 named, PLAN-14, has shipped (#155), so the mailbox finding it waited for has no recipient. Re-read this run: "both languages hold the same keys" is at `web-app.adoc:529` (the message cites :530), `MESSAGES_MISSING` at `rest-api.adoc:5726`, `FILE_NOT_FOUND` for `web.information-text` at `rest-api.adoc:6303`, the information text at `directory.adoc:56`. A design proposal that is not a defect goes to PLAN-21: deliverable 7 (7 of 8), documents only, `web-app.adoc` and `rest-api.adoc` (both already declared); `lint-done-whens` 0 findings; the wording of the three sentences is asked at PLAN-21's outline. `overlap_prompt_required: true` is reported against the running plans through the two pages and matters at PLAN-21's emit, which follows PLAN-03 and PLAN-17.

- 2026-12-14 — **The library's keyword name: a finding to running PLAN-05 (operator word "1" at `handle-open`).** Read at `origin/main` of `git-document-repository`: its PLAN-18, PLAN-22 and PLAN-03 are archived; PLAN-19 (R2 to R5), PLAN-20 (R1), PLAN-23 and PLAN-24 (R6, R7) are staged, so the Watches on the library's contract and on R6 and R7 stay armed and the REST rows stay `PROVISIONAL`. The library's epic records that PLAN-20 asks its owner for the keyword name and that the reply to this epic was not sent; this epic writes `x-catalog` (`choices-and-catalogs.adoc:30,130,282`). PLAN-05's spec carries no step for the re-check the Watch asked for at its outline, so a mailbox finding went to `plan-05-declared-catalogs` (`inbox/to/plan-05-declared-catalogs/ui-extensibility-001.md`): keep `x-catalog` as the working name, mark the places that depend on the answer, and name the open point in the landing. Bookkeeping found on the way: the three running rows had no `plan_marshall_plan_id`, so the first write routed to the epic queue (`target_not_in_queue`); the ids `plan-03-content-structure-concept`, `plan-05-declared-catalogs` and `plan-20-leftovers` are stamped and the stray queued copy is archived.
- 2026-12-15 — **The validation of `content-language`: a finding to running PLAN-03 (operator word "1" at `handle-open`).** Re-read at `c667312`: `configuration.adoc:277-278` says the rule is not built, the only guard is the static enum `["en", "de"]` (`rest-api.adoc:6122-6126`), and no staged or running spec names the rule. The owner, the configuration-format implementation plan, is cut by PLAN-03 and is not staged. Delivered to `inbox/to/plan-03-content-structure-concept/ui-extensibility-001.md` (target running): the refusal of a configured language that no model version supports is a named line of the "Implementation order" section, with the two pages that say "not built yet" as the pages that plan updates. Whether the static enum stays is left to the concept and named in the finding as not decided here. Follow-up named: PLAN-03's landing must show the line; the orchestrator stages the implementation plans from it. The no-variant fallback (confirmed 2026-12-14) is a separate rule and is not merged with this one.
- 2026-12-15 — **PLAN-05 and PLAN-03 landed and analysed (operator word "yes: analyze, land and emit").** PLAN-05 (#166, `4e04703`): row `shipped`, one major (the catalog picker offers no description, icon or colour per option, so "7 of 7" is false for deliverable 3) placed in PLAN-07 deliverable 6, three register statements that disagree with the mock profiles in PLAN-07 deliverable 7 (PLAN-07 is 7 of 8); the e2e test counts of `web-e2e/README.adoc` stay PLAN-20 deliverable 2 (a running plan: no message without the operator's word); the owed screenshot critique of the Catalogs lens is a Watch. (landings/PLAN-05.md) PLAN-03 (#164, `0b9abf43`, 25 files, documents only): row `shipped`; no blocker; majors: the vocabulary clause of deliverable 4 is only partly applied, the `content-language` finding of the same day is not carried into the Implementation Order (it arrived 11 minutes after the merge) and the pages contradict each other on the rule, and the Validation paragraph does not hold every refusal the pages promise. **Placed under (ak):** both in **PLAN-17, deliverables 7 and 8** (documents only, shares `rest-api.adoc` and `09-categories.adoc`; the rule's choice is asked at PLAN-17's outline); PLAN-17 is 8 of 8, FULL. Owner checks owed, kept in the landing record: ADR-0007's "Corrected" note against the no-reword rule and ADR-0009's "amends neither", the three-entry limit of `administer-categories`, the "owner answered 2026-12-14" attributions of the concept, and an unsourced SVG sentence. Lessons: PLAN-05 21 messages and PLAN-03 9 messages dispositioned (5 promoted as `2026-12-15-07-001` to `-004` and `2026-12-15-08-001`; 11 discarded; 3 folded into Watches and the rule 6 defect; 11 held for the operator's route to plan-marshall: PLAN-05 003, 015 to 020, PLAN-03 002, 003, 004, 009). Follow-up named: PLAN-07 deliverables 6 and 7, PLAN-17 deliverables 7 and 8, the Watch on the screenshot critique, and the operator's route of the held lessons. Two new design proposals now wait for a successor of PLAN-21, which is FULL.
- 2026-12-15 — **PLAN-20 landed and analysed (operator word "both are running. Analyze landen (20)").** #165, `2702a757`, 14 files, 5 of 5 delivered; the row read `running` for 14 hours after the merge. Corroborated: `review-gate` 0 threads, 0 findings; Sonar `unknown` (ran before #167). Three-layer read by one leaf, re-read at `2702a757`: no blocker, no major; minors: two rule sentences (`visual-design.adoc:857-859`, `web-app.adoc:819-820`) still say the topmost scope handles every key without the exception the code now has for a key that completes a sequence (`shortcuts.ts:598,611`), the dated test listing is older than main (honestly dated), the sequence test uses a synthetic sheet scope. **Placed under (ak):** the two false sentences in **PLAN-07 deliverable 8** (PLAN-07 is 8 of 8, FULL). PLAN-20, the one leftover plan, is closed: **PLAN-07, PLAN-17 and PLAN-21 are FULL, and no leftover plan is open.** Lessons: 10 messages dispositioned (1 promoted as `2026-12-15-08-002`, 001 and 002 merged; 3 discarded; 5 held for plan-marshall: 004, 005, 006, 008, 009, three of them addenda to messages already routed). (landings/PLAN-20.md)
- 2026-12-15 — **The 24 held plan-marshall lessons moved to plan-marshall's `lessons-routing` inbox (operator word: "Move the plan-marshall lessons to the corresponding inbox").** PLAN-14 001, 002, 003, 013 to 017 (8), PLAN-05 003, 015 to 020 (7), PLAN-03 002, 003, 004, 009 (4) and PLAN-20 004, 005, 006, 008, 009 (5) were written as `ui-extensibility-018` to `-041` into `lessons-routing/inbox/` of the plan-marshall ledger worktree (the same shape as the 15 of 2026-12-14: envelope, a `Source:` line, the original body; an `Addendum` or `Duplicate` note where a routed message covers the subject: PLAN-03 002 and 003 with `client-framework-aspects-029`, PLAN-03 009 with `ui-extensibility-009`, PLAN-20 004 with `ui-extensibility-008`, 005 with `ui-extensibility-010`, 006 with `client-framework-aspects-052`, 008 with `libraries-iteration-2-006`) and committed there as `cbd199f36` on that worktree's `chore/orchestrator-ledger` branch, **not pushed or landed** (plan-marshall's own land cycle carries it; the earlier commit `521018c41` is still local too). The 24 originals are archived here; the inbox is empty. The local ledger commits of the plan-marshall repository stay the operator's.
- 2026-12-15 — **The cause of `sonar_open_new_issues=n/a`, and the lane of `sonar-roundtrip` set to `standard` (operator word: "fix the marshall.json now. It is configured and should be run on standard").** Read: `.plan/marshal.json` had `default:sonar-roundtrip` at `lane: full`; the `standard` posture drops every `full`-tier element (`manage-execution-manifest/SKILL.md`, lane section), and almost every plan ran `standard` (`metadata.execution_profile` of the archived plans; PLAN-09 ran `full` and measured 0). PLAN-14's `execution.toon` lists 14 candidate steps and keeps 13, without `sonar-roundtrip`. The project does analyse with Sonar (`sonar.enabled: true`, `cuioss_Audit-Notary` in `project.yml`). Done: chore PR #167 (branch `chore/sonar-lane-standard`, one value changed, `3f17de1`), checks green except the external `license/cla`, not merged (the merge is the operator's). A second cause stays: `runbook_lane resolve` reads Sonar as `not_configured` because `marshal.json` has no `credentials_config.workflow-integration-sonar` block; it is carried in the Open Defect as plan-marshall's. Follow-up named: after #167 merges the next plan on `standard` must list `sonar-roundtrip` in its kept steps; if its landing still reads `n/a`, the `credentials_config` cause is the remaining one.
- 2026-12-15 — **#167 landed; the Open Defect "PLAN-04's landing facts incomplete" closed to a pointer (operator words "land the changes (167)" and "7: 1" at `handle-open`).** #167 went through `ci pr merge-queue` and settled `merged` as `39dad0d` (70 s; `review-gate` 0 threads, 0 findings, `merge_allowed: true`; the external `license/cla` was still pending and did not hold the queue). The remaining gap, the review-body counts `emit-landing` never sources, is accepted by the owner: the producer is plan-marshall's, the lesson `2026-12-11-12-001` is filed (`lessons-routing-116`), and the orchestrator re-reads the provider with `review-gate` at every landing, so no fact is lost. The entry is a digest with `history.md:1213-1265`. Follow-up named: the first landing after #167 on a `standard` plan should carry a measured `sonar_open_new_issues`; the analysis of that landing checks it and names the `credentials_config` cause if it still reads `n/a`.
- 2026-12-15 — **PLAN-13's critique findings: the zone hint folds (`handle-open`, decided at 82 against threshold 70).** Re-read: `DateTimeField.svelte:72` at `origin/main` (the hint `form.date.zone` is added to every `format` other than `date`), `messages_en.properties:382`, `messages_de.properties:381`, and `doc/development/screenshot-critique.adoc:163-166` and `:193`, which record the repeated hint as "Seen, defect" for the owner's choice. No staged or running spec names `DateTimeField` or `form.date.zone` (grep over `plans/`). A repeated hint is a minor, not a major defect, a false claim or a cannot-fail test, so (ak) places nothing; it is not a proposal either, since no page states the rule. Disposition, the same as UA-110 and the PLAN-11 residue: it folds into the next change of `DateTimeField.svelte`. Follow-up named: none staged; the choice (the zone said once per form or on every field) is asked at the outline of the plan that next changes the file.
- 2026-12-15 — **Forced colours: PLAN-21 deliverable 8 (operator word "2" at `handle-open`).** The Watch "PLAN-22 residue", part (d): the sweeps have no forced-colors pass over any view. Re-read at `origin/main`: `web-e2e/tests/forced-colors.spec.js:14` (`forcedColors: 'active'`) is the only such test and covers the configuration page; `a11y-sweep.spec.js` and `theme-readability.spec.js` do not use it; `visual-design.adoc:901-902` says the test "checks each" of the listed elements. Placed with `corpus append-deliverable` as **PLAN-21 deliverable 8** (documents only, surface `doc/concepts/visual-design.adoc`, `lint-done-whens` 0 findings): PLAN-21 is now 8 of 8, full; the next proposal waits for a successor. `overlap_prompt_required: true` (the page is shared with running PLAN-03, and PLAN-21 already declared it); the overlap decision is made at PLAN-21's emit, not here. Follow-up named: PLAN-21's deliverable 8; a forced-colors pass over the views is the owner's and stays on the Watch.
- 2026-12-15 — **The foreign-PID refusal stays (operator word "1" at `handle-open`).** The Watch "PLAN-21 residue", part (a): a PID file that records a live process this user may not signal (a PID reused after a reboot by another user's process) makes `start.sh` and `stop.sh` stop with an error and name the by-hand removal. Re-read at `origin/main`: `dev-server.sh:120-126` (`dev_server_is_foreign`), `start.sh:66-70`, `stop.sh:56-59`; the line numbers of the Watch (`dev-server.sh:19-27`, `stop.sh:56-62`) had moved. Decided: keep the refusal; the scripts never remove a record they cannot prove is theirs, and the cost is one manual `rm` of the PID file. Follow-up named: none; no plan, no change of the scripts. Part (c) (three unsourced comments, minors) and (d) to (g) fold into the next change of the scripts.
- 2026-12-15 — **Five carried-over Watches re-grounded at `origin/main` and kept as they are (`handle-open`, decided at 75 to 80 against threshold 70).** The Watches (the configuration rights test timeout, the PLAN-20 residue, the PLAN-11 residue, the lessons cluster B, the PLAN-23 residue) cited lines of `c0cf02f` or earlier; several had moved. Re-read: `vite.config.ts:132-138` (`testTimeout: 15_000`, `slowTestThreshold: 7_500`); `stop.sh:70-74` (the tree guard) and no lock in `start.sh`; `ReleaseFlow.svelte:285-293`, `TargetsEditor.svelte:120`, `samm.js:220-232`; `focus.ts` (24 call sites, not 18); `SchemaField.svelte:87,99-113`, `components/Disclosure.svelte:47`, `SchemaForm.svelte:272-275`. Corrections recorded on each Watch: the path `components/Disclosure.svelte`, the 24 call sites, the moved lines; (b) of the PLAN-23 residue is closed (the `flushSync` comment now claims no forbidden place). No claim was found false or turned into a leftover under (ak); the dispositions of the closed epic stand (triggers and folds), and no plan is staged. Not re-read, carried: that `DocumentReleaseView`'s `reload` never rejects, the two CI runs behind the timeout reading, and (f), F7, F10, (h) of the PLAN-22 residue.
- 2026-12-15 — **PLAN-05 landed and analysed (inbox scan, message `plan-05-declared-catalogs-022.md`, #166 `4e04703`, the operator's word "analyze, land and emit").** Row `shipped`, `pr` 166, `landing` `landings/PLAN-05.md`, `plan_marshall_plan_id` `plan-05-declared-catalogs`. Corroborated: the PR is merged; `review-gate` reads 0 threads and 0 body findings (the lane's three counts were `unknown`, the producer gap accepted the same day); CodeRabbit never reviewed the merged head (operator's "Merge anyway"); Sonar `n/a` because `sonar-roundtrip` had `lane: full` (fixed by #167). Three-layer read by one leaf, points re-read at `4e04703`: no blocker; **one major**, deliverable 3 of the spec is partly not delivered (`CatalogPicker.svelte:98-113`: options `{value, label, group}` only, no description, icon or colour on an option; the lane's "7 of 7" is not borne out); minors: three statements of the register and `testing.adoc` disagree with the profile files (`rest-api.adoc:285-286`, `:6979-6983`, `testing.adoc:144-147`), a malformed `tag` block crashes the first column (`CatalogListColumn.svelte:80`), the import `Kind` column reads the plural title, and others (all in the landing's table). **Placed under (ak):** the major in **PLAN-07 deliverable 6** and the three statements in **PLAN-07 deliverable 7** (documents only); PLAN-07 is 7 of 8; the choice of component for the descriptor on an option is asked at PLAN-07's outline. The end-to-end test counts of `web-e2e/README.adoc` (stale after PLAN-05) are PLAN-20 deliverable 2, a running plan: a mailbox finding needs the operator's word, so none was sent. The owed screenshot critique is a Watch (not a class of (ak)). Lessons: 21 messages dispositioned (4 promoted as `2026-12-15-07-001` to `-004`, 8 discarded, 2 folded, 7 held for the operator's route to plan-marshall: 003, 015, 016, 017, 018, 019, 020). Follow-up named: PLAN-07's deliverables 6 and 7; the Watch on the screenshot critique; the operator's route of the seven held lessons.

- 2026-12-15 — **`cleanup` and `condense` (operator word "cleanupd, condennse and land").** `cleanup`: the staged specs PLAN-06, 07, 08, 17 and 21 were re-grounded against `6f8cc87` by one read-only leaf (28 claims: 17 corroborated, 4 contradicted, 7 unverifiable; the four contradictions were re-read and persisted with `corpus set-verdict`, producer `ui-extensibility/cleanup`; `corpus verdicts` blocking 0; the 12 claims of the running PLAN-16 and PLAN-19 are excluded and stay stale); applied in the specs: PLAN-21's deliverables 1 and 2 and its Done-when read PLAN-03's merged layout (`modules/`, the SAMM variants, four entries in the path scope, one rule for a switched-off category), and the Expected Surface of PLAN-06 (`scenarioFetch.ts`, `RiskDraft.java`, two test files, `catalog-schema-service.json`) and of PLAN-21 (`directory.adoc`, `category-samm.adoc`) was widened; `corpus surfaces` 0 indeterminate; `lint-done-whens` 0 findings; the archive phase refuses to drain the inbox (no epic-wide quiescence signal), though it is empty. `condense`: the marker was removed on the operator's word and `epic.md` appended to `history.md` as generation 3 (`history.md:1617-2736`; an epic line N is history line 1617+N); four sections were classified by one read-only leaf (119 entries, 0 unclassified); the new `epic.md` keeps `## Vision`, `## Decisions` verbatim, 8 live and 12 closed queue annotations (the closed ones digested), 4 live Open Defects with the 4 closed ones digested or pointed, 30 live Watches and the closed ones pointed; five digest ranges were spot-checked against `history.md` and hold. Restart verdict `not_ready` only because PLAN-16 and PLAN-19 are running (and the pass's own uncommitted paths).

- 2026-12-15 — **`parallelization_scope` set to 2 (operator word: "We will keep two parallel plans for now"); the plan-marshall ledger landed (operator word: "land the plan-marshall changes").** The knob was 3 (decision (w)); with PLAN-16 and PLAN-19 running, R is 2 of 2: no slot is free, and the next emit waits for a landing. plan-marshall's `lessons-routing` ledger landed as cuioss/plan-marshall#2133 (`078f6c98`, merge queue, 39 added inbox messages `ui-extensibility-003` to `-041`, checks green, 0 threads); the worktree is resynced, so `521018c41` and `cbd199f36` are no longer local.

- 2026-12-15 — **`handle-open`: ADRs are living documents (operator rule, answering point 1 of the Watch "Owner checks owed from PLAN-03").** 34 items were inventoried (4 defects, 30 live Watches; the 5 pointer lines are closed): 32 already carried a decided marker (`already_decided`), 2 were new today. The operator's rule: all ADRs can be updated as it fits; there must be no history and no mention of a change in them, because git keeps the history; when an aspect corresponds, it is changed with it. Consequence: ADR-0007's "Corrected (2026-12-15, the owner's decision)" paragraph (`:25-29`) is removed with the _Removing_ rule standing as the current rule, and ADR-0009's "It amends neither" (`:24`) is re-read against ADR-0007 and ADR-0008 as they now stand and reworded without a statement about change; the sweep of the other ADRs for such sentences found none beyond ADR-0007's by `git grep` (corrected, first version, amended on). Placed under (ak) in PLAN-17 deliverable 7 as item (7) with a Done-when clause and the surface `doc/adr/0007-…adoc` and `doc/adr/` (PLAN-17 stays 8 of 8, no deliverable added); `corpus surfaces` 0 indeterminate, `lint-done-whens` 0 findings. Points 2 to 4 were answered in the same run: point 2 accepted as written, points 3 and 4 placed as item (8) of the same deliverable.

- 2026-12-15 — **`handle-open`, second item: the Catalogs lens and picker owe a screenshot critique (operator chose proposal 1).** The picker half goes to PLAN-07 deliverable 6 as a Done-when clause (no deliverable added, PLAN-07 stays 8 of 8; surface unchanged, `CatalogPicker.svelte` is already in it); the lens half stays an operator capture with `/audit-notary-design`. The run's tally: 34 items inventoried (4 defects and 30 live Watches), 32 `already_decided`, 2 presented, both answered by the operator (none left open, none decided by the orchestrator: the owner-only points and the placement choices were at or below the threshold of 70, which came from the knob).

- 2026-12-15 — **PLAN-22 staged: no change history in any document (operator word "yes, this covers all documents; we are still pre-1.0; stage a plan, eventually as part of a final plan").** The rule of the ADR decision is extended to the concepts, the specification, the use cases, the development pages and the READMEs. No existing staged plan fits: PLAN-06 and PLAN-08 have room but a sweep of the whole of `doc/` shares a surface with every plan that writes a page, so the sweep is its own plan, staged last (WS-11, `plans/PLAN-22-no-change-history.md`, 5 deliverables, a plan from scratch keeps the cap of 5). It lists all seven other open plans in its dependency bullet, so `corpus dependencies` reads it `blocked` until they have landed; PLAN-17's deliverable 7 items (7) and (8) stay where they are and the new plan verifies them. The measured population at `cf0f4575`: 60 AsciiDoc files in `doc/` and 7 module READMEs; 64 lines with a plan id in 15 files; 36 lines with a decision letter in 8; 471 lines with a date in 38 files, most of them not history (the plan judges each). `corpus enumerate` 8 rows and 8 specs, no orphan; `lint-done-whens` 0 findings; `corpus surfaces` 0 indeterminate; `spec-skills` `emit_allowed`. Not emitted: nothing of it can start while the others are open. Questions asked at its outline, not answered in the spec: the exceptions and the CI check.

- 2026-12-15 — **Operator words after the resume: rule 6 landed, the sweeps parked, `license/cla` optional, cleanup and condense run.** (1) The `AGENTS.md` rule 6 edit was made at the operator's word as the chore pull request #174 (label `skip-bot-review`, squash `b56308e`): the plan hands a pull request over after one `coderabbit` review of the pull request and no unresolved thread; the Open Defect on rule 6 is closed and relocated to `history.md`. This was the one repository-source edit the orchestrator made, on the operator's explicit word, and it touches no plan's surface. (2) The results of `/e2e-sweep-findings` are ignored for now (the operator's word); no plan is staged for them and a release stays blocked on a clean sweep. (3) `license/cla` is optional for the operator; the signing is no longer listed as open. (4) `cleanup`: all eight specs re-grounded against HEAD `b56308e` by the verdict read (the 12 stale verdicts are PLAN-16's and PLAN-19's, both running and never re-scoped; no staged spec's declared surface moved), `corpus lint-done-whens` 0 findings, every spec `declarative`; PLAN-22's pointer to rule 6 now says the change is merged; 0 relocation candidates and 0 unclassified after the move. (5) `condense`: Phase A reports `snapshot: none` — `epic.md` already carries `<!-- condensed: history.md -->` and no narrative has accrued since generation 3 beyond the entries above; `epic.md` stays at about 170 KB because `## Decisions` (about 98 KB) is preserved verbatim by rule and `## Watches` (about 50 KB) holds 35 entries, four of them relocation pointers; every other qualifying entry carries a keep marker (`open_item`). The archive sweep found no terminal row (8 live rows, 0 moved).
- 2026-12-15 — **PLAN-16's landing analysed (operator word "analyze, land and emit").** PR #171 merged as `8a5e014e` (12:06:08Z, 14 checks green, CodeRabbit reviewed the merge head, 0 unresolved threads, re-read at the provider). `landing-check` reads `complete: false` (`effort`, the two review-body numbers, `sonar_open_new_issues`): the known case of plan-marshall lesson `2026-12-11-12-001` (accepted, no new defect); the provider's `review-gate` shows one undisposed review-body row that is the CodeRabbit review itself, answered by the lane's "Triage dispositions" reply (not re-verified). Surface: declared 4, realized 6 (`expansion_detected`, two files added, none missing). The three-layer read found 1 major (L2-1, `doc/specification/category-samm.adoc:305`, a reference to a point the landing renumbered) and 9 minors; routing under the `default` profile and (ak): L2-1, L2-2, L2-3, L3-1 and L3-5 into the new staged **PLAN-23** (every staged plan with room was FULL), L3-4 into PLAN-22 deliverable 3, L3-2 and L3-3 stay with the owner questions 172, 176 and 177. The spec's premise that a removed entry is listed again marked off was stale (Configurable Content refuses removal); the landing is right. Thirteen candidate lessons: one promoted (`2026-12-15-12-001`), eleven routed to plan-marshall's `lessons-routing` inbox as `ui-extensibility-042` to `-052` on the operator's word "route them" (landed there as cuioss/plan-marshall#2135, `2d80e411`, on the operator's word "yes"), one discarded. PLAN-22 depends on PLAN-23.
- 2026-12-15 — **`parallelization_scope` set to 1; no emit (operator word, during the land: "do not emit right now, we reduce the number of parallel runs to 1").** The knob went from 2 to 1 (`manage-status metadata`). The emit of PLAN-23 that the round had recorded (decision log `emit-record: PLAN-23`, after the operator chose PLAN-23 at the overlap prompt) is withdrawn: nothing was launched, and PLAN-23 stays staged. The decision log is append-only, so `emit-state` still reads `outstanding_emit: true` for PLAN-23; the answer at the next round is "not running". With N=1 and PLAN-19 running there is no free slot: `next` emits nothing until PLAN-19 has landed, then PLAN-17, PLAN-23 and PLAN-06/07/08 are walked in that order. The Slots annotation above (scope 3, slots 1 to 3) is a retired plan of the earlier scope.
- 2026-12-15 — **PLAN-19 landed and analysed (inbox scan, message `incident-report-content-language-016.md`, #173 `c3741ff0`, the operator's word "analyze landed, cleanup, condense, handle-open and land").** Row `shipped`, `pr` 173, `landing` `landings/PLAN-19.md`, `plan_marshall_plan_id` `incident-report-content-language`; the pair is archived. Provider corroboration: `review-gate` 0 unresolved threads (the landing says 0), review-body findings 0 (the landing says `unknown`: no difference), `merge_allowed: true`; 15 checks green; Sonar gate `OK` and no open issue at the pull request (the lane says 0: agrees). The three-layer read (one `execution-context-level-3` leaf, 16 findings, 10 conformance rows) found **no functional defect**; I re-read the recording sentence and the raw-value list of AUN-IR-1, both stale lines of the design skill, the English risk prefill against `rest-api.adoc:5529`, the one-directional parity test and the copied German routes, and the repository grep for the old message key; the `?at=` reading, the user-text wording in the concept and the ADR-0007 reading are unverified leads. Landing facts read `complete: false` (`effort`, the two review-body numbers): the known case of lesson `2026-12-11-12-001`. **Routing (decision (ak), the `default` profile):** the leftovers are PLAN-24 (staged, WS-08, three deliverables, nine files; PLAN-07, PLAN-17 and PLAN-21 are full, PLAN-22 is the final sweep, PLAN-23 is SAMM); PLAN-22 depends on it. The not-done verification (screenshots in both languages, the screenshot critique of the note, the base-fails run) is a Watch. Fifteen candidate lessons: three promoted (`2026-12-15-15-001`, `-002`, `-003`), one recurrence added to `2026-12-14-19-004`, two folded into the promoted ones, three discarded (argparse rejections of the calling workflow), **six held for plan-marshall** (`-001`, `-011` to `-015`: the Q-Gate drift check, the 180 s backgrounding again, `extract-signal`, the architecture inventory, `manage-logging read` filters, `record-dispatch-boundary` step ids). The parallelization scope is 1 and nothing is running: the slot is free.
- 2026-12-15 — **`cleanup`, `condense` and `handle-open` after PLAN-19 (same operator word).** `cleanup`: the 28 claims of the staged specs PLAN-06, 07, 08, 17 and 21 that `corpus verdicts` read as stale (PLAN-16 and PLAN-19 touched files those specs declare) were re-grounded at `c3741ff0` by diffing the cited paths over `6f8cc87..c3741ff0` (empty, except `types.ts` at `:1673`, `messages_en.properties` at `:1503` and the `rest-api.adoc` line shifts); every verdict stands and each is re-stamped at the new head, the one moved cite (PLAN-21's severity example) now `rest-api.adoc:5890-5895`. Lint 0 findings; `emit_allowed` for PLAN-23 and PLAN-24; PLAN-24 is `declarative` (nine paths), duplicates nothing, and overlaps PLAN-06 (5), PLAN-07 (5), PLAN-08 (6) and PLAN-22 (4). `compact`: both invariants `ok`, relocation candidates 0, unclassified 0, `epic.md` 180,068 bytes (Decisions 104 KB of it, preserved verbatim by rule). `restart-check` reads `not_ready` only for the uncommitted ledger paths, which the land clears. `condense`: Phase A not run — the snapshot marker is in `epic.md` (reset is the operator's act, and Decisions is not digested anyway); the sweep found no terminal row. `handle-open` (threshold 70 from the knob): 2 decided, 1 presented. Decided: PLAN-16's unverified leads retired after the two SAMM posts were read and compared (the 2.50-of-3.00 example, the benchmark exclusion, the quotation and the decision letters hold; one lead-in sentence unread); the `quality-improvements` questions Watch closed. Presented: PLAN-19's verification owed (screenshots, the screenshot critique, the base-fails run), 40%, open for the operator. 34 further items were already decided in earlier runs.
- 2026-12-19 — **PLAN-24's ten candidate lessons routed to plan-marshall (operator word "drain, route plan-marshall items to the corresponding inbox (pull first, land then)").** The plan-marshall ledger worktree was fast-forwarded to `origin/main` first (33 commits behind), then the ten messages `plan-24-incident-report-leftovers-001` to `-010` were written to the `lessons-routing` inbox as `ui-extensibility-053` to `-062` (kind `candidate-lesson`, all ten valid in `inbox list`) and landed there as cuioss/plan-marshall#2169 (`32b15e60`). Only `lessons-routing` and `live-blockers` are active in that repository, and `lessons-routing` is the intake that routes outward, so no sibling epic was picked here. All ten went as plan-marshall's: `-001` (outline: one deliverable per module) and `-002` (the architecture inventory does not walk `.svelte` files or the message catalogue) were hinted as possible project facts, and the project-fact half of `-002` (an architecture hint for the web-app module) is not filed here. The ten are archived in this inbox. **The six held lessons of PLAN-19** (archived here as `incident-report-content-language-001`, `-011` to `-015`, all `hold-for-plan-marshall`) went the same way under the same word, as `ui-extensibility-063` to `-068` (landed as cuioss/plan-marshall#2170, `bc2a1a50`); `-012` (chat signal counts hand-backs) and `-013` (the inventory does not walk `.svelte` files) recur in PLAN-24's `-009` and `-002`, so `lessons-routing` will meet each twice and aggregates them (PLAN-24's `-007` and PLAN-19's `-015` are close neighbours as well: boundary rows without a step id). Nothing held remains in this epic's inbox.
- 2026-12-20 — **PLAN-17 landed and analysed (operator word "analyze, land and emit"; inbox scan, message `plan-17-administration-views-013.md`).** PR #179 merged through the merge queue as `b84b0570` (merge-group run `50606021588` `success`; `review-gate` 0 threads, 0 findings, equal to the landing). Row `shipped`, `pr` 179, `landing` `landings/PLAN-17.md`, `plan_marshall_plan_id` `plan-17-administration-views`. 8 of 8 deliverables traced; 62 files against 25 declared (the operator widened the scope during the run). The three-layer leaf (one per landing) found one major per layer: the spec's premise for deliverable 7(1) is false on main (layer 1), the incident request contract was rewritten beyond deliverable 5 (layer 2), and the new missing-entry refusal contradicts the editor's help text, the list request and the mock's own configuration (layer 3, an Open Defect, reported to the operator in this turn, no fix plan staged). Fourteen minors stay in the landing record. Sonar is not re-verified (the landing reads `unknown`, the MCP server is down) and CodeRabbit did not review the merged head `3ec3ea5b`. PLAN-17's twelve candidate lessons (`-001` to `-012`) are held in the inbox for the operator's word, as PLAN-24's were; `-005` to `-012` are plan-marshall's, `-001` to `-004` are specification-work lessons. No spec was staged. **Emit:** PLAN-17's slot is free (`N` 1, `R` 0). PLAN-06, PLAN-07, PLAN-21 and PLAN-23 pass all four tests (surface declarative, comparison determinate with no work in flight and no overlap prompt, `corpus verdicts` `blocking_count` 0 with 24 stale rows reported and not promoted, spec-skills `emit_allowed`, dependencies shipped); the queue-order walk emits PLAN-06 (31 declared entries, WS-02), and PLAN-23 (documents only, 5 entries; the operator's hold lapsed with PLAN-17's landing) is next. `auto_emit` is `false`: no `launched` transition is recorded. `emit-state` keeps reading `outstanding_emit` true for PLAN-23 from the record the operator withdrew on 2026-12-15 (nothing was launched, no plan directory exists); it clears when PLAN-23 is emitted.
- 2026-12-20 — **PLAN-06 running, `parallelization_scope` 1 → 2, PLAN-23 emitted (operator word "06 is running. we go now to 2 parallel runs. emit the next").** PLAN-06 was recorded `running` (operator-confirmed start). The knob went from 1 to 2 (`manage-status metadata`; it had been lowered from 2 to 1 on 2026-12-15). With `N` 2 and `R` 1 one slot was free, and every admitted candidate fired the overlap prompt against PLAN-06 (weighted: PLAN-07 12.0, PLAN-21 3.0, PLAN-23 2.0). The operator chose **PLAN-23** (two shared files, `category-samm.adoc` and `rest-api.adoc`); PLAN-07 and PLAN-21 wait. `auto_emit` is `false`: PLAN-23 stays `staged` until the operator confirms its start. Watch for rebase conflicts on `category-samm.adoc` and `rest-api.adoc` between PLAN-06 and PLAN-23, and record them at the landing so the next pairing uses them.
- 2026-12-20 — **PLAN-23 landed and analysed; PLAN-21 emitted (operator word "analyze, land and emit"; inbox scan, message `samm-tailoring-leftovers-009.md`).** PR #185 merged through the merge queue as `0e646e7e` (merge-group run `50646157749` `success`; `review-gate` read 0 unresolved threads and 0 review-body findings, equal to the landing). `landing-check` reads `complete: false` (`sonar_open_new_issues`: CI skips `sonar-build` on a docs-only PR; the operator had chosen `skipped`; Sonar not re-verified), folded into PLAN-17's Open Defect as a recurrence. One read-only leaf, re-read at `0e646e7e`: no major; layer 1 two minors the lane repaired (the single-scope trend's second point, the ADR missing from the declared surface), layer 3 no defect in the changed text; residue for PLAN-22 (history wording at `rest-api.adoc:3156,3172,7733`). Row `shipped`, `pr` 185, archived with its charter WS-03. The eight candidate lessons `-001..-008` are HELD in the inbox with PLAN-17's twelve. PLAN-06's branch merges against the new `main` without a conflict, and reads 136 files (Watch). Emit: N=2, R=1; PLAN-07 and PLAN-21 passed the admission tests, PLAN-08 and PLAN-22 are blocked by their dependencies; the overlap prompt (the live PLAN-06 is compared by its real branch footprint: PLAN-07 88.0, PLAN-21 3.0) was answered by the operator with **PLAN-21**. `emit-record: PLAN-21`; the start stays operator-confirmed.
- 2026-12-21 — **PLAN-06 landed and analysed (operator word "analyze landed, cleanup, condense handle-open and land"; inbox scan, message `plan-06-choices-from-catalogs-019.md`).** Three stacked pull requests, #187 `c7e284a7`, #188 `631297f9`, #189 `b2c73c84`, merged through the merge queue in order (99, 39 and 22 files, 153 in all); `review-gate` read 0 unresolved threads and 0 review-body findings on each, equal to the landing; the landing is `complete: false` (`effort`, `sonar_open_new_issues`), recorded under the PLAN-17 Open Defect as a recurrence. One read-only `execution-context-level-3` leaf read the three layers at `b2c73c84` (22 findings; the dispatch level `level-3` from `orchestrator.analyze`, one leaf for one landing); the orchestrator re-read the points named in landings/PLAN-06.md before recording them. **No blocker; two layer-2 majors (L2-1, L2-2) go to an Open Defect and are reported to the operator, never fixed inline; the minors and infos stay in the landing record (the `default` profile).** The Watch on the 136-file branch is retired on the positive account of the three-way split. PLAN-06's 18 candidate lessons are HELD in the inbox with the 20 before them (38 in all; routing waits for the operator's word). The cleanup re-grounded PLAN-07, PLAN-08 and PLAN-22 at `b2c73c84`: PLAN-08's claim on `DocumentListColumn` is contradicted and corrected in place (the filter reads served states), PLAN-22's three counts are corrected in place, and no spec added surface. The row went `running` to `shipped` (`pr=189`, `landing=landings/PLAN-06.md`, `plan_marshall_plan_id=plan-06-choices-from-catalogs`), and the pair was archived after the message.
- 2026-12-21 — **PLAN-07 emitted and recorded running; PLAN-21 landed and analysed (operator words "emit next", "07 is running", "analyze landed (21), land and emit"; inbox scan, message `plan-21-proposals-017.md`).** PLAN-07 was emitted over a 3-file overlap with the then-running PLAN-21 on `visual-design.adoc`, `rest-api.adoc` and `web-app.adoc` (weight 3.0, rewrite on both sides; the operator answered "Emit PLAN-07" at the overlap prompt); PLAN-08 was held because the INV-01 results amend it and the second orchestrator session had not amended it. PLAN-21's PR #190 merged through the merge queue as `e4e25e6f` (12 documents, +313 −43; `review-gate` read 0 unresolved threads and 0 review-body findings; the landing is `complete: false`, `sonar_open_new_issues` unknown, a recurrence under the PLAN-17 Open Defect). One read-only `execution-context-level-3` leaf read the three layers (24 findings); the orchestrator re-read the points named in landings/PLAN-21.md. **No blocker; two majors (L1-1 the invented place of the catalog declarations, L2-2 the missing carrier of the warnings and the owner) go to Open Defects and are reported to the operator; the leaf graded two more findings major (L3-1 the forced-colours sentence, L3-2 point 170 in a provisional list), which the orchestrator grades minor, a one-line fix each.** The Watch "armed until PLAN-21 lands" is retired; the Add row and forced-colours Watches carry an update. PLAN-21's 16 candidate lessons are HELD with the earlier ones (54 in all; routing waits for the operator's word). PLAN-22's counts of PLAN-id lines and dated running text are read again at its emit, because PLAN-21 added dated decisions to the pages it sweeps.
- 2026-12-21 — **PLAN-07 landed and analysed; nothing emitted (operator word "analyze, land and emit"; inbox scan, message `tags-on-persons-023.md`).** PR #195 merged through the merge queue as `3b86141a` (98 files, +4,767 −515; `review-gate` read 0 unresolved threads and 0 review-body findings; landing `complete: true`, surface delta unmeasured; CodeRabbit reviewed head `9ede222a` only, the merged head `6c9d335c` was not reviewed, as the landing says). One read-only `execution-context-level-3` leaf read the three layers (3 majors, 8 minors, 23 infos); the orchestrator re-read the points named in landings/PLAN-07.md and kept all three majors: **L1-1 the four screenshot critiques not done, L1-2 the profile lists of `testing.adoc` and `rest-api.adoc` wrong again, L3-2 PLAN-08 duplicates PLAN-07's tag pieces**; each is an Open Defect and was reported to the operator. The expected 13-file conflict between PLAN-07 and PLAN-08 did not occur: PLAN-08's worktree already stands on `3b86141a` with four commits of its own. The Watches that waited on PLAN-07 are settled (the `GET /directory/me` route, `personName`) or updated (the Combobox multiple mode, the picker half of the screenshot critique, the sweeps on `main`). Emit: no plan is admissible: PLAN-22 depends on PLAN-08 (running, `corpus dependencies`: blocked) and stays staged; the F1-F4, W1, R1-R4 staging is held by the second orchestrator session. PLAN-07's 22 candidate lessons are HELD with the earlier ones (76 in all; routing waits for the operator's word). PLAN-22's counts are read again at its emit, because PLAN-07 added plan-named running text to `rest-api.adoc` and `screenshot-critique.adoc`.

- 2026-12-21 — **`cleanup`, `handle-open` (threshold 70) and the collection into final plans (operator word "Make a full cleanup, condense and handle-open. We are nearing the closing of this epic, therefore we must collect all open aspects and move them to one or 2 final plans to prepare closing").** `cleanup`: the corpus is PLAN-08 (running, excluded) and PLAN-22; PLAN-22's three counts were measured at `07261135` (60 documents, 5 module READMEs, 57 plan-id lines in 14 files, 488 date lines in 39 files) and its four verdicts restamped; `corpus lint-done-whens` 0 findings; `restart-check` `not_ready` (PLAN-08 running, 76 held messages). `handle-open`: one read-only `execution-context-level-3` leaf analysed all 45 open entries (items 1 to 12 Open Defects, 13 to 45 Watches); the orchestrator re-read the points of items 2, 5, 7, 11, 20, 21, 24 and 28 at `07261135`. **Decided at 70 (37 items, marked in place):** 20 retired with a positive account or accepted as a standing decision and relocated to `history.md` (items 1, 2, 3, 4, 6, 20, 21, 23, 25, 26, 27, 29, 30, 31, 34, 37, 38, 39, 41, 42); 12 folded into the two final plans (items 7, 9, 11, 19, 22, 24, 28, 32, 35, 36, 44, 45); 5 handed over (items 10, 40 to the operator's capture session, 14 and 15 to the library, 16 to the owner). **Final plans staged (rows `staged`, not emitted):** PLAN-40 "close the specification" (documents only, 3 deliverables, WS-11) and PLAN-41 "close the web app" (code and tests, 3 deliverables, WS-05), both after PLAN-08; PLAN-22 stays the last plan of the epic and now depends on both. The ids PLAN-25 onward stay free for the second orchestrator session's INV staging. **Presented to the operator, one per turn:** items 17 and 43 (the implementation plans), 12 and 18 (PLAN-08's duplication), 5, 8, 13(a), 33. `condense` is run after them, so its digest reflects the settled state; `epic.md` already carries the snapshot marker, so Phase A is a reset the operator's word covers.
- 2026-12-21 — **`handle-open`, items 17 and 43 (operator answer "2").** The implementation work behind the concepts (the configuration-format implementation plans, the topology's implementation epic of decision (o), the stale `ConfigurationAdminTest.java:312-316` and the web-app handling of `baseStatus` and `HEAD_NOT_APPLIED`) goes to a successor epic; this epic closes when its own plans have landed and the successor exists with staged plans. Staging the successor (`init`, `decompose`) is a step the operator words; nothing is staged by this decision.
- 2026-12-21 — **`handle-open`, items 12 and 18 (operator answer "1").** PLAN-08's duplication of PLAN-07's tag pieces and the missing de-duplication guard become deliverable 4 of PLAN-41 (staged, after PLAN-08 lands; the append reported 14 shared files with the running PLAN-08, the sequencing rule). PLAN-08 is not amended.
- 2026-12-22 — **`handle-open`, item 5 (operator answer "1").** A missing `categories` entry is refused: the rule of `configuration.adoc:266-268` and `:510-511` stands, and a module or document category that is switched off stays listed with `off: true`. Re-read at `origin/main` `b0f6e341`; the places that follow: `rest-api.adoc:5971` (a deliverable of PLAN-40), the help text and the lede in both languages (`messages_en.properties:2224,2334`, `messages_de.properties:2223,2333`) and the mock's applied value in `admin-configuration.json` (a deliverable of PLAN-41). Follow-up named: both are appended after the last open operator decision; the validation itself belongs to the successor epic.
- 2026-12-22 — **`handle-open`, item 8 (operator answer "1").** The catalog declarations stay at `catalogs/<catalog>/` in the configuration area (`configuration.adoc:93`, `:152`, `:747`, `:871`, `:972`, ADR-0008 `:104`, `configurable-content.adoc:339`, read at `origin/main` `b0f6e341`); the application builds the library's section `directory.catalogs` from them. Read in the library at `e6843a2`: a declaration is an entry of that section (`name`, `file` or `directory`, `schema`, the planned `tag` block; `git-directory/doc/usage.adoc`), a catalog's name, description and order lie with its entries (`catalog.meta.yaml`, `directory-and-catalogs.adoc`, design), and the `schema` path is relative to the root of the directory's repository. Follow-up named: a deliverable of PLAN-40, appended after the last open operator decision, states that name, description and order stay with the entries, and names the schema path as an open point for the library when the configuration area and the catalogs lie in different repositories.
- 2026-12-22 — **`handle-open`, item 13(a) (operator answer "1").** The persons list keeps its GET query parameters (`q`, `tagAll`, `tagAny`, `tagNone`; `rest-api.adoc:428`, `:444-449`, `:2570-2590`, read at `origin/main` `b0f6e341`), and the pages state the logging rule that makes this agree with AUN-DP-5 (`data-protection.adoc:237-240`) and `directory.adoc:239`: the application never logs the query string of a request, and an administrator configures a reverse proxy in front of it the same way. The rule covers the typed name in `q` as well as the tags. Refused: a `POST` search with the filter in the body, and allowing tag ids in logged addresses. Follow-up named: a deliverable of PLAN-40, appended after the last open operator decision; it checks the Quarkus access-log default and setting against the Quarkus documentation before writing them down (not checked here). A test that enforces the rule belongs to the successor epic, with the server.
- 2026-12-22 — **`handle-open`, item 33 (operator answer "1").** `.claude/skills/execute-plan/scripts/land-pr.sh` refuses a pull request that `coderabbit` has not reviewed at least once; a review of an earlier head counts, as in `AGENTS.md:106-112`. The label `skip-bot-review` is accepted, and an explicit flag overrides the refusal. Read at `origin/main` `f4280d80`: the script checks failing or pending checks, unresolved threads and the file count only, a check in the state "skipping" passes, and the rules of `main` require `build / conclusion` and no approving review. Refused: a warning only, a review of the latest head, and leaving the script as it is. Follow-up named: a deliverable of PLAN-40, which first establishes how a CodeRabbit review without findings shows at GitHub, so that a clean review is not refused (not checked here).
- 2026-12-22 — **The decided follow-ups are appended; both final plans stay unsplit.** PLAN-40 carries 5 deliverables (4: items 5, 8 and 13(a); 5: item 33) and is documents plus one script; PLAN-41 carries 6 (5: item 5 in the app and the mock; 6: the sweeps, last). PLAN-41 reaches the size at which a split is considered and stays whole: the operator asked for one or two final plans, its deliverables share the message files, the forms and the end-to-end tests, and the sweeps have to run after all the others. The 100-file limit of its pull request holds, stacked by layer when it is exceeded.
- 2026-12-22 — **The next plans run on Fable with `/land-spec` until further notice (operator word: "for the next plans until further notice we change to run at fable with .claude/skills/land-spec/SKILL.md as actual command").** PLAN-40, PLAN-41 and PLAN-22 are adapted and on the lane `runbook`, the lane whose worktree, sender id and landing file `/land-spec` takes from `runbook_lane resolve`; the queue has no lane of its own for it. What the skill changes for a spec: there is no outline phase, so the owner's choices are settled in the spec; the run merges without asking and never dismisses a Sonar finding; a plan above 100 files is cut into parts that merge one after the other, not stacked; it reads the spec from `main`, so the ledger is landed before a launch. Effort `high` is the orchestrator's choice. The owner's answers of the same day: "Tag" for persons too; an add label that names the thing, with the table's title as the fallback; the zone sentence once above the first field; four exceptions to the history rule, the ADR status word alone, no CI check. Nothing was emitted: all three depend on PLAN-08, whose parts 2 and 3 are not merged.
- 2026-12-22 — **PLAN-08 and PLAN-40 landed and analysed; nothing emitted (operator word "analyze landed"; PLAN-08 from GitHub and its plan directory, PLAN-40 by inbox scan, message `rb-40-close-the-specification-001.md`).** PLAN-08: #202 `5f36d774`, #207 `34752f55`, #210 `98f40152`; one major (a tag as raw reference in the release diff), eight Sonar findings merged open, 25 CodeRabbit body findings that `review-gate` does not count. PLAN-40: #212 `53096a99`, merged with Sonar `unknown` on the operator's choice; two majors, both in documentation (one README sentence, the error handler of Quarkus). One read-only `execution-context-level-3` leaf per landing; every major re-read. `next`: PLAN-41 is already worked on, PLAN-22 is blocked on it.
- 2026-12-22 — **The follow-ups of the two landings are placed (operator word: "yes, but give me the findings as paste", to the five proposals).** PLAN-41 is recorded `running` (plan id `41-close-the-web-app`) and takes the tag defects L3-1 to L3-3, the rest of the duplication, the README sentence and the eight Sonar findings; the operator pastes them into its session, so no inbox message was sent. PLAN-22 deliverables 2 and 3 take the two pages that lag behind PLAN-08 and the error handler of Quarkus. The `review-gate` gap is reported to plan-marshall. The plan-marshall plan `tags-on-documents` is closed in its own session without its remaining steps, which would open a duplicate pull request.
- 2026-12-23 — **PLAN-41 landed and analysed (operator word "analyze, land, cleanup, condense, handle-open and land"; inbox scan, message `rb-41-close-the-web-app-001.md`).** Five pull requests, #214, #216, #222, #223 and #224 (`36e274fa`); the sweeps on `main` are green in two runs in a row, so they no longer block a release. One read-only `execution-context-level-3` leaf, every finding of it re-read: no blocker, no major, four minors. The owner's points of 2026-12-22 and the eight Sonar findings are done. The 17 findings that stand in CodeRabbit's review bodies alone are answered. `next`: PLAN-22 is the only plan left and its dependencies are shipped.
- 2026-12-23 — **`cleanup`, `condense` and `handle-open` after PLAN-41 (same operator word; the reconciliation was landed first as #225 `1943888a`).** `cleanup`: PLAN-22 is the whole corpus; its four claims were measured again at `36e274fa` and restamped (three counts corrected in place, the forecast corroborated), five module READMEs replace the one unresolved entry of its surface (`corpus surfaces`: 8 to 13 paths, unresolved 1 to 0), the line references are current, and deliverable 4 takes the page that contradicts itself (`screenshot-critique.adoc:186-231` against `:404`). Lint 0 findings, both `compact` invariants `ok`, 0 relocation candidates. `restart-check` `not_ready`: 76 held lessons and the uncommitted ledger of this pass; the executor is one version behind the registry (0.1.2304 against 0.1.2312). `condense`: Phase A `snapshot: none`, the marker of generation 4 stands and the sections are digests already; the sweep found no terminal row. `handle-open` (threshold 70 from the knob; 3 Open Defects, 15 Watches, 1 question): 6 decided in this run and marked in place, 9 decided earlier, 4 for the operator and one reminder: the residue of PLAN-41, the default end-to-end job nobody reads, Sonar `unknown` at PLAN-22's merge, the 76 held lessons, and the open plan of PLAN-08 as a reminder.
- 2026-12-23 — **`handle-open`, the residue of PLAN-41 (operator answer "1").** A small plan, PLAN-42, takes the residue in the web app before PLAN-22: the sideways scroll of a threat model and its release at 320 px, the announcement of an entry chosen in the Catalogs lens, the served state words in the SAMM lens, the tag in the conflict view, the lists that say nothing when the tag catalogs cannot be read, the missed second read of the palette, the two test-only helpers, the copy points and the mock texts in the wrong language. Refused: moving all or part of it to the successor epic. Follow-up named: PLAN-42 is staged after the last open operator decision, and PLAN-22 then depends on it.
- 2026-12-23 — **`handle-open`, the default end-to-end job (operator answer "1").** `/land-spec` reads the result `e2e-sweeps-default` of the run after its merge, `/e2e-sweep-findings` reports the failures of both jobs, and `/release` stops when a test of the default target failed after its retry. The job keeps `continue-on-error`: a failure does not turn the run red, and no pull-request check is added. The pages that state the present rule follow (`testing.adoc:70-82`, `web-e2e/README.adoc`, `doc/development/README.adoc`, read at `36e274fa`). Refused: turning the run red as well, and changing `/land-spec` alone. Follow-up named: a deliverable of PLAN-42.
- 2026-12-23 — **`handle-open`, Sonar at a documentation-only pull request (operator answer "1").** `/land-spec` may merge without a Sonar count only when CI itself skipped the job `build / sonar-build` and the pull request changes `.adoc` and `.md` files alone; the landing then says "skipped, documentation only". A failed or unreadable read stays `unknown` and blocks the merge, and every other gate and the CodeRabbit review stay as they are. Refused: the exception for PLAN-22 alone, and keeping the stop. Follow-up named: the skills deliverable of PLAN-42, so the rule stands on `main` before PLAN-22 starts.
- 2026-12-23 — **`handle-open`, the 76 held lessons (operator answer "1").** Read in full and split by content, 44 to 32 (the question had said about 47 to 29, by title). **44 routed** to plan-marshall's `lessons-routing` as `ui-extensibility-070` to `-113`, each with a source line and, where a text search found the subject in a routed message, a note; landed there with the review-gate report `-069` as cuioss/plan-marshall#2174. The failure lines that four messages had left unread (PLAN-06 013, 014, 015 and PLAN-17 008) were read in the archived logs: all are invocation errors. **32 judged here:** 8 became four new lessons (`2026-12-23-09-001` to `-004`: PLAN-17 001; PLAN-06 002, 005, 007 with PLAN-07 010; PLAN-06 008; PLAN-07 012, 013), 15 extended six lessons (`2026-12-14-11-002`, `2026-12-15-07-001`, `2026-12-15-12-001`, `2026-12-14-19-008`, `2026-12-10-06-004`, `2026-12-14-19-004`), and 9 were archived without a lesson: PLAN-21 013 and PLAN-23 002 (fixed; `AGENTS.md` already asks for the source), PLAN-21 016 (fixed; stands in the Open Points), PLAN-23 007 (worked as designed), PLAN-07 009 (fixed in the plan), 015 (load flakes; the default job is read from PLAN-42 on), 017 (the mapping rows exist), 018 (item 2 stands in the watch on PLAN-07's points; item 3 is the prefill of a durable backend), 019 (rule 6 of `AGENTS.md`). The inbox is empty.
- 2026-12-23 — **PLAN-42 staged (operator answers of today; WS-05 re-opened with its charter).** Five deliverables: a threat model at 320 px, the announcement of an entry, the gaps in the tags, three texts, three skills. **Corrected against the first question:** two of the points put to the operator are no defects of the web app and are not in the plan. The SAMM lens prints the app's own state words because the server serves none: the states route is of the document categories (`rest-api.adoc:496`) and the workflow of SAMM is fixed (`category-samm.adoc:279`). The English data-processing text is one string without a language in the contract (`rest-api.adoc:256`). Pull request #226 (`82b73a8d`) already gave `/land-spec` its rules for a check that failed outside the change and for a loaded machine. PLAN-22 depends on PLAN-42 and names the documentation-only exception.
- 2026-12-24 — **PLAN-42's landing analysed (operator word "analyze, cleanup, condense, land and emit").** #230 merged as `9b8f34a0`; five of five deliverables; both targets of run 51460043980 passed at that commit; 14 threads resolved; no blocker, no major, four minors (landings/PLAN-42.md). `cleanup`: PLAN-22 is the whole corpus; its counts are unchanged at `9b8f34a0` and restamped; deliverable 2 takes the sentence of `visual-design.adoc:681-682` that three lenses do not keep; its documentation-only check names the worktree. `condense`: `snapshot: none` (the marker of generation 4 stands), three closed Watches relocated, no terminal row left. The question whether to create the successor epic `configurable-content-implementation` was put to the operator on 2026-12-23 and is not answered; nothing was created.
- 2026-12-24 — **PLAN-22's landing analysed; the queue is empty (operator word "analyze, cleanup, condense, land and emit").** #234 merged as `31463abf`; five of five deliverables; both targets of run 51569563348 passed at that commit; 5 threads resolved; no blocker, one major (two pages cite ADR-0006 for a layout it no longer states), nine minors (landings/PLAN-22.md). `cleanup`: no staged spec is left. `condense`: `snapshot: none` (the marker of generation 4 stands), two annotations and one Watch relocated. `emit`: nothing to emit. The epic does not close yet: its Vision and the decision of 2026-12-21 (items 17 and 43) ask for the successor epic with its staged plans, and the operator has not answered whether to create it.

## Open Defects

> The epic is closed. Every entry below was carried to `configurable-content-implementation` on 2026-12-24; the table is in history.md § "Epic closed
> (2026-12-24)".

- **Three of PLAN-07's screenshot critiques are not done**: the open list of a catalog picker (options with name, icon, colour, description), a held retired entry in a field, and the open person picker. The profile's tags and the persons table were captured and read with #222 (`screenshot-critique.adoc:404`); #234 corrected the rows of the same page that listed both as not seen. The captures are one `/audit-notary-design` session of the operator, together with the Catalogs lens (see Watches). (history.md:3768-3770; landings/PLAN-41.md, L2-2)
  - [decided: handle-open 2026-12-21 — the captures are the operator's; PLAN-40 corrected the two stale sentences and listed the five pickers and tag views as not seen]
  - [keep: open_item — hand-over: the operator's capture session]
- **`review-gate` does not count the findings of CodeRabbit's new review layout.** It answers 0 for #202, #207 and #210, and 25 findings in their review bodies have no reply; the parser does not read the new count spelling ("Additional comments · 11"). Every `0` it gives is unproven until it is fixed; read the review bodies at each landing. The fix belongs to plan-marshall. (landings/PLAN-08.md)
  - [decided: handle-open 2026-12-23 — handed over to plan-marshall; the bodies are read by hand until it is fixed; Decisions, 2026-12-23]
  - [keep: open_item — hand-over: plan-marshall (`lessons-routing` message `ui-extensibility-069`, landed there with cuioss/plan-marshall#2174). A second gap, seen at #230 and not routed yet: the gate reads a phrase the reviewer quotes from its learnings as an open concern and refuses the merge; `/land-spec` tells a run to count the body findings itself (`.claude/skills/land-spec/SKILL.md`, gates)]
- **The measures against logging a query string miss Quarkus's error handler** (PLAN-40, major): for an unhandled exception it logs the request's address with the query (`QuarkusErrorHandler.java:174-178`, 3.40.1), and the application has no handler of its own yet. `data-protection.adoc` names it since #234 (AUN-DP-5). No personal data is logged today, because the persons endpoint is not built. (landings/PLAN-40.md, L3-1)
  - [decided: handle-open 2026-12-23 — the sentence is PLAN-22 deliverable 3, the handler the successor epic's (operator, 2026-12-22); Decisions, 2026-12-23]
  - [keep: open_item — the sentence closed with PLAN-22, landings/PLAN-22.md; the handler goes with the server, in the successor epic]
- **Two pages cite ADR-0006 for a layout it no longer states** (PLAN-22, major): `configuration.adoc:27-28` and `data-protection-and-repository-layout.adoc:99-101` name ADR-0006 for today's configuration repository of its own; since #234 the record states the configuration area of ADR-0008, which is not built, and does not say so. The fix is three sentences. (landings/PLAN-22.md, L1-1)
  - [keep: open_item — no plan carries it; proposed for the first plan of the successor epic, the operator's word]

> ↪ Archived to history.md § "Open Defects and Watches closed with PLAN-41 (relocated 2026-12-23 from epic.md)" — five defects, fixed in the five pull requests of PLAN-41.

Closed: 6 entries relocated earlier, each named in history.md:3744-3776; closed with PLAN-40 on 2026-12-22 (landings/PLAN-40.md): the place of the catalog declarations, the carrier of the warnings and the owner, the profile catalog lists.

## Watches

> The epic is closed. Every entry below was carried to `configurable-content-implementation` on 2026-12-24; the table is in history.md § "Epic closed
> (2026-12-24)".

- **PLAN-07's points toward the library and the register**: (a) the persons filter stays in GET query parameters and no query string is logged; (b) "PLAN-18" for "PLAN-19" in the person tags rows; (c) owed to the library: a version precondition on `PUT /me`, a request that changes the tags of an existing entry, whether an unbound entry's tags carry over at the first-login binding, that a held retired tag is accepted on save, the pointers `/tags/n` and `/persons/r/tags/n` with `MAX_ITEMS`. (history.md:3780-3782)
  - [decided: handle-open 2026-12-22, operator "1" on (a); Decisions, item 13(a). (a) goes to PLAN-40 deliverable 4, (b) to PLAN-40 deliverable 2, (c) to the library]
  - [keep: open_item — (a) and (b) closed with PLAN-40, landings/PLAN-40.md; (c) armed until the library's PLAN-19 lands (re-check each point)]
- **The library's tag, catalog-listing and person-search contract** (R1 to R5, all taken, none implemented; its PLAN-18, PLAN-19 and PLAN-20): the REST rows stay `PROVISIONAL` until the library lands them. The keyword name `x-catalog` is the library owner's; the places that change with another name are listed in the range. (history.md:3784-3800)
  - [decided: handle-open 2026-12-21 — handed over to the library]
  - [keep: open_item — hand-over: the library; listed as an open dependency at the close]
- **Library requirements R6 and R7**: path-scoped allowed signers (its PLAN-23) and the link grammar with aliases, the rollover by date and the assessment link by ULID (its PLAN-24); both taken, neither decided. (history.md:3801-3817)
  - [decided: handle-open 2026-12-21 — handed over to the library]
  - [keep: open_item — hand-over: the library; listed as an open dependency at the close]
- **The German SAMM translation's quality**: the owner reads the glossary and samples of `samm-model-v2.2.0.de.json` and the German terms PLAN-19 listed; an official upstream translation replaces it. (history.md:3818-3824)
  - [decided: handle-open 2026-12-21 — handed over to the owner]
  - [keep: open_item — hand-over: the owner's reading; listed at the close]
- **The validation of `content-language` is not built**: the refusal and its migration are sub-bullets of Implementation Order item 1 of `configurable-content.adoc`; the stale `ConfigurationAdminTest.java:312-316` (the enum against the model variants) goes with them. (history.md:3825-3835)
  - [decided: handle-open 2026-12-21, operator "2" — the successor epic `configurable-content-implementation`]
  - [keep: open_item — armed until the successor epic exists with its staged plans (the operator words the `init` and `decompose`)]
- **The Catalogs lens has no screenshot critique** (PLAN-05): the list columns, the read-only catalog reference, a retired entry chosen in a picker. (history.md:3917-3921)
  - [decided: handle-open 2026-12-21 — the same operator capture session as PLAN-07's critiques]
  - [keep: open_item — hand-over: the operator's capture session]
- **The app and the mock do not yet follow PLAN-17's incident contract**: `baseStatus` on the view save, the `repository` member of the incident list, the year row values, `403 HEAD_NOT_APPLIED` and `409 OVERTAKEN`. (history.md:3924-3926)
  - [decided: handle-open 2026-12-21, operator "2" — the successor epic `configurable-content-implementation`]
  - [keep: open_item — armed until the successor epic exists with its staged plans (the operator words the `init` and `decompose`)]
- **PLAN-17's minors**: (a) attribution cells and one change-history phrase, PLAN-22's sweep; (b) `ConfigurationAdminTest` against the model variants, with the validation of `content-language` above; (c) the unsaid `categories`/`rail` boundary and the overtaken-save rule in five places, and (e) Implementation Order item 4 with four plans in one line, PLAN-40 deliverable 3; (d) a mock limit, accepted. (history.md:3927-3929)
  - [decided: handle-open 2026-12-21 — folded]
  - [keep: open_item — (c) and (e) closed with PLAN-40, landings/PLAN-40.md; (a) closed with PLAN-22, landings/PLAN-22.md; (b) waits for the successor epic]
- **PLAN-08's plan-marshall lifecycle is open**: `tags-on-documents` stands in `6-finalize`; its worktree, the local branches and the plan's archive are owed, and closing it may still send a landing or lessons to this inbox, for an archived row. (landings/PLAN-08.md)
  - [decided: handle-open 2026-12-23 — closed in its own session (operator, 2026-12-22); not done yet; Decisions, 2026-12-23]
  - [keep: open_item — the session has not run: worktree, plan directory and four local branches stand. Read on 2026-12-23: the worktree is clean, the tips of the branches -1-core, -2-fixtures and -3-lists-docs are the heads GitHub merged as #202, #207 and #210, and no source file of the fourth branch is missing on `main`. Retire when the worktree is gone]
- **PLAN-08's tag field in a document form has no screenshot critique.** The chips in the lists and the open filters were captured and read with #222 (`screenshot-critique.adoc:404`); the field joins the operator's capture session. (landings/PLAN-08.md, L1-2; landings/PLAN-41.md)
  - [decided: handle-open 2026-12-23 — joins the operator's capture session; Decisions, 2026-12-23]
  - [keep: open_item — hand-over: the operator's capture session]
- **The merge queue drops rounds on HTTP 429** from `repo1.maven.org` in `build / quarkus-alignment` (five rounds in PLAN-41); both builds were green each time. The job is the organisation's reusable workflow, not this repository's. (landings/PLAN-41.md)
  - [decided: handle-open 2026-12-23 — accepted: the pull request is enqueued again without a change; Decisions, 2026-12-23]
  - [keep: open_item — accepted for this epic. Read in the log of merge-group run 51231560131: the job fetches `quarkus-bom-4.0.2.1.pom` three times, gets HTTP 429 and ends with exit code 2. A longer wait belongs to `reusable-maven-build.yml` of cuioss-organization, which nobody has told yet]
- **PLAN-42's residue has no plan** (landings/PLAN-42.md): the header of `.github/workflows/e2e-sweeps.yml:17-19` still says that the skills read the sweeps artifact only; the guard block of `/release` Step 0 ends with success for a failed target (its text stops the release); in three lenses an object the person may not read keeps "Loading…" as its crumb; three end-to-end tests race the page under load.
  - [keep: open_item — no plan carries it; the operator's word, or the successor epic]
- **PLAN-22's residue has no plan** (landings/PLAN-22.md): nine minors in the documents (L2-1 to L2-9, among them a sentence of `rest-api.adoc:4703` that hides an open difference to AUN-IR-2, and the key rotation of the gateway, which the owner should see); six contradictions the run named and did not settle; code comments that cite the register's headings by their earlier words.
  - [keep: open_item — no plan carries it; proposed for the first plan of the successor epic, the operator's word]

> ↪ Archived to history.md § "Queue annotations and Watch closed with PLAN-22 (relocated 2026-12-24 from epic.md)" — two annotations and one watch, closed with #234.

> ↪ Archived to history.md § "Watches closed with PLAN-42 (relocated 2026-12-24 from epic.md)" — three watches, closed with #230.

> ↪ Archived to history.md § "Open Defects and Watches closed with PLAN-41 (relocated 2026-12-23 from epic.md)" — seven watches, fixed or green with PLAN-41.

Closed: 8 entries relocated earlier, each named in history.md:3778-3933; closed with PLAN-40 on 2026-12-22 (landings/PLAN-40.md): the check in `land-pr.sh` (the documentation minors M-1 to M-6 of the closed epic stay unplanned, history.md:3896-3901), the forced-colours sentence, PLAN-24's minors.

<!-- condensed: history.md -->
