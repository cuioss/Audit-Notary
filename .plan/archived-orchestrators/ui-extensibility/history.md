# History: ui-extensibility — the verbatim record of epic.md's narrative, append-only, cited as history.md:START-END <!-- condense-generation: 1 -->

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

- **Slots** (decision (w), owner 2026-12-09): parallelization scope 3. Slot 1, the documents chain: PLAN-15 → PLAN-18 →
  PLAN-02 → PLAN-03 → PLAN-16 → PLAN-17. Slot 2, the kit and the keyboard (they share `components.test.ts`, the design
  skill and `visual-design.adoc`): PLAN-01 → PLAN-04 → PLAN-11 → PLAN-12. Slot 3, defects and data: PLAN-09 → PLAN-10
  → PLAN-13 → PLAN-14 → PLAN-19. PLAN-05 and PLAN-07 take the first free slot once PLAN-02 has landed; PLAN-06 and
  PLAN-08 once PLAN-03's configuration-format plan has landed.
- **PLAN-01** dialog save key — independent of every other plan; the step-up dialog does not take the key (decision
  (q)).
- **PLAN-02** concept "choices are states or catalogs; tags" — documents only; it defines the display descriptor of a
  catalog entry (label and description per language, icon, colour, order) that PLAN-03 reuses for content elements.
- **PLAN-15** code and structure, and the names — documents only, FIRST in WS-02/WS-03: PLAN-02 and PLAN-03 use its
  names and its line between code and structure (decisions (i), (j)).
- **PLAN-18** repository placement (decisions (o), (x), (y), (z)) — documents only, ADR: the placement map (each
  content element to a repository and a path, two repositories by default, the administrator decides), rights per
  content element, path-scoped human signers, the REST-style form of links and addresses; right after PLAN-15, before
  PLAN-02 and PLAN-03. Building it is a later epic.
- **PLAN-03** concept "configurable content: modules and document categories" (decision (h)) — documents only, after PLAN-02 and PLAN-18 (shared descriptor, shared files
  `doc/concepts/web-app.adoc`, `doc/specification/web-app.adoc`, `doc/specification/rest-api.adoc`); the administration
  views are split off to PLAN-17 (decision (r)). Its
  implementation plans are NOT staged yet: they are cut from the concept once the owner has reviewed its pull request
  (the default profile: nothing staged on an undecided design).
- **PLAN-04** combobox and person picker — independent of the concepts; PLAN-07 and PLAN-08 reuse its combobox.
- **PLAN-06** waits for PLAN-03 and its configuration-format plan as well (decision (v)): module catalogs and value
  labels are part of a module's complete configuration; its labels come from the configuration, never a message file.
- **PLAN-05 to PLAN-08** — the implementation chain of WS-02 and WS-05, against the mock (mock first, then UI, per the
  owner's rule of 2026-11-25: at most 100 files per pull request).
- **PLAN-09, PLAN-10** (WS-06 defects) — test first; independent of everything else, may start at once.
- **PLAN-11** tooltip and the seal — independent; shares the kit's test file and the design skill with PLAN-04.
- **PLAN-12** keyboard shortcuts — after PLAN-01 (builds on the save key).
- **PLAN-13** user name links the profile — small, independent; shares `TopBar.svelte` with PLAN-11 and PLAN-12.
- **PLAN-14** SAMM model in German, shown in the installation's content language (decision (l)) — after PLAN-15
  (the terms and the rule for binding texts); an own translation (owner, 2026-12-08), verified with the browser; it
  puts the content-language key into the specification and the mock's fixtures and does not build the migration
  (decision (u)).
- **PLAN-16** SAMM tailoring concept (decision (k)) — documents only, after PLAN-03 (the module-settings format); the
  tailoring is live and per installation (decision (s)); its implementation plans are cut once the owner has reviewed
  it.
- **PLAN-17** administration views (decision (n), split off PLAN-03 by (r)) — documents only, after PLAN-16; its
  implementation plans are cut once the owner has reviewed it.
- **PLAN-19** incident report in the content language (decision (t)) — after PLAN-14 (its setting).
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to
  PLAN-20 (not landed on 2026-12-08). The UI plans build against the mock with the shapes those specs decided; the
  gaps found here went to that epic's inbox (Decisions, 2026-12-08).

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

## Open Defects

- None.

## Watches

- **The library's tag, catalog-listing and person-search contract** (libraries-iteration-2 PLAN-18 to PLAN-20 and the
  requirements sent on 2026-12-08): the REST rows of PLAN-02 are `PROVISIONAL` until the library lands them; re-check
  at each landing of those plans and at PLAN-05's outline.
- **Catalog repository** — resolved 2026-12-09 by decision (o), refined by (y): the organisation catalogs live where
  the placement map puts them (by default in the repository beside `persons`); PLAN-18 writes the ADR, PLAN-02 follows
  it.
- **Library requirements R6 and R7** (decisions (x), (z)), sent to `libraries-iteration-2` on 2026-12-09: path-scoped
  allowed signers; the REST-style link grammar with logical aliases mapped to a repository and a path. PLAN-18 marks
  the parts that depend on them; re-check at PLAN-18's outline and before the topology epic is staged.
  **R7 amended** (2026-12-09, owner "yes"): the rollover — an alias mapped to several repositories by date — and the
  assessment link by ULID, as revision 2 of `audit-notary-ui-extensibility-002.md` in `libraries-iteration-2`'s inbox.
- **The German SAMM translation's quality** — the owner reads the glossary and samples of PLAN-14's file in its pull
  request; an official German translation appearing upstream (an `i18n-DE` repository) replaces it — at PLAN-14's
  outline and landing.
<!-- end-condense-generation: 1 -->

## PLAN-04 and the dialog's Escape (closed watch)

- Closed: *PLAN-04 and the dialog's Escape* — settled at PLAN-04's landing (2026-12-11): Escape on an open list closes
  only the list (`Combobox.svelte:301-306`, `Dialog.svelte:203`); the Chromium e2e covers it
  (`documents.spec.js:353-362`), Firefox and WebKit are not shown (landings/PLAN-04.md, L3-1).

## PLAN-15 landing: ADR-0007's inventory of structure held in code (closed defect)

- **Closed 2026-12-13: ADR-0007's inventory of structure held in code was incomplete** (from PLAN-15's landing, layer
  2, major): the repository aliases of the web app (`SAMM_REPOSITORY`, `THREAT_REPOSITORY`, `DOCUMENTS_REPOSITORY`,
  `REGISTER_REPOSITORY`, `isms-incidents-${year}`, the literal `'samm-assessments'`) were neither listed nor marked
  `unplanned`. ADR-0008 answers it for the class: its table _What Follows for Today's Places_ (`:399-423`, re-read)
  turns the repository aliases `isms-core`, `isms-register`, `samm-assessments`, `threat-models` and
  `isms-incidents-<year>` into entries of the placement map, and its Implementation Order carries the move of the code;
  PLAN-18 landed as #149 (landings/PLAN-18.md). The leaf's lead about hard-coded module category ids was never re-read.

## Catalog repository (closed question)

- Closed: *Catalog repository* — resolved by decisions (o) and (y): the organisation catalogs live where the placement
  map puts them; PLAN-18 writes the ADR (history.md:416-418).
<!-- condense-generation: 2 -->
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

> Condensed 2026-12-09: the full narrative up to this point is `history.md` (generation 1, lines 1-427). Vision,
> queue annotations and decisions are carried over verbatim; open defects and watches are digests citing their range.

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

- **Slots** (decision (w), owner 2026-12-09): parallelization scope 3. Slot 1, the documents chain: PLAN-15 → PLAN-18 →
  PLAN-02 → PLAN-03 → PLAN-16 → PLAN-17. Slot 2, the kit and the keyboard (they share `components.test.ts`, the design
  skill and `visual-design.adoc`): PLAN-01 → PLAN-04 → PLAN-11 → PLAN-12. Slot 3, defects and data: PLAN-09 → PLAN-10
  → PLAN-13 → PLAN-14 → PLAN-19. PLAN-05 and PLAN-07 take the first free slot once PLAN-02 has landed; PLAN-06 and
  PLAN-08 once PLAN-03's configuration-format plan has landed.
- **PLAN-01** dialog save key — independent of every other plan; the step-up dialog does not take the key (decision
  (q)).
- **PLAN-02** concept "choices are states or catalogs; tags" — documents only; it defines the display descriptor of a
  catalog entry (label and description per language, icon, colour, order) that PLAN-03 reuses for content elements.
  Deliverable 5 (2026-12-13, decision (ak)): the erasure-and-history contradiction and three false claims left by
  PLAN-18 (landings/PLAN-18.md, L3-3 to L3-6); 5 deliverables. **Shipped 2026-12-14 as #154** (landings/PLAN-02.md); the concept
  `choices-and-catalogs.adoc` is on `main`, so PLAN-03 is no longer blocked on it.
- **PLAN-15** code and structure, and the names — documents only, FIRST in WS-02/WS-03: PLAN-02 and PLAN-03 use its
  names and its line between code and structure (decisions (i), (j)). **Shipped 2026-12-11 as #135** (`233aea2`,
  ADR-0007 and `terms.adoc`; landings/PLAN-15.md).
- **PLAN-18** repository placement (decisions (o), (x), (y), (z)) — documents only, ADR: the placement map (each
  content element to a repository and a path, two repositories by default, the administrator decides), rights per
  content element, path-scoped human signers, the REST-style form of links and addresses; right after PLAN-15, before
  PLAN-02 and PLAN-03. Building it is a later epic. **Shipped 2026-12-13 as #149** (`c0cf02f`, ADR-0008 and ten amended
  pages, merged on the operator's ruling without a CodeRabbit review of the merged head; landings/PLAN-18.md): its
  three-layer read left two majors in the amended pages (PLAN-02 and PLAN-03 carry them) and one in the use-case
  pages (PLAN-17).
- **PLAN-03** concept "configurable content: modules and document categories" (decision (h)) — documents only, after PLAN-02 and PLAN-18 (shared descriptor, shared files
  `doc/concepts/web-app.adoc`, `doc/specification/web-app.adoc`, `doc/specification/rest-api.adoc`); the administration
  views are split off to PLAN-17 (decision (r)). Deliverable 4 (2026-12-13, decision (ak)): the remote-change refusal of
  the catalogs repository (landings/PLAN-18.md, L3-2); 4 deliverables. Deliverable 5 (2026-12-14, decision (ak)): one
  definition of a switched-off category in `configuration.adoc` and `09-categories.adoc` (the ingestion session's finding, re-read
  at `fa8acc5`); 5 deliverables. Deliverable 6 (2026-12-14, handle-open, decision (ak)): the false "user menu" in three places (the alt text of the shell figure, the figure's label, a use-case "Built:" line); 6 deliverables. **Emitted 2026-12-14, not launched yet** (the operator accepted its 3.0 overlap with the running
  PLAN-14); the Watch "Proposals for the configuration-format concepts" waits for the operator's word. Its
  implementation plans are NOT staged yet: they are cut from the concept once the owner has reviewed its pull request
  (the default profile: nothing staged on an undecided design).
- **PLAN-04** combobox and person picker — independent of the concepts; PLAN-07 and PLAN-08 reuse its combobox.
  Shipped (#133, `fe2d086`, 2026-12-11); its declared surface left out `Dialog.svelte`, `PersonsView.svelte` and about
  a dozen test and README files, so the gate under-counted its overlap with PLAN-09 and PLAN-13 (landings/PLAN-04.md, L1-2).
- **PLAN-06** waits for PLAN-03 and its configuration-format plan as well (decision (v)): module catalogs and value
  labels are part of a module's complete configuration; its labels come from the configuration, never a message file.
- **PLAN-05 to PLAN-08** — the implementation chain of WS-02 and WS-05, against the mock (mock first, then UI, per the
  owner's rule of 2026-11-25: at most 100 files per pull request). PLAN-05 deliverable 6 (2026-12-14, decision (ak)): the
  service catalog's `data-classes` as `data-class:<id>` references in the register and in the two mock files, as AUN-DIR-5 states
  them (landings/PLAN-02.md, L3-1); 6 deliverables.
- **PLAN-09, PLAN-10** (WS-06 defects) — test first; independent of everything else, may start at once.
- **PLAN-11** tooltip and the seal — independent; shares the kit's test file and the design skill with PLAN-04.
  Shipped (#143, `07ad3f4`, 2026-12-12); its declared surface named `TopBar.svelte`, which it did not touch, and left out
  `IconButton.svelte`, `display.test.ts`, `figures.ts` and its test, `SammReleaseView.svelte`, `DueView.svelte` and
  `configuration.spec.js` (27 files in the diff), so its footprint was wider than its claim on the kit (landings/PLAN-11.md).
- **PLAN-12** keyboard shortcuts — after PLAN-01 (builds on the save key). **Shipped 2026-12-13 as #150** (`ab45d15`, 52
  files, the registry `shortcuts.ts`, the help, deliverable 8 the Tooltip fix; landings/PLAN-12.md): its three-layer read left one
  major (G then 1 to 4 changes an answer on the practice sheet) and two false claims, all three placed into PLAN-20.
- **PLAN-13** user name links the profile — small, independent; shares `TopBar.svelte` with PLAN-11 and PLAN-12.
  Shipped (#137, `31b463b`, 2026-12-11); its declared surface left out `Avatar.svelte`, `AppShell.svelte`,
  `+layout.svelte` and five test and mapping files, so the gate under-counted its overlap with PLAN-11 and PLAN-12
  (landings/PLAN-13.md, L2-1). PLAN-11 declares `TopBar.svelte` and now rebases over the changed top bar and the
  changed `Avatar`; PLAN-12 does not declare `TopBar.svelte` (its overlap note "PLAN-13 (the top bar)" is historical),
  so PLAN-11 and PLAN-12 overlap on `components.test.ts`, the docs, the design skill and the messages, not on the top bar.
- **PLAN-14** SAMM model in German, shown in the installation's content language (decision (l)) — after PLAN-15
  (the terms and the rule for binding texts); an own translation (owner, 2026-12-08), verified with the browser; it
  puts the content-language key into the specification and the mock's fixtures and does not build the migration
  (decision (u)). **SHIPPED 2026-12-14 as #155 (`474f628`)**, `landings/PLAN-14.md`: 85 files; the refusal of a language with no variant is NOT built (the Watch "The content-language key's validation"); PLAN-19 and PLAN-05 are no longer held by it.
- **PLAN-16** SAMM tailoring concept (decision (k)) — documents only, after PLAN-03 (the module-settings format); the
  tailoring is live and per installation (decision (s)); its implementation plans are cut once the owner has reviewed
  it.
- **PLAN-17** administration views (decision (n), split off PLAN-03 by (r)) — documents only, after PLAN-16; its
  implementation plans are cut once the owner has reviewed it. Deliverable 5 (2026-12-13, decision (ak)): the use-case
  pages that still describe the interim writer rule and still list the per-year question (landings/PLAN-18.md, L2-1);
  5 deliverables.
- **PLAN-19** incident report in the content language (decision (t)) — after PLAN-14 (its setting). Deliverable 5 (2026-12-14,
  decision (ak)): the three incident vocabularies the concept closed (severity, kind of a response action, kind of an external
  party) are still open in the register and in the incident concept (landings/PLAN-02.md, L3-2); 5 deliverables. Deliverable 6 (2026-12-14, handle-open, decision (ak)): one false sentence of `web-mock/README.adoc` about a blank `origin` (landings/PLAN-09.md, L3-1); 6 deliverables.
- **PLAN-20** leftovers — the standing leftover plan of decision (ak) (WS-09): a shell test that cannot fail
  (`dev-server.test.sh`), one source for the end-to-end test counts, the keyboard major of PLAN-12's landing (G then 1 to 4 on
  the practice sheet) and the three wrong statements about the keyboard (4 deliverables); it takes the next major, false claim or
  cannot-fail test that fits no other staged plan, while it is staged (2026-12-13). Deliverable 5 (2026-12-14): the false
  citations PLAN-02 left (two rule numbers in four code comments, one definition in `terms.adoc`, one misattributed source in the
  concept; landings/PLAN-02.md, L3-3). PLAN-20 holds 5 deliverables and is full: the next leftover that fits no staged plan
  needs a decision on a second leftover plan.
- **PLAN-21** proposals — the standing collection plan for design proposals (WS-10, operator word 2026-12-14, `handle-open`): a proposal is not a defect, so decision (ak) and PLAN-20 do not carry it. Staged with the proposals C1 to C9 of the ingestion message `data-contracts-ingestion-2026-12-14-001` (now 6 deliverables, documents only; d6 is the per-table Add row wording, operator word 2026-12-14. The first five: one contract per kind of configuration file and the schema/policy split; a named owner and the layout of the configuration area; a severity per rule, a time-boxed exception and drift monitors; a version for category definitions; published schemas and a CI recipe). C10 is PLAN-14's and goes to its mailbox on the operator's word. After PLAN-03 and PLAN-17 (it extends the concepts they settle); it grows up to 8 deliverables while staged and keeps its size once launched.
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to
  PLAN-20 (not landed on 2026-12-08). The UI plans build against the mock with the shapes those specs decided; the
  gaps found here went to that epic's inbox (Decisions, 2026-12-08).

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

## Open Defects

- **PLAN-04's landing facts incomplete** (inbox `combobox-person-picker-007.md`, `landing-check` `complete: false`,
  `missing_keys`: `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, each
  `unknown`; the lane says no finalize step records them yet). The landing was reconciled as far as its facts go. The
  provider re-read (`review-gate` on #133) gives 0 unresolved threads and 0 review-body findings; the handled count is
  not re-verified (the progress file is not readable from here), and `sonar_open_new_issues` is `n/a` (Sonar was not
  composed into the manifest). Same producer gap as PLAN-10's, merged below. Close when the landing producer emits the
  facts (a plan-marshall concern, not this epic's work) or when the owner accepts the gap. (landings/PLAN-04.md)
  **Recurred 2026-12-11** at PLAN-13's landing (`plan-13-user-name-links-profile-016.md`): `review_body_findings_total`
  and `review_body_findings_handled` `unknown` again (its thread count and Sonar count were measured, `0` and `0`; my
  re-read of Sonar is `undecidable` on a merged PR). Third landing in a row. (landings/PLAN-13.md)
  **Recurred 2026-12-11** at PLAN-09's landing (`plan-09-risk-draft-for-every-origin-010.md`, `landing-check`
  `complete: false`, `missing_keys`: `review_body_findings_total` and `review_body_findings_handled`, both `unknown`;
  the thread count `0` and the Sonar count `0` were measured). Provider re-read: `review-gate` on #141 gives 0 threads, 0
  and 0 review-body findings, and the Sonar read at PR 141 gives 0 open issues with the quality gate `OK`. Fourth landing
  in a row. (landings/PLAN-09.md)
  **Recurred 2026-12-11** at PLAN-15's landing (`plan-15-code-structure-and-names-009.md`, `landing-check` `complete:
  false`, `missing_keys`: `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled`, all
  `unknown`; the lane says "no finalize step records them yet" and that the merge went through the plan's own pre-merge
  gate, not the runbook lane's `review-gate`). Fifth landing in a row, and the first where the provider's reading differs
  from "nothing": `review-gate` on #135 reads 3 review-body findings, 0 handled. (landings/PLAN-15.md)
  **Recurred 2026-12-12** at PLAN-11's landing (`plan-11-tooltips-and-guidance-021.md`, `landing-check` `complete:
  false`, `missing_keys`: `effort`, `unresolved_review_threads`, `review_body_findings_total`,
  `review_body_findings_handled`; the first three review keys `unknown` again, and `effort` `unknown` because the plan's
  status carries no effort stamp). Sixth landing in a row. Provider re-read: `review-gate` on #143 gives 0 unresolved
  threads, 0 review-body findings, `merge_allowed: true`; the handled count is not re-verified. (landings/PLAN-11.md)
  **Recurred 2026-12-13** at PLAN-18's landing (`plan-18-repository-topology-004.md`, `landing-check` `complete: false`,
  `missing_keys`: `review_body_findings_total`, `review_body_findings_handled`, both `unknown`; `sonar_open_new_issues`
  `n/a` because `sonar-roundtrip` is not in the plan's manifest). Seventh landing in a row, and the second where the
  provider reads more than the lane did: `review-gate` on #149 gives 0 unresolved threads and **1 review-body finding, 0
  handled** (coderabbit, `additional-1`; text not read). (landings/PLAN-18.md) **Carried over 2026-12-13** from the
  closed epic `quality-improvements` (inbox `quality-improvements-001.md`, verbatim in the archived message): the same
  gap in its PLAN-12, PLAN-20, PLAN-21, PLAN-22 and PLAN-23 landings (the two review-body keys, or `total_tokens`,
  `model` and `effort`, `unknown`; and `sonar_open_new_issues=n/a` where `runbook_lane resolve` reads `sonar
  not_configured` for a project Sonar analyses, `cuioss_Audit-Notary`, with 0 issues and the gate OK measured); owner:
  plan-marshall. **Recurred 2026-12-13** at PLAN-12's landing (`plan-12-keyboard-shortcuts-016.md`, `complete: false`,
  `unresolved_review_threads`, `review_body_findings_total`, `review_body_findings_handled` `unknown`; `sonar_open_new_issues`
  `0`): the eighth landing in a row; the provider reads 0 threads, 0 body findings, `merge_allowed: true` (landings/PLAN-12.md).
  **Recurred 2026-12-14** at PLAN-02's landing (`plan-02-choices-and-tags-concept-014.md`, `complete: false`,
  `review_body_findings_total`, `review_body_findings_handled` `unknown`; `sonar_open_new_issues` `n/a`): the ninth; here the
  provider reads 1 body finding, 0 handled, `merge_allowed: false` (landings/PLAN-02.md), so the `unknown` hid a finding.
  **Recurred 2026-12-14** at PLAN-14's landing (`plan-14-samm-model-in-german-018.md`, `complete: false`, `effort`,
  `review_body_findings_total`, `review_body_findings_handled` `unknown`; `sonar_open_new_issues` `n/a`): the tenth; the provider
  reads 0 unresolved threads, 0 body findings, `merge_allowed: true` (landings/PLAN-14.md).
  **Merged here (PLAN-10's entry, inbox `asciidoc-preview-tables-018.md`):** its `landing-check` was `complete: false`
  with `review_body_findings_total`, `review_body_findings_handled` and `sonar_open_new_issues` `unknown`; the lane said
  no lifecycle step records them; the provider re-read gave 0 unresolved threads and 0 review-body findings and the
  `sonar-build` check passed; a manual paste from that plan could still have added the Sonar count. (landings/PLAN-10.md)
  **Decided 2026-12-11 (orchestrator, confidence 86 against threshold 70, `## Decisions` entry of that date):** one entry
  for the one gap — `emit-landing.md:299-303` has the counts only as placeholders and states no source, while
  `runbook_lane.py:4910-4911` computes all three in the `review-gate` verdict. The follow-up is the plan-marshall lesson
  `2026-12-11-12-001` (filed; no plan staged). The entry stays open until plan-marshall sources the counts at emit time
  or the owner accepts the gap.
  - [keep: open_item — one producer gap across PLAN-04, PLAN-10 and PLAN-13; open until it is fixed or accepted]
- **`corpus dependencies` reads seven specs as unreadable** (found 2026-12-11 at PLAN-09's emit): PLAN-03, -05, -06,
  -07, -08, -17 and -19 answer `dependency declaration unreadable` and are sequenced as `indeterminate`, although their
  `- Depends on:` bullets are well formed. The seven are exactly the seven whose `## Claim Labels` hold a verdict
  stamped by `ui-extensibility/cleanup` with evidence beginning "depends on PLAN-…" (`evidence:.*depends on` counts 1 in
  each of them and 0 in the eight that parse); the reader's attempt rule is the likely mechanism (lesson
  `2026-12-11-18-001`, plan-marshall). Nothing was wrongly admitted: each of the seven waits on a plan that has not
  landed. It becomes a wrong reason once those land. Workaround, only on the operator's word: re-stamp the seven
  verdicts with evidence that does not open with the label words. (`corpus dependencies`, `plans/PLAN-19-…md:117`)
  - [decided: handle-open 2026-12-14, 92% > 90 — the trigger is gone here: `corpus dependencies` run in this turn reports 0 indeterminate and 0 unreadable; no staged spec carries the evidence text any more. The entry stays as the pointer to lesson `2026-12-11-18-001` (plan-marshall's reader). See Decisions 2026-12-14 handle-open]
  - [keep: open_item — a plan-marshall reader defect; owner plan-marshall, held with the lessons]
- **The interim writer rule survives in two use-case pages** (from PLAN-15's landing, L3-1, major; reported to the
  operator 2026-12-11): `doc/use-cases/09-categories.adoc:21-23` and `doc/use-cases/10-operations.adoc:276-279`
  describe the interim that `ADR-0007:213-214` makes the permanent rule; AUN-CONF-5 no longer carries an interim
  paragraph (both lines re-read at `c0cf02f`, 2026-12-13). **Placed 2026-12-13** (operator's standing rule, Decisions
  (ak)) into **PLAN-17**, deliverable 5 (its surface claims both pages), together with PLAN-18's L2-1 (the per-year
  open question listed at `06-incidents.adoc:50-53`, `10-operations.adoc:117-119`, `UseCases.adoc:273-275`).
  (landings/PLAN-15.md, landings/PLAN-18.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — already placed: PLAN-17 deliverable 5 and its Done-when still carry it (`PLAN-17…md:82`, `:118`); the false statements stand at `09-categories.adoc:21-23` and `10-operations.adoc:276-279`, re-read. Open until PLAN-17 lands]
  - [keep: open_item — folded into PLAN-17 deliverable 5; closes when PLAN-17 lands and says it fixed both pages]
> ↪ Archived to history.md § "PLAN-15 landing: ADR-0007's inventory of structure held in code (closed defect)" — answered by ADR-0008 (PLAN-18, #149, 2026-12-13).
- **The stale "user menu" alt text** (`doc/concepts/web-app.adoc:57`): routed 2026-12-11 into PLAN-15's mailbox; PLAN-15
  shipped without acting on it and the line still reads "user menu" (profile link plus a separate sign-out button since
  PLAN-13). A one-line documentation fix; fold only on the operator's word. (landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14, 96% > 90 — widened and placed under (ak) into PLAN-03 deliverable 6: "user menu" is false in three places (`web-app.adoc:57` alt text, `web-app-shell-layout.svg:48`, `01-access.adoc:157`); the top bar holds a profile link and a separate sign-out button (`TopBar.svelte:83-99`). Open until PLAN-03 lands. See Decisions 2026-12-14 handle-open]
  - [keep: open_item — armed until PLAN-03 deliverable 6 lands]
- **A dialog whose first focus is an `IconButton` needs two Escapes** (from PLAN-11's landing, L3-1, major; reported to the
  operator 2026-12-12; re-read at `Tooltip.svelte:239-245` and `:294-296` at `07ad3f4`): the tooltip's `onfocusin` sets
  `focusIn` for any focus, with no `:focus-visible` test (the followFocus holder has one at `:152`), so the close
  `IconButton` of a freshly opened dialog shows its tooltip; the capture-phase Escape handler then cancels the key, and the
  dialog closes (or asks to discard) only on the second Escape. A click or tap on an `IconButton` leaves the tooltip open
  until blur (L3-2). Only `configuration.spec.js` was adapted; any other suite that presses Escape with an `IconButton`
  focused is exposed, and that is not shown by reading. A fix plan, or a fold (a candidate: PLAN-12, held, whose surface
  carries `Dialog.svelte`, `Button.svelte` and the Escape rule), only on the operator's word. (landings/PLAN-11.md)
  **Folded 2026-12-12 (operator, "Fold"):** into PLAN-12. PLAN-12 was already running when the word came, so its spec is
  not edited; the defect, the two files and the expected tests went to its mailbox as a finding
  (`inbox/to/plan-12-keyboard-shortcuts/ui-extensibility-001.md`) with the surface to add (`Tooltip.svelte`,
  `components.test.ts`, `configuration.spec.js`).
  **Narrowed 2026-12-13** (PLAN-12 shipped as #150; landings/PLAN-12.md, L2-1, re-read at `Tooltip.svelte:305-307`,
  `Dialog.svelte:105-110`, `keyboard.spec.js:34-44`): the tooltip now shows on its own focus only for keyboard focus, so a
  dialog opened by a click or a tap closes on the first Escape (shown by reading; the Playwright specs were not run). A dialog
  opened by a KEY (`?`, Cmd/Ctrl+K, Return on an act) puts its first focus on the close act by script, that focus is
  keyboard focus, and the first Escape still only dismisses the tooltip; the lane pinned this as intended in its own e2e
  (WCAG 1.4.13, the tooltip is dismissible). The two statements that said otherwise (`web-app/README.adoc:210`,
  `Tooltip.svelte:63-66`) are PLAN-20 deliverable 4. Whether a key-opened dialog should show the tooltip of its close act is
  the operator's design question.
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — the wrong statements are placed in PLAN-20 deliverable 4 (re-read: `web-app/README.adoc:210`, `Tooltip.svelte:63-66`); the key-opened design question stays with the operator]
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the behaviour stays (a key-opened dialog shows the tooltip of its close act; the first Escape dismisses it, the second closes the dialog), and only the two wrong statements are fixed, in PLAN-20 deliverable 4. Follow-up named: PLAN-20 (emitted, not launched); no plan for a behaviour change]
  - [keep: open_item — armed until PLAN-20 deliverable 4 lands]
- **Three plan-marshall lessons of PLAN-18 are held, and one review-body finding of #149 is unread** (analyze of
  2026-12-13): the candidate lessons `plan-18-repository-topology-001` (a review-bot fix loop does not converge while each
  fix adds a rule: after the second round on one rule, ask the operator whether the rule should exist), `-002`
  (inline review rounds leave head-bound step records stale, and `loop-back close` refuses with `close_head_not_validated`
  until the step is re-marked at the live head) and `-003` (`fetch_findings` files nothing for a review bot's follow-up
  inside an existing thread, `count_stored: 0`) are plan-marshall's; `manage-lessons add` refused them with `wrong_store`
  and the guard is not bypassed, so they stay queued in `inbox/` (not consumed) with their bodies staged in
  `.plan/temp/analyze/new-c.md`, `new-d.md`, `new-e.md`. The earlier route the operator named for such lessons (inbox
  items in the plan-marshall repository's `lessons-routing` epic, pulled first) is a write into another repository and
  waits for the operator's word again. The provider's `review-gate` on #149 reads 1 review-body finding, 0 handled
  (coderabbit, `additional-1`); its text is third-party and not read, like the three of #135. (landings/PLAN-18.md)
  **Grown 2026-12-14** (PLAN-02's landing, landings/PLAN-02.md): nine more plan-marshall candidate lessons are held, none consumed:
  `plan-02-choices-and-tags-concept-001` (`parse_row_scope` cannot read `verify -Ppre-commit`, so the build-verdict tie costs a second full
  build), `-002` (`ci_verify` reports a harmless `decision_log_error` on every green firing), `-003` (a dispatched leaf must record its
  own terminal step; a dispatch prompt may not suppress it), `-007` (`manage-change-ledger` called with flags no verb declares), `-008`
  (`build-decision` called with `--canonical`), `-009` (the no-progress guard reclassifies a legitimate `escalate_ask` as an error),
  `-010` (derive the phase-5 verification steps of a documents-only outline from its declared files; 13 builds and 2.99M tokens for a
  documents-only plan), `-011` (log the build-server wait once per state change, not once per poll: about 200 lines per wait) and `-012`
  (fold dispatch-boundary duration and tool uses into the 5-execute metrics row). **15 lessons now wait for the route** (inbox
  `plan-18-…-001..003`, `plan-12-…-013..015`, `plan-02-…-001..003`, `-007..012`). The two project-local ones were filed
  (`2026-12-14-11-001` a schema block of `rest-api.adoc` is web-mock test input; `2026-12-14-11-002` the restatement sweep, with `-005`
  folded in). The provider's `review-gate` on #154 adds a third unread review-body finding (coderabbit, `additional-1`, 0 handled):
  **three findings (#135: 3, #149: 1, #154: 1) wait for the operator's word to read them.**
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the 15 held lessons were routed to the `lessons-routing` epic of the plan-marshall repository as `ui-extensibility-003` to `-017` (kind `candidate-lesson`, all 15 valid in `inbox list`), committed there as `521018c41` on its ledger worktree (local, not landed or pushed; that epic's own land carries it), and archived here. Nothing held remains in this inbox. The three unread review-body findings (#135: 3, #149: 1, #154: 1) stay open]
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the review-body findings of #135, #149 and #154 were read through the untrusted-ingestion path (reader `execution-context-reader-level-3` over raw files of `github_pr fetch-comments`, each of the 11 candidate structs passed `validate_struct`; the orchestrator read only the validated summaries) and triaged at `main` by re-reading the cited places. 8 of 11 are closed by later text: configuration.adoc:620 (the general rule: no off marker on any other list), authentication.adoc:247-248 and deployment.adoc:117-122 (who may push to configuration main, and the path scope not enforced yet), admin-configuration-saved.json:204-225 (`off: true` in the saved fixture), the "only writer" sentence is gone from application-architecture.adoc, rest-api.adoc:4172 (retentionEnd covers a rollover) and :6383 (the interim location), rest-api.adoc:1974 (the five catalogs until the request is served). Three are not shown closed and are minors in the landing records, none a leftover under (ak): #154 deployment.adoc:104-113 (no manual rotation procedure; the page says so truthfully), #135 ADR-0007 duplicates the path list of configuration.adoc:64-66 (not located again), #149 data-protection.adoc:177 (the quoted move guard is not found at `main`; configuration.adoc:251 now refuses a placement change after apply, so most likely overtaken, not confirmed). The provider's `body_findings_undisposed` count stays: posting a disposition needs a plan lifecycle or the operator]
  - [keep: open_item — closed except the provider-side disposition count of #135, #149 and #154]
- **The review policy and `AGENTS.md` rule 6 disagree** (PLAN-02's lane, candidate `-013`, 2026-12-14): rule 6 says the plan hands
  the pull request over only when `coderabbit` has reviewed THE HEAD THAT IS MERGED and "an earlier reviewed head is no exemption";
  the operator told PLAN-02's run twice that one `coderabbit` review on record is enough, and the manifest still carried
  `re_review_on_branch_cleanup: true`, `re_review_on_timeout: ask`, `re_review_await_timeout_seconds: 600`, so the run waited for a
  review it did not need. PLAN-18 (#149) and PLAN-02 (#154) merged with an unreviewed final head on the operator's ruling; PLAN-12's
  lane reports a review of its merged head. A decision for the owner: relax rule 6 and the re-review settings (one review of the pull request
  suffices), or keep rule 6 and record the operator's override as an exception. The orchestrator changes neither `AGENTS.md` nor
  `.plan/marshal.json`.
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — rule 6 is relaxed to "at least one `coderabbit` review on the pull request and no unresolved thread", and `re_review_on_branch_cleanup` goes to `false`. Follow-up named: a chore pull request of the operator that edits `AGENTS.md` rule 6 and `.plan/marshal.json` (`re_review_on_branch_cleanup`, and the knob `decision_confidence_threshold` 70 already edited there); the orchestrator edits neither. Until it merges, a plan-marshall run still waits per the manifest]
  - [keep: open_item — armed until the operator's chore pull request has merged]

## Watches

- **The library's tag, catalog-listing and person-search contract** (libraries-iteration-2 PLAN-18 to PLAN-20 and the
  requirements sent on 2026-12-08): the REST rows of PLAN-02 are `PROVISIONAL` until the library lands them; re-check
  at each landing of those plans and at PLAN-05's outline. (history.md:413-415)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`, the library's reply; its statements about the library's
  own plans are its own and are not checked here): R1 to R5 are all taken, none implemented. R1 (link field restricted
  to named catalogs) is in the library's PLAN-20, deliverable 5, written down first by its PLAN-18; open before code:
  the schema keyword's name (this epic uses `x-catalog`), which the library asks its owner. R2 to R5 (per-language name
  and description, declared order of a catalog's entries, a text criterion in `PersonQuery` and `CatalogQuery` over name
  and stored initials, sub-teams) are in its PLAN-19, deliverable 6; the plain `name` and id order stay the fallbacks, and
  `anyMembership` matches the named team only unless `includeSubTeams` widens it along `parent`. The library's order:
  its PLAN-18, PLAN-22, PLAN-03, PLAN-19, PLAN-20, PLAN-23, PLAN-24; each landing is reported by a further message. Until
  then the REST rows stay `PROVISIONAL`. Re-check the keyword name at PLAN-05's outline: a name other than `x-catalog`
  changes every spec of this epic that uses it.
  - [keep: open_item — those plan ids are libraries-iteration-2's; armed until the library lands them]
- **Library requirements R6 and R7** (decisions (x), (z)), sent to `libraries-iteration-2` on 2026-12-09: path-scoped
  allowed signers; the REST-style link grammar with logical aliases mapped to a repository and a path. PLAN-18 marks
  the parts that depend on them; re-check at PLAN-18's outline and before the topology epic is staged.
  **R7 amended** (2026-12-09, owner "yes"): the rollover — an alias mapped to several repositories by date — and the
  assessment link by ULID, as revision 2 of `audit-notary-ui-extensibility-002.md` in `libraries-iteration-2`'s inbox. (history.md:419-423)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`): both are taken, neither decided, neither implemented.
  R6 is in the library's new PLAN-23 with three owner questions in its first deliverable (the form of the restriction,
  which changed paths count, the store's reaction); this epic's expectation (the store stops reading at the last good
  commit, reports the offending commit, an administrator repairs it with a revert) is only the proposal PLAN-23 puts to
  its owner. R7 is in the library's new PLAN-24 with four owner questions in its first deliverable (whether the old link
  form is dropped without a transition, the grammar of a nested link and what `#fragment` becomes, how a link resolves
  across a rollover, what the retention listing returns); the library deletes nothing. The rotation note is the third
  ADR of the library's PLAN-18 (decision D15). R7 reaches code last. PLAN-18 of this epic keeps marking the dependent
  parts as open; its rollover ADR waits on the first deliverable of the library's PLAN-24.
  - [keep: open_item — PLAN-23 and PLAN-24 are libraries-iteration-2's; armed until the library lands them]
- **The German SAMM translation's quality** — the owner reads the glossary and samples of PLAN-14's file in its pull
  request; an official German translation appearing upstream (an `i18n-DE` repository) replaces it — at PLAN-14's
  outline and landing. (history.md:424-426)
  - [update 2026-12-14: PLAN-14 shipped (#155); the landing lists three owner decisions in the PR body: the `content-language` key and its default `en`, the rule that a model version with no variant in the content language shows its official original, and the doubtful German translations. None is answered in the ledger yet; the operator reads the PR body]
- **The content-language key's validation is not built** (PLAN-14's landing, L2-1, major; landings/PLAN-14.md): the Done-when "a language without a
  model variant is refused" was not delivered. `configuration.adoc:277-278` says so itself ("The rule on `content-language` is not built yet"), and the
  only guard is a static enum `[en, de]` in the mock's schema fixtures, kept in line with the model files by a test (`rest-api.adoc:6122-6126` says a
  further language needs no change of the key, which the static enum contradicts: L3-6). Owner: the configuration-format implementation plan cut from
  PLAN-03 (not staged); PLAN-21's deliverable 1 (one contract per kind of configuration file) is its natural neighbour. Decision (ak) does not place it:
  it has an owner, and the pages state the gap truthfully.
  - [keep: open_item — armed until the configuration-format implementation plan is cut and builds the validation]
- **Review-bot capacity and the merged-head rule** (from PLAN-04's landing, #133, 51 files, about 4,258 changed
  lines): CodeRabbit never reviewed the merged head `6f9fede` (its last review is of `990e94d`; its check on the head
  said "Review rate limited"), and Sourcery refused the diff over its 150,000-character cap. `AGENTS.md` (Git
  Workflow, step 6) asks for a review of the merged head; the merge was the operator's explicit exception
  ("having at least one CodeRabbit review is enough"), and the participation predicate recorded no merge
  authorization, so the merge record reads as clean (lesson `2026-12-11-07-002`). The spec's size rule counts files
  (100), the bots' limits count characters and quota, so a plan under 100 files can still exceed both. PLAN-13 (#137,
  18 files) held the rule — CodeRabbit reviewed its merged head `d4abc4d` after the hourly window was waited out (the
  lane's claim, not read here) — at a cost of 228,065 tokens for a backgrounded wait and about 1.1M for the cycle
  (lessons `2026-12-11-09-004`, `2026-12-06-19-010`). PLAN-09 and PLAN-15 face the same limits: at each landing, read
  whether the merged head was reviewed and record an operator exception as one; for a plan near the size of #133, ask
  at its outline whether to split it. (landings/PLAN-04.md, landings/PLAN-13.md)
  **PLAN-09 (#141, 23 files) is the second operator exception** (2026-12-11): CodeRabbit reviewed `0a56b7d` and never
  the merged head `32da711` (rate limited again; the guarded re-review refused with `review_on_record_done`, and the
  barrier logged "clean" regardless — lesson `2026-12-11-07-002`, now with the re-review refusal). The operator waived
  the rule ("land and finalize"). (landings/PLAN-09.md)
  **PLAN-15 (#135, 40 files) is the third operator exception** (2026-12-11): the merged head `b52494b` was never reviewed
  (CodeRabbit refused the trigger for its review limit; the check on the head reads `SKIPPED`; the last review covers
  `e3cb371`); the owner decided to merge, as the rule intends ("the plan stops and reports"). It also spent the whole
  loop-back budget (6 of 6, three rounds granted) and 60 percent of its tokens in finalize (lesson `2026-12-11-07-001`).
  After the merge the provider reads **three CodeRabbit review-body findings, none handled** (`review-gate`:
  `body_findings_undisposed`). Their text is third-party and was not ingested: reading them (through the reader and
  `validate_struct`) needs the operator's word.
  **PLAN-11 (#143, 27 files) read 2026-12-12:** the landing says CodeRabbit reviewed the merged head `ea90b58` (the lane's
  claim, not checked at the provider here); the merge went through the merge queue (`pr queue-state`: merged as `07ad3f4`,
  `merge_group` run `success`) and `review-gate` reads 0 threads and 0 review-body findings, so no operator exception is
  recorded. It spent three review rounds and four loop-backs from finalize (about 53 percent of its measured tokens; lesson
  `2026-12-12-16-001`). No staged plan faces the rule now; PLAN-18, running, is the next one. (landings/PLAN-15.md, landings/PLAN-11.md)
  - [keep: open_item — armed until the three review-body findings of #135 are read or accepted and PLAN-18's landing is read against the merged-head rule]
- **PLAN-07 and PLAN-08 reuse the Combobox's multiple mode** (from PLAN-04's landing, L2-1 and L3-3): the component
  announces nothing itself — the caller says the end states (the count, nobody matches), as `PersonPicker` does
  (`:333-342`) — and the chip list is keyed by value, so a `values` array with a duplicate throws `each_key_duplicate`
  in development. Check at each outline that the tag caller announces and de-duplicates its values.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep armed: the latent key is still there (`Combobox.svelte:351`, keyed by `entry.value`); no spec sentence yet binds the PLAN-07/08 outlines to it]
  - [keep: open_item — armed until PLAN-07 and PLAN-08 have outlined their tag callers]
- **The sweeps on `main` after #133** (from PLAN-04's landing): the PR left the full end-to-end run and the
  accessibility and theming sweeps (`a11y-sweep.spec.js` changed) to CI after the merge, and no run on `main` was
  observed from here. Run `/e2e-sweep-findings` once a run on `fe2d086` exists, before PLAN-11 or PLAN-12 start on
  the same kit. PLAN-13 (#137, `31b463b`) left its sweeps to CI the same way, and its change reaches every view (the
  top bar) and the shared `Avatar`, so read the run after `31b463b` too. PLAN-09 (#141, `dd2c0b3`) left its sweeps to CI
  the same way and changed `RenderedHtml.svelte` (the report preview's tables), so read the run after `dd2c0b3` as well. PLAN-15 (#135, `233aea2`) changed `CategoryOverview.svelte` (a displayed state)
  and the configuration editor's generated form (the `off` member), and its lane ran neither the e2e specs nor the design
  critique in execute (CI covered the e2e run), so read the run after `233aea2` too. PLAN-11 (#143, `07ad3f4`) left its sweeps to CI the same way and changed `IconButton`, the rail and the maturity seal
  (every view), and added open-tooltip rows to `a11y-sweep.spec.js`, so read the run after `07ad3f4` as well.
  (landings/PLAN-04.md, landings/PLAN-13.md, landings/PLAN-09.md, landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14 (operator word, proposal 1) — the runs were read through `ci`: six consecutive red runs (`fe2d086` to `ab45d15`; last green `e5c4f14`), four failing sweep tests in the latest (keyboard walk `categories.new` and `categories.document` since #133; the retirement-question dialog since #143; the collapsed rail entry tooltip at `ab45d15`), one flaky release-theme test. The operator started `/e2e-sweep-findings` in a separate window; findings it cannot fix by surface come back to the leftover rule (ak)]
  - [keep: open_item — armed until the sweep on `main` is green or each finding has an owner]
- **The account link's name and hover text** (from PLAN-13's landing, L3-1, L2-3): below 1024 px the account link is the
  avatar alone; its accessible name does not contain the initials, the native `title` is gone, and nothing draws
  `aria-current` for a sighted user. PLAN-11 (tooltips) has the avatar-only link in its re-grounded survey. A small fix
  plan only on the operator's word. **Routed 2026-12-11 (operator: attach to a plan working in the area):** PLAN-11 is
  running and has `TopBar.svelte` open, so its spec is not edited; the three points went to its mailbox as a finding
  (`inbox/to/plan-11-tooltips-and-guidance/ui-extensibility-001.md`), for its deliverable 3 or to be named in its
  landing. The one-name question (profile or entry) went to PLAN-07 deliverable 2. (landings/PLAN-13.md)
  **Read 2026-12-12 at PLAN-11's landing (#143):** its diff (27 files) touches neither `TopBar.svelte` nor `Avatar.svelte`,
  and its landing names `Avatar` (native `title`) as a follow-up, so it took none of the three points; the mailbox message
  was not acted on. (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — entry partly stale, corrected: the link now carries `aria-label` and `aria-current` (`TopBar.svelte:83-95`) and no native `title`; what stays open is whether a sighted user sees the current state. Minor, keep]
  - [keep: open_item — PLAN-11 took none of the three points; armed until a plan touches the top bar or `Avatar`, or the operator asks for a fix plan]
- **PLAN-11's unfinished sweep** (from its landing, L1-3, L2): about 20 lens views were not surveyed for hidden information
  (Welcome, Scope and Practice sheets, Gaps, Documents, Threat models, Incidents, ISMS, Risks, Catalogs, Reports, Compare,
  Risk register, Configuration, Persons, Profile); the native `title` remains on `Avatar.svelte` (`labelled`) and
  `GapStrip.svelte` (its tests assert the native `title`); the seal-versus-table test runs on one fixture in English only,
  and the end-to-end check runs on `/samm/payments/2026-q4`, not the `/samm/shop/2026-q4` the spec names. A follow-up
  survey is a plan only on the operator's word; PLAN-07, PLAN-08 and PLAN-12 each add controls that may need the tooltip.
  (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: native titles remain at `Avatar.svelte:31` and `GapStrip.svelte:43`; whether to survey the other views is the operator's]
  - [keep: open_item — armed until the operator stages a survey plan or accepts the gap]
- **The mock answers no `GET /api/v1/directory/me` for `local` and `no-rights`** (from PLAN-13's landing, L2-4, lesson
  `2026-12-11-09-006`): those users reach the profile only as "Something went wrong. Try again.", and a real server
  that also answers 404 for a local account would leave them in a retry loop. Owner decision: add the route to
  `local.json` and `no-rights.json`, or state in the specification what those users see; then a small plan.
  Re-read 2026-12-11 (`handle-open`): a search of `web-mock/src/main/resources/scenarios/` finds a top-level
  `GET /api/v1/directory/me` in eight scenarios and none in `degraded`, `local`, `login-trouble`, `no-rights` and
  `release`, so the gap is five scenarios, not two (`login-trouble` has no signed-in profile to open). (landings/PLAN-13.md)
  **Decided 2026-12-11 (operator, proposal 1 of `handle-open`; `## Decisions` entry of that date):** add the route to the
  mock scenarios that have a signed-in user (`local`, `no-rights`, probably `release` and `degraded`; `login-trouble`
  stays out) with the scenario-coverage test lesson `2026-12-11-09-006` asks for, as one small plan. The specification row
  for what a real server answers for a local account is NOT part of it. **Routed (operator, 2026-12-11): no plan of its
  own — folded into PLAN-07** (deliverable 1 for the fixtures, deliverable 4 for the scenario-list test; surface lines
  for `local`, `no-rights`, `release` and `degraded` added).
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (`directory/me` four times in the spec); open until PLAN-07 lands]
  - [keep: open_item — folded into PLAN-07's spec; closes when PLAN-07 ships the route and its test]
- **`personName` falls back to the pseudonym** (from PLAN-04's landing, L3-4, `services.ts:181`): a conforming server
  never sends a bound or unbound row without a name, so it is not reachable today, but AUN-DP-5 fails open there. Fold
  into the next plan that touches `services.ts` only on the operator's word. **Folded 2026-12-11 (operator: attach to a
  plan working in the area):** into PLAN-07 deliverable 3 (it edits `PersonPicker.svelte`; `forms/services.ts` and
  `pickers.test.ts` are on its surface); re-read at `services.ts:180-182`, still `person.name ?? person.pseudonym`.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (spec carries `personName`); `services.ts:181-182` unchanged; open until PLAN-07 lands]
  - [keep: open_item — folded into PLAN-07's spec; closes when PLAN-07 ships]
- **PLAN-12 and the save key** (from PLAN-01's landing, L3-3): the save-key predicate is duplicated in
  `Dialog.svelte:182-189` and `AppShell.svelte:64-75` (re-read 2026-12-11: same, lines moved) and matches `event.key` only (a non-Latin layout is not
  covered, not shown by reading). PLAN-12's registry takes the key over; check at its outline that it keeps one
  predicate and decides key against code. **Folded 2026-12-11 into PLAN-12's spec** (deliverable 2: one predicate in the
  registry, key against code decided and said; deliverable 5: the keyboard test gaps of PLAN-01's landing — Return in a
  text area, `isComposing`, the save key in a removal question — and PLAN-13's layout hand-over test).
  (landings/PLAN-01.md)
  **Closed 2026-12-13 [decided: handle-open 2026-12-14, 97% > 90, retired on a positive account — #150 `ab45d15`, symbol `SAVE_KEY` at `shortcuts.ts:175`, bound at `:192` and `:194`, re-read this run]:** PLAN-12 shipped as #150 and kept one predicate (`SAVE_KEY`, `shortcuts.ts:175`; the two older predicates are
  gone, key against code decided in the registry; landings/PLAN-12.md). The two layer-3 minors of that landing about
  `StageTabs` and Cmd/Ctrl+S on sheets without a save act stay in the landing record.
- **PLAN-09's two minors worth a word** (from PLAN-09's landing, L3-1 and L3-5): `web-mock/README.adoc:2656-2663` says an
  origin "that has no key is drafted from the answers, not answered `422 REQUIRED`", while a blank origin (`?origin=`)
  has no key either and does answer `422 REQUIRED` (`README.adoc:2294`) — the one CodeRabbit comment the lane left
  unfixed, verified by reading; and in a five-column report-preview table the header "Reference" breaks as "Referenc/e"
  at 320 and 390 px (`RenderedHtml.svelte:132`: the floor keeps a short word whole, not a nine-character one). Both are
  minors and stay in the landing record; a fix plan, or a fold into a staged spec that already declares the file
  (`web-mock/README.adoc` is on PLAN-14 and PLAN-19; the report preview is PLAN-19's), only on the operator's word. The
  other six minors (twin disagreement on odd data, the consistency test's population-wide non-vacuity, the 320 px
  test, the unnamed plan in `testing.adoc:237`) are in `landings/PLAN-09.md` only. (landings/PLAN-09.md)
  - [decided: handle-open 2026-12-14, 94% > 90 — minor (a), the README contradiction, placed under (ak) into PLAN-19 deliverable 6: `README.adoc:2660` gives `?origin=` (blank) as an origin that is drafted, while `:2294` and `RiskDraft.java:30,117` answer 422 REQUIRED for it, so `:2660` is the wrong sentence. Minor (b), "Referenc/e", stays a watch. See Decisions 2026-12-14 handle-open]
  - [keep: open_item — armed until PLAN-19 deliverable 6 lands and the operator decides on (b)]
- **PLAN-15's minors worth a word** (from PLAN-15's landing): the schema member `off` makes the generated configuration
  editor show a boolean per category row, and the label key `category.configuration.audit-notary.field.categories.off`
  does not exist in `messages_en.properties` or `messages_de.properties` (re-read: 0 matches; the sibling keys `.id` and
  `.exclude-kinds` exist), so the editor shows the raw name `off` where a label is missing (the leaf's reading of
  `forms/texts.ts:4,33`, not re-read). A small message-file fix; PLAN-11 and PLAN-12 both carry the message files, and a
  fold needs the operator's word. Beside it, the specification contradicts itself on the path scope of an
  administrator's commit (enforced by the application, and "not enforced until the library has it"), leaves "written
  completely" undefined, and leaves the bare word *category* without a ruling; AUN-GEN-7 names no verification. All
  minors, kept in `landings/PLAN-15.md`. PLAN-02 and PLAN-03 rewrite those pages and are the natural place to settle
  the three wording points. (landings/PLAN-15.md)
  - [keep: open_item — armed until the operator folds the label key into a plan or accepts it, and PLAN-02 and PLAN-03 outline]
> ↪ Archived to history.md § "PLAN-04 and the dialog's Escape (closed watch)" — settled at PLAN-04's landing; PLAN-04 is shipped and its Escape rule is covered by the Chromium e2e. (The open IconButton Escape defect is the Open Defects entry, folded into PLAN-12.)
- **Carried over 2026-12-13 from `quality-improvements`: UA-110, the focus ring of the first list column** (inbox `quality-improvements-002.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-002.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `.triage__column--list` (`TriagePage.svelte:209-216`) sets `overflow-y: auto` and no `padding-inline-start`, so the 4 px focus ring of the row control (`RowLink.svelte:61-63`, `--focus-ring` `tokens.css:199`) is clipped on the left, and on the top of the first row and the bottom of the last (a leaf reading of CSS Overflow 3, re-read of the CSS at `c0cf02f`; no capture). The existing UA-110 test checks the column head, not the rows (`mobile.spec.js:2944-3010`). Minor: the ring stays visible on the other edges. Decision of the closed epic stands: fold into the next change of `TriagePage.svelte`; no staged plan claims it.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `TriagePage.svelte:209-216` has `padding-inline-end` only, no start padding; no staged plan touches the file]
  - [keep: open_item — owner of the choice: the operator; none of the staged plans touches `TriagePage.svelte`]
- **Carried over 2026-12-13 from `quality-improvements`: Playwright in CI: the default target's cadence and flake reading** (inbox `quality-improvements-003.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-003.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Standing decision of the closed epic (2026-12-08): the default end-to-end target runs on every push to `main` that touches the web code, non-gating (`e2e-sweeps.yml`, `continue-on-error`); no merge-queue or pull-request gate. Four push runs read green (`47956734685`, `48026453758`, `48094361024`, `48135092707`), about 17 to 26 minutes each; `counts.flaky` was never read (the artifact `e2e-sweeps-default`). WHAT WOULD CHANGE IT: a red default job on a push, or about ten runs read with `counts.flaky`. The runs `05b3bd1`, `3850bb3` and the merge-queue run `48025431589` were never read.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — factual correction: the default job is `continue-on-error` on a push (`e2e-sweeps.yml:65-71`), so its green conclusion is no evidence about flakiness; read `counts.flaky` of the artifact instead. Keep]
  - [keep: open_item — owner of the read: the operator gives run ids (`gh run list --branch main`) or reads `counts.flaky`]
- **Carried over 2026-12-13 from `quality-improvements`: The configuration rights test can time out (the `forms/` trigger)** (inbox `quality-improvements-004.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-004.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `views/configuration/configuration.test.ts` rights test: 46 percent of its time is the form kit's open and save; a change of `forms/` is the only remedy. TRIGGER (operator, 2026-12-05): stage a `forms/` plan only when a test times out or runs above 7.5 s in CI or at a load of 40 or more; `slowTestThreshold: 7_500` is set, and two `main` push runs showed no slow line (a weak reading: the reporter's single-test line was not checked).
  - [keep: open_item — no plan; the trigger stages it; read the Vitest step of the next CI runs]
- **Carried over 2026-12-13 from `quality-improvements`: Owner point 168 remainder: the Owner-role picker says 'The list could not be loaded.' in the mock** (inbox `quality-improvements-005.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-005.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  The fold of the configuration page is done (q-i PLAN-22). The note is a known limit of the mock, asserted on purpose (`web-e2e/tests/configuration.spec.js:169-172`): `config-admin.json` declares no `GET /api/v1/catalogs/role` (`catalog-admin.json` does; the engine answers an undeclared route `404 MOCK_NO_ROUTE`, `MockEngine.java:356-368`), the schema field is `x-catalog: role` (`admin-configuration-schema.json:326`), and no `team` field exists. Re-read at `c0cf02f`. PLAN-14 claims `config-admin.json`; adding the route and changing the assertion is a mock-data addition it may take, not a leftover (a limit, not a false claim).
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `catalogs/role` is served only by `catalog-admin.json` (10 hits), none by `config-admin.json`; the e2e spec asserts it as a limit of the mock]
  - [keep: open_item — fold into the next change of the scenarios, or leave; PLAN-14 touches the file]
- **Carried over 2026-12-13 from `quality-improvements`: 'Add row' reads the same on every schema table (owner point 170)** (inbox `quality-improvements-006.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-006.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `TableField.svelte:134-156` passes neither `addLabel` nor `rowName` to `DataTable` (`DataTable.svelte:218`, `:162-164`, `:194-196` fall back to `form.table.add`, 'Edit row N', 'Remove row N'; `messages_en.properties:364-370`), so tables on one page share an accessible name: the configuration page has 4 table fields (`/repositories`, `/rights`, `/categories`, `/directory/backstage/lifecycle`; the closed epic's 'about 8' counted the eight folded sections, corrected here), the incident-report schema 7 object arrays over several parts. Minor (a screen-reader list of identical names; the table caption sits beside the control). Fix set: `TableField.svelte`, the two message files, `table.test.ts` and 27 e2e lines that look the button up by name ('Add row' 24 English, 3 German; 16 scoped to a table, 11 page-wide) plus many more for 'Edit row N' and 'Remove row N'. Needs the per-table wording, which only the owner can give; asked at the outline of the plan that takes it. Point 169 (a break after the slashes of an address) is closed as fine (q-i PLAN-13).
  - [decided: handle-open 2026-12-14 at 70, 88% > 70 — one statement corrected: PLAN-20 lists `TableField.svelte` and `DataTable.svelte` (observed, for comment edits, deliverable 5); the wording stays unplaced and the operator's]
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — placed in **PLAN-21** deliverable 6 as a design question (documents only: the three pages that state "every table has the same Add row act", `web-app.adoc:533`, `visual-design.adoc:934`, `rest-api.adoc:8644`); the wording is asked at PLAN-21's outline. A name per table is a view change, staged as a plan of its own only on the operator's word. See Decisions 2026-12-14 Add row]
  - [keep: open_item — owner of the wording: the operator; asked at PLAN-21's outline; `TableField.svelte` stays unclaimed by a code plan]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-11 residue of the closed epic (latent code and test minors)** (inbox `quality-improvements-007.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-007.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) date-time overlap hour for 'edited away and back' (`dateTime.ts:79`, `DateTimeField.svelte:95`; not run); (b) a `Toggle` that never gets a `focusout` in Safari is not named as a limit; (c) UA-059 asserts only the secondary Save; (d) three latent minors, re-read at `c0cf02f`: `ReleaseFlow.svelte:281-293` `retry()` has `try … finally` and no `catch` (the only caller, `DocumentReleaseView.svelte:165-168`, never rejects today), `TargetsEditor.svelte:115-118` puts the practice id and `testId` unescaped into an attribute selector (ids are fixed SAMM ids today), `web-e2e/tests/helpers/samm.js:220-232` swallows any failure that includes 'Test ended' although its comment says 'the whole of what it says'; (e) nine `bind:this` state refs. Info: none is reachable with today's inputs. Decision of the closed epic: (d) folds into the next change of those three files; (a) waits for a trigger.
  - [keep: open_item — no plan; fold into the next change of the named files]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-12 residue of the closed epic (kit guards and the not-seen rendering checks)** (inbox `quality-improvements-008.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-008.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) the `REACH_IN` scan (`components.test.ts:923`, `:934-944`) covers the kit directories only and names `btn` and `link`; the views hold 11 `:global(` reach-ins in 8 files into `.ui-icon` (5), `.mascot` (3), `.meter`, `.field`, `.section__title` (1 each) and none into `.chip` or `.notice`. **Two claims of the entry are CONTRADICTED**: the guard on the Chip default is not satisfied by a comment (`styleOf` strips comments, `test/styles.ts:15-20`; the guard is `display.test.ts:144-149`, which fails if the declaration goes), and `web-e2e/pom.xml:25-27` is not stale (it names the base ports and the worktree offset as `ports.js` does). The Chip wrapping test re-implements `var()` resolution (`display.test.ts:155-175`) and proves the CSS text, not a cascade (info). Not-seen rendering checks (Firefox and WebKit engines, the filled `Button` in a block parent, the wizard's disabled-reason frame): the operator's own question, a dependency-class decision.
  - [decided: handle-open 2026-12-14 at 70, 78% > 70 — keep; one line corrected: the REACH_IN scan is now at `components.test.ts:1128`]
  - [keep: open_item — (a) to (c) fold into the next change of the kit; the not-seen checks are the operator's]
- **Carried over 2026-12-13 from `quality-improvements`: Lessons routed to the closed epic, cluster B: async continuations in a view** (inbox `quality-improvements-009.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-009.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  A view's async continuation needs four checks (owner, freshness, outcome, target existence) keyed by the address it started for; the lesson proposes a kit helper bundling owner and freshness; `focusAfter` (`web-app/src/lib/focus.ts:18`) has 18 call sites, one with its own guard (not re-read). Decision (2026-12-08): the rule stays; the helper and the audit come with the next change of a view that has an async continuation. Clusters (A) and (C) shipped in q-i PLAN-15.
  - [keep: open_item — carried by no plan; owner: the operator]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-13 findings of the closed epic (screenshot critique)** (inbox `quality-improvements-010.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-010.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Four defects seen by the critique (`doc/development/screenshot-critique.adoc`): (1) UA-110, see its entry; (2) 'Add row', see its entry; (3) the configuration page's height (answered by the fold, q-i PLAN-22); (4) `DateTimeField.svelte:72` appends `form.date.zone` to the hints of every non-`date` field, so 'Record a notice' says 'Date and time in the time zone Europe/Berlin.' six times: whether it is said once per form is the owner's design choice. Not seen: stacked `GridTable` heads in Firefox and Safari, the wizard's disabled-reason frame, the filled `Button` in a block parent, the blur-then-live layout shift, screen-reader silence after blur, the `Toggle` `focusout` in Safari; the white diagram background in dark on `threat-models.model` was not checked.
  - [keep: open_item — owner of the choice: the operator (one small view-fix plan for (1), (2), (4), a plan for the not-seen checks, or none)]
- **Carried over 2026-12-13 from `quality-improvements`: The merging-head gap and the documentation minors of the closed epic** (inbox `quality-improvements-011.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-011.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (1) `.claude/skills/execute-plan/scripts/land-pr.sh:10-25` checks CI, unresolved threads and the file count and never the reviewer or `coveredCommitId`; `review-gate` answers `merge_allowed: true` through the credit of an earlier head (plan-marshall's; lessons `2026-12-11-07-002`, `2026-12-13` recurrence). Of the closed epic's ten merges four were on a reviewed head, three by waiver, three without a review on the merging head; in this epic #141, #135 and #149 went through on the operator's ruling. Whether `land-pr.sh` should check it is the operator's, a plan of its own. (2) The closed epic's PLAN-15 minors M-1 to M-6 (rules 3 and 4 shortened, '70 against 66 minutes', two uncited Playwright statements, the dark-theme wording, three over-long lines) stay unplanned minors.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `land-pr.sh:10-25` checks green checks, unresolved threads and file count only, no reviewer and no covered commit; decide rule 6 first]
  - [keep: open_item — owner of the choice on `land-pr.sh`: the operator]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-20 residue of the closed epic (the shell scripts; q-i PLAN-20)** (inbox `quality-improvements-012.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-012.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Still open after q-i PLAN-21: the tree guard of `web-app/stop.sh:60-69` (a parent holding a hand-started `npm run dev` with a reused PID would be signalled) and the missing start lock (`start.sh:96-97`), a test that drives `web-mock/start.sh`, the points not shown by reading (`curl` through `http_proxy`, bash 3.2, BSD `sed`, the real Vite command line on another platform), `.claude/skills/audit-notary-design/SKILL.md:444-459` could name the two scripts. Decision (2026-12-08): NO plan; what would change it: anyone hitting the refusal after a reboot, or the next change to `dev-server.sh` or `start-menu.sh`.
  - [keep: open_item — no plan; the trigger stages it]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-21 residue of the closed epic (the shell scripts; q-i PLAN-21)** (inbox `quality-improvements-013.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-013.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) DECISION, the sticky refusal of a foreign PID (`dev-server.sh:19-27`, `start.sh:66-70`, `stop.sh:56-62`): keep it, or heal a record whose PID this user cannot signal; the operator's. (b) The `ps`-failure case of `dev-server.test.sh:266-277` cannot fail against the old code: **corroborated and placed into PLAN-20, deliverable 1** (decision (ak)). (c) Unsourced comments: `start-menu.sh:74-76` (range collation 'observed'), `dev-server.sh:104-106` and `:32-33` (the `ps` exit status 'observed'), which `AGENTS.md` forbids; `dev-server.sh:17-18` and `dev-server.test.sh:235` name versions or the platform and are fair; three comments, not false claims, so minors. (d) to (g) edge inputs, wording, a read error; not shown by reading. Decision (2026-12-08): no plan for the rest.
  - [keep: open_item — owner of (a): the operator; (c) and (d) to (g) fold into the next change of the scripts]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-22 residue of the closed epic (forced colors and the rest; q-i PLAN-22)** (inbox `quality-improvements-014.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-014.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Open after q-i PLAN-23: (d) the sweeps have no forced-colors pass over any view (the configuration page has one targeted test, `forced-colors.spec.js`); (f) `ConfigurationView` passes no `showMissing`, so the missing-field path of the fold is reached by unit tests only; the lane's nits F7 and F10; (h); (i) `runbook_lane resolve` reads `sonar not_configured` for a project Sonar analyses (see the Open Defect 'PLAN-04's landing facts incomplete'). The pages' claims of (a), (b), (c), (e), (g) were retired by q-i PLAN-23.
  - [keep: open_item — owner of (d): the operator (a forced-colors pass over the views or not)]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-23 residue of the closed epic (latent folding and the counts; q-i PLAN-23)** (inbox `quality-improvements-015.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-015.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) `SchemaField.svelte:99-113` starts from an empty set when `folded` changes after mount and `Disclosure.svelte:47` (`expanded = $bindable(open)`) resets an unbound choice when `open` changes, neither reached by a current caller (`ConfigurationView.svelte:347-349` passes constants) and the comment names only the `props_invalid_value` case; (b) the comment above `flushSync()` in `SchemaForm.svelte:272-276` is exact about the one page it cites, but Svelte forbids the call inside an effect (`errors.js:272-281`, `flush_sync_in_effect`); the seven call sites of `focusField` are handlers or `await` continuations after `tick()`, none in an `$effect`; (d) the counts of the end-to-end tests disagree between `web-e2e/README.adoc:14-16` (1,030 and 1,248) and `doc/development/README.adoc:765,777,785-787` (2,239, 1,005, 1,234, the listing of 2026-12-01): a false present-tense claim, **corroborated and placed into PLAN-20, deliverable 2** (decision (ak)); (e) two over-long lines. Minors: (a), (b), (c), (e), (f).
  - [keep: open_item — (a) to (c) fold into the next change of those files; (d) is PLAN-20's]
- **Carried over 2026-12-13 from `quality-improvements`: The shell tests have no CI job** (inbox `quality-improvements-016.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-016.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `web-app/scripts/dev-server.test.sh` and `web-mock/scripts/start-menu.test.sh` run by hand ('Run by hand (no CI job runs it)'); the glue of `web-mock/start.sh` is covered by no test but the `-s` path every end-to-end run uses. Decision (2026-12-08): NO CI step now (a job in `e2e-sweeps.yml` is a post-merge signal, `maven.yml` is the pull-request workflow; a first Linux run may be red for `lsof`, `ps` or PID 1 reasons). What would change it: the scripts change again, or the operator wants the check and accepts the first red run.
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: `dev-server.test.sh:15` says no CI job runs it and no workflow names either test]
  - [keep: open_item — owner of the choice: the operator]
- **Carried over 2026-12-13 from `quality-improvements`: Operator questions open at the close of the closed epic** (inbox `quality-improvements-017.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-017.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (1) The unread runs on `main`: `05b3bd1` (#117), `3850bb3` (#118) and the merge-group run `48025431589`: read or drop. (2) Lessons owed to plan-marshall: the merging-head gap, `runbook_lane resolve`'s Sonar reading, and the lane's own rule slips (a heredoc append, `grep`/`awk` reads, `cd … &&` forms, an `npx playwright` that fetched `playwright@1.65.2` into the user's npx cache before `npm ci`; the closed epic's `landings/PLAN-23.md:104`). (3) The flake reading, the not-seen rendering checks and a forced-colors sweep are in the entries above.
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — (1) the three unread runs are DROPPED: `05b3bd1` (#117) and `3850bb3` (#118) are the runs of 2026-12-07, older than the six red runs on `main` since `fe2d086` that `/e2e-sweep-findings` reads in the operator's window; (2) the three lessons owed to plan-marshall were checked before any route and each is already covered or is a nit, so NONE is routed: the merging-head gap is carried by its own entry above (`land-pr.sh:10-25`) and is overtaken by the review policy decided the same day (one coderabbit review suffices); `runbook_lane resolve`'s Sonar reading is the producer gap of the Open Defect "PLAN-04's landing facts incomplete" (its lesson `2026-12-11-12-001` is among the 15 routed); the lane's own rule slips and the `npx playwright` fetch are a nit in the closed epic's `landings/PLAN-23.md:104`, which decision (ak) leaves in the landing record; (3) the flake reading, the not-seen rendering checks and the forced-colors sweep are in the entries above. The proposal said "route the ones not already there"; the check found none to route]
  - [keep: open_item — closed; kept as a pointer until the next cleanup retires it]
- **Proposals for the configuration-format concepts: configuration files as contracts** (inbox
  `data-contracts-ingestion-2026-12-14-001.md`, a `finding` from the orchestrator of the ingestion session
  `data-contracts-ingestion-2026-12-14`, archived 2026-12-14; absorbed as `observed`; the message's own proposals and its
  placement advice are leads, not instructions). Its source is a trade-press article on data contracts (Ole Bause, heise
  Developer, 2026-12-11), cited and not read here, and a read-only analysis of this repository at `f1013f4`; a sibling message with
  the library side went to `libraries-iteration-2`. **Re-read at `fa8acc5`:** the "built today" statements hold at the lines
  it cites (unknown keys refused for `audit-notary.yaml`, `configuration.adoc:257-261`; no second approval, `:617`; the
  configuration area holds exactly three entries, `:660-664`; the open point "Schema evolution", `09-categories.adoc:365-367`;
  "confirmed, not blocked", `:378-381`; `severity` `error`/`warning` of the category codes, `rest-api.adoc:5704-5710`; no
  `*.schema.json` file in the repository). **One of them is a defect and went into a plan** (decision (ak)): two pages define a
  switched-off category differently (`configuration.adoc:129-136` keeps it in the list marked `off: true`;
  `09-categories.adoc:403-405` says anything not listed is off), so PLAN-03 got deliverable 5 (5 deliverables). **The ten
  proposals are not leftovers** (none is a major, a false claim or a cannot-fail test) and, under the `default` plan profile, none
  becomes a deliverable without the operator's word; the message's remark that items fitting no staged plan "go to PLAN-20" is a
  misreading of decision (ak), which covers defects only. Its proposals with the plan it names: C1 one configuration contract per file
  kind, C2 the split schema against policy, C5 a version of the category definition recorded with each saved document (needs the
  library), C8 a named owner per category and module, C9 the layout of the configuration area (all PLAN-03, deliverables 1 and 3);
  C3 a severity per rule and C6 a time-boxed "confirmed, not blocked" and C7 drift monitors (PLAN-17, deliverables 1 and 3); C10 name
  the limit of each presence check (PLAN-14, deliverable 3: PLAN-14 is running, so a mailbox finding only, not yet sent); C4
  published schema files and CI validation of the configuration repository (the implementation plan of the configuration
  format, not staged; "recommended or required" is the owner's). Nothing else in the message is checked here.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — the one defect is placed (PLAN-03 deliverable 5, spec re-read); the ten proposals stay with the operator, who may fold them while PLAN-03 is unlaunched]
  - [decided: handle-open 2026-12-14, the operator worded a separate collection plan — C1 to C9 are placed in **PLAN-21** (staged, WS-10, 5 deliverables; follows PLAN-03 and PLAN-17), not in PLAN-03; C10 stays PLAN-14's mailbox finding, not yet sent. PLAN-03 launches as staged. See Decisions 2026-12-14 PLAN-21]
  - [keep: open_item — armed until PLAN-21 lands; C10 waits for the operator's word to go to PLAN-14's mailbox]
> ↪ Archived to history.md § "Catalog repository (closed question)" — settled by decisions (o) and (y); ADR-0008 (PLAN-18, #149) writes the placement.
<!-- end-condense-generation: 2 -->
<!-- condense-generation: 3 -->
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

> Condensed 2026-12-09: the full narrative up to this point is `history.md` (generation 1, lines 1-427). Vision,
> queue annotations and decisions are carried over verbatim; open defects and watches are digests citing their range.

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

- **Slots** (decision (w), owner 2026-12-09): parallelization scope 3. Slot 1, the documents chain: PLAN-15 → PLAN-18 →
  PLAN-02 → PLAN-03 → PLAN-16 → PLAN-17. Slot 2, the kit and the keyboard (they share `components.test.ts`, the design
  skill and `visual-design.adoc`): PLAN-01 → PLAN-04 → PLAN-11 → PLAN-12. Slot 3, defects and data: PLAN-09 → PLAN-10
  → PLAN-13 → PLAN-14 → PLAN-19. PLAN-05 and PLAN-07 take the first free slot once PLAN-02 has landed; PLAN-06 and
  PLAN-08 once PLAN-03's configuration-format plan has landed.
- **PLAN-01** dialog save key — independent of every other plan; the step-up dialog does not take the key (decision
  (q)).
- PLAN-02 (concept choices-and-catalogs.adoc, 5 deliverables) shipped 2026-12-14 as #154 and is on main; PLAN-03 is no longer blocked on it. Its false citations are placed in PLAN-20 deliverable 5. (history.md:519-523)
- PLAN-15 (code and structure, and the names) shipped 2026-12-11 as #135 (233aea2) with ADR-0007 and terms.adoc; PLAN-02 and PLAN-03 build on its names and its line between code and structure. (history.md:524-526)
- PLAN-18 (repository placement, ADR-0008, ten amended pages) shipped 2026-12-13 as #149 (c0cf02f) without a CodeRabbit review of the merged head; its majors are carried by PLAN-02, PLAN-03 and PLAN-17. (history.md:527-533)
- **PLAN-03** concept "configurable content: modules and document categories" (decision (h)) — documents only, after PLAN-02 and PLAN-18 (shared descriptor, shared files
  `doc/concepts/web-app.adoc`, `doc/specification/web-app.adoc`, `doc/specification/rest-api.adoc`); the administration
  views are split off to PLAN-17 (decision (r)). Deliverable 4 (2026-12-13, decision (ak)): the remote-change refusal of
  the catalogs repository (landings/PLAN-18.md, L3-2); 4 deliverables. Deliverable 5 (2026-12-14, decision (ak)): one
  definition of a switched-off category in `configuration.adoc` and `09-categories.adoc` (the ingestion session's finding, re-read
  at `fa8acc5`); 5 deliverables. Deliverable 6 (2026-12-14, handle-open, decision (ak)): the false "user menu" in three places (the alt text of the shell figure, the figure's label, a use-case "Built:" line); 6 deliverables. **Emitted 2026-12-14, not launched yet** (the operator accepted its 3.0 overlap with the running
  PLAN-14); the Watch "Proposals for the configuration-format concepts" waits for the operator's word. Its
  implementation plans are NOT staged yet: they are cut from the concept once the owner has reviewed its pull request
  (the default profile: nothing staged on an undecided design).
- PLAN-04 (combobox and person picker) shipped as #133 (fe2d086) on 2026-12-11; PLAN-07 and PLAN-08 reuse its combobox; its undeclared surface under-counted the overlap with PLAN-09 and PLAN-13. (history.md:543-545)
- **PLAN-06** waits for PLAN-03 and its configuration-format plan as well (decision (v)): module catalogs and value
  labels are part of a module's complete configuration; its labels come from the configuration, never a message file.
- **PLAN-05 to PLAN-08** — the implementation chain of WS-02 and WS-05, against the mock (mock first, then UI, per the
  owner's rule of 2026-11-25: at most 100 files per pull request). PLAN-05 deliverable 6 (2026-12-14, decision (ak)): the
  service catalog's `data-classes` as `data-class:<id>` references in the register and in the two mock files, as AUN-DIR-5 states
  them (landings/PLAN-02.md, L3-1); 6 deliverables. PLAN-05 shipped 2026-12-15 as #166 (`4e04703`, 74 files); its picker does not offer the descriptor per option (a major, placed in PLAN-07 deliverable 6) and three register statements disagree with the profile files (PLAN-07 deliverable 7). (landings/PLAN-05.md)
- **PLAN-09, PLAN-10** (WS-06 defects) — test first; independent of everything else, may start at once.
- PLAN-11 (tooltip and the seal) shipped as #143 (07ad3f4) on 2026-12-12 with 27 files, wider than its declared kit claim, which had left out IconButton, display.test.ts and others. (history.md:553-556)
- PLAN-12 (keyboard shortcuts, registry shortcuts.ts) shipped 2026-12-13 as #150 (ab45d15, 52 files); its keyboard major and two false claims are placed in PLAN-20. (history.md:557-559)
- PLAN-13 (user name links the profile) shipped as #137 (31b463b) on 2026-12-11; its declared surface omitted Avatar, AppShell and layout files, so PLAN-11 rebased over the changed top bar. (history.md:560-565)
- PLAN-14 (SAMM model in German, content language) shipped 2026-12-14 as #155 (474f628, 85 files); the refusal of a language without variant is not built (see the Watch on the content-language key's validation). (history.md:566-569)
- **PLAN-16** SAMM tailoring concept (decision (k)) — documents only, after PLAN-03 (the module-settings format); the
  tailoring is live and per installation (decision (s)); its implementation plans are cut once the owner has reviewed
  it.
- **PLAN-17** administration views (decision (n), split off PLAN-03 by (r)) — documents only, after PLAN-16; its
  implementation plans are cut once the owner has reviewed it. Deliverable 5 (2026-12-13, decision (ak)): the use-case
  pages that still describe the interim writer rule and still list the per-year question (landings/PLAN-18.md, L2-1);
  5 deliverables. Deliverables 7 and 8 (2026-12-15, decision (ak), landings/PLAN-03.md): what PLAN-03 left standing in the configuration pages (the Validation paragraph, the vocabulary applied in part, the `exclude-kinds` and `rail` shape, the retired word) and the one rule for `content-language`, whose choice is the owner's at the outline; 8 deliverables, FULL.
- **PLAN-19** incident report in the content language (decision (t)) — after PLAN-14 (its setting). Deliverable 5 (2026-12-14,
  decision (ak)): the three incident vocabularies the concept closed (severity, kind of a response action, kind of an external
  party) are still open in the register and in the incident concept (landings/PLAN-02.md, L3-2); 5 deliverables. Deliverable 6 (2026-12-14, handle-open, decision (ak)): one false sentence of `web-mock/README.adoc` about a blank `origin` (landings/PLAN-09.md, L3-1); 6 deliverables.
- **PLAN-20** leftovers — the standing leftover plan of decision (ak) (WS-09): a shell test that cannot fail
  (`dev-server.test.sh`), one source for the end-to-end test counts, the keyboard major of PLAN-12's landing (G then 1 to 4 on
  the practice sheet) and the three wrong statements about the keyboard (4 deliverables); it takes the next major, false claim or
  cannot-fail test that fits no other staged plan, while it is staged (2026-12-13). Deliverable 5 (2026-12-14): the false
  citations PLAN-02 left (two rule numbers in four code comments, one definition in `terms.adoc`, one misattributed source in the
  concept; landings/PLAN-02.md, L3-3). PLAN-20 shipped 2026-12-15 as #165 (`2702a757`, 14 files, 5 of 5; landings/PLAN-20.md): no major; one stale rule sentence in two pages went to PLAN-07 deliverable 8. **No leftover plan is open any more:** PLAN-07, PLAN-17 and PLAN-21 are FULL, so the next leftover that fits no staged plan opens a successor leftover plan, staged at that landing.
- **PLAN-21** proposals — the standing collection plan for design proposals (WS-10, operator word 2026-12-14, `handle-open`): a proposal is not a defect, so decision (ak) and PLAN-20 do not carry it. Staged with the proposals C1 to C9 of the ingestion message `data-contracts-ingestion-2026-12-14-001` (now 6 deliverables, documents only; d6 is the per-table Add row wording, operator word 2026-12-14. The first five: one contract per kind of configuration file and the schema/policy split; a named owner and the layout of the configuration area; a severity per rule, a time-boxed exception and drift monitors; a version for category definitions; published schemas and a CI recipe). C10 is PLAN-14's and goes to its mailbox on the operator's word. After PLAN-03 and PLAN-17 (it extends the concepts they settle); it grows up to 8 deliverables while staged and keeps its size once launched.
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to
  PLAN-20 (not landed on 2026-12-08). The UI plans build against the mock with the shapes those specs decided; the
  gaps found here went to that epic's inbox (Decisions, 2026-12-08).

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

## Open Defects

> ↪ Archived to history.md § "Open Defects" (`history.md:1213-1265`) — PLAN-04's landing facts incomplete, closed 2026-12-15 (operator word "1" at `handle-open`): ten landings read `complete: false` because `emit-landing` never sources the review-body counts (plan-marshall lesson `2026-12-11-12-001`, `lessons-routing-116`; accepted); the `sonar_open_new_issues` `n/a` was this repo's `lane: full` on `sonar-roundtrip`, set to `standard` by #167 (`39dad0d`); the `credentials_config` reading of `runbook_lane resolve` stays with plan-marshall.
- **`corpus dependencies` reads seven specs as unreadable** (found 2026-12-11 at PLAN-09's emit): PLAN-03, -05, -06,
  -07, -08, -17 and -19 answer `dependency declaration unreadable` and are sequenced as `indeterminate`, although their
  `- Depends on:` bullets are well formed. The seven are exactly the seven whose `## Claim Labels` hold a verdict
  stamped by `ui-extensibility/cleanup` with evidence beginning "depends on PLAN-…" (`evidence:.*depends on` counts 1 in
  each of them and 0 in the eight that parse); the reader's attempt rule is the likely mechanism (lesson
  `2026-12-11-18-001`, plan-marshall). Nothing was wrongly admitted: each of the seven waits on a plan that has not
  landed. It becomes a wrong reason once those land. Workaround, only on the operator's word: re-stamp the seven
  verdicts with evidence that does not open with the label words. (`corpus dependencies`, `plans/PLAN-19-…md:117`)
  - [decided: handle-open 2026-12-14, 92% > 90 — the trigger is gone here: `corpus dependencies` run in this turn reports 0 indeterminate and 0 unreadable; no staged spec carries the evidence text any more. The entry stays as the pointer to lesson `2026-12-11-18-001` (plan-marshall's reader). See Decisions 2026-12-14 handle-open]
  - [keep: open_item — a plan-marshall reader defect; owner plan-marshall, held with the lessons]
- **The interim writer rule survives in two use-case pages** (from PLAN-15's landing, L3-1, major; reported to the
  operator 2026-12-11): `doc/use-cases/09-categories.adoc:21-23` and `doc/use-cases/10-operations.adoc:276-279`
  describe the interim that `ADR-0007:213-214` makes the permanent rule; AUN-CONF-5 no longer carries an interim
  paragraph (both lines re-read at `c0cf02f`, 2026-12-13). **Placed 2026-12-13** (operator's standing rule, Decisions
  (ak)) into **PLAN-17**, deliverable 5 (its surface claims both pages), together with PLAN-18's L2-1 (the per-year
  open question listed at `06-incidents.adoc:50-53`, `10-operations.adoc:117-119`, `UseCases.adoc:273-275`).
  (landings/PLAN-15.md, landings/PLAN-18.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — already placed: PLAN-17 deliverable 5 and its Done-when still carry it (`PLAN-17…md:82`, `:118`); the false statements stand at `09-categories.adoc:21-23` and `10-operations.adoc:276-279`, re-read. Open until PLAN-17 lands]
  - [keep: open_item — folded into PLAN-17 deliverable 5; closes when PLAN-17 lands and says it fixed both pages]
> ↪ Archived to history.md § "PLAN-15 landing: ADR-0007's inventory of structure held in code (closed defect)" — answered by ADR-0008 (PLAN-18, #149, 2026-12-13).
- **The stale "user menu" alt text** (`doc/concepts/web-app.adoc:57`): routed 2026-12-11 into PLAN-15's mailbox; PLAN-15
  shipped without acting on it and the line still reads "user menu" (profile link plus a separate sign-out button since
  PLAN-13). A one-line documentation fix; fold only on the operator's word. (landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14, 96% > 90 — widened and placed under (ak) into PLAN-03 deliverable 6: "user menu" is false in three places (`web-app.adoc:57` alt text, `web-app-shell-layout.svg:48`, `01-access.adoc:157`); the top bar holds a profile link and a separate sign-out button (`TopBar.svelte:83-99`). Open until PLAN-03 lands. See Decisions 2026-12-14 handle-open]
  - [keep: open_item — armed until PLAN-03 deliverable 6 lands]
- **A dialog whose first focus is an `IconButton` needs two Escapes** (from PLAN-11's landing, L3-1, major; reported to the
  operator 2026-12-12; re-read at `Tooltip.svelte:239-245` and `:294-296` at `07ad3f4`): the tooltip's `onfocusin` sets
  `focusIn` for any focus, with no `:focus-visible` test (the followFocus holder has one at `:152`), so the close
  `IconButton` of a freshly opened dialog shows its tooltip; the capture-phase Escape handler then cancels the key, and the
  dialog closes (or asks to discard) only on the second Escape. A click or tap on an `IconButton` leaves the tooltip open
  until blur (L3-2). Only `configuration.spec.js` was adapted; any other suite that presses Escape with an `IconButton`
  focused is exposed, and that is not shown by reading. A fix plan, or a fold (a candidate: PLAN-12, held, whose surface
  carries `Dialog.svelte`, `Button.svelte` and the Escape rule), only on the operator's word. (landings/PLAN-11.md)
  **Folded 2026-12-12 (operator, "Fold"):** into PLAN-12. PLAN-12 was already running when the word came, so its spec is
  not edited; the defect, the two files and the expected tests went to its mailbox as a finding
  (`inbox/to/plan-12-keyboard-shortcuts/ui-extensibility-001.md`) with the surface to add (`Tooltip.svelte`,
  `components.test.ts`, `configuration.spec.js`).
  **Narrowed 2026-12-13** (PLAN-12 shipped as #150; landings/PLAN-12.md, L2-1, re-read at `Tooltip.svelte:305-307`,
  `Dialog.svelte:105-110`, `keyboard.spec.js:34-44`): the tooltip now shows on its own focus only for keyboard focus, so a
  dialog opened by a click or a tap closes on the first Escape (shown by reading; the Playwright specs were not run). A dialog
  opened by a KEY (`?`, Cmd/Ctrl+K, Return on an act) puts its first focus on the close act by script, that focus is
  keyboard focus, and the first Escape still only dismisses the tooltip; the lane pinned this as intended in its own e2e
  (WCAG 1.4.13, the tooltip is dismissible). The two statements that said otherwise (`web-app/README.adoc:210`,
  `Tooltip.svelte:63-66`) are PLAN-20 deliverable 4. Whether a key-opened dialog should show the tooltip of its close act is
  the operator's design question.
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — the wrong statements are placed in PLAN-20 deliverable 4 (re-read: `web-app/README.adoc:210`, `Tooltip.svelte:63-66`); the key-opened design question stays with the operator]
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the behaviour stays (a key-opened dialog shows the tooltip of its close act; the first Escape dismisses it, the second closes the dialog), and only the two wrong statements are fixed, in PLAN-20 deliverable 4. Follow-up named: PLAN-20 (emitted, not launched); no plan for a behaviour change]
  - [decided: 2026-12-15 — PLAN-20 deliverable 4 landed (#165, `2702a757`): the README, `Tooltip.svelte` and `visual-design.adoc` state the rule; the two CodeRabbit counterexamples (the command palette's first focus is a field; an open Combobox list consumes Escape) are carried by narrowing; the nuance that the discard question focuses a plain "Keep editing" button stays open as an info (landings/PLAN-20.md, L3-3)]
  - [closed 2026-12-15: PLAN-20 deliverable 4 landed; nothing is armed]
- **Three plan-marshall lessons of PLAN-18 are held, and one review-body finding of #149 is unread** (analyze of
  2026-12-13): the candidate lessons `plan-18-repository-topology-001` (a review-bot fix loop does not converge while each
  fix adds a rule: after the second round on one rule, ask the operator whether the rule should exist), `-002`
  (inline review rounds leave head-bound step records stale, and `loop-back close` refuses with `close_head_not_validated`
  until the step is re-marked at the live head) and `-003` (`fetch_findings` files nothing for a review bot's follow-up
  inside an existing thread, `count_stored: 0`) are plan-marshall's; `manage-lessons add` refused them with `wrong_store`
  and the guard is not bypassed, so they stay queued in `inbox/` (not consumed) with their bodies staged in
  `.plan/temp/analyze/new-c.md`, `new-d.md`, `new-e.md`. The earlier route the operator named for such lessons (inbox
  items in the plan-marshall repository's `lessons-routing` epic, pulled first) is a write into another repository and
  waits for the operator's word again. The provider's `review-gate` on #149 reads 1 review-body finding, 0 handled
  (coderabbit, `additional-1`); its text is third-party and not read, like the three of #135. (landings/PLAN-18.md)
  **Grown 2026-12-14** (PLAN-02's landing, landings/PLAN-02.md): nine more plan-marshall candidate lessons are held, none consumed:
  `plan-02-choices-and-tags-concept-001` (`parse_row_scope` cannot read `verify -Ppre-commit`, so the build-verdict tie costs a second full
  build), `-002` (`ci_verify` reports a harmless `decision_log_error` on every green firing), `-003` (a dispatched leaf must record its
  own terminal step; a dispatch prompt may not suppress it), `-007` (`manage-change-ledger` called with flags no verb declares), `-008`
  (`build-decision` called with `--canonical`), `-009` (the no-progress guard reclassifies a legitimate `escalate_ask` as an error),
  `-010` (derive the phase-5 verification steps of a documents-only outline from its declared files; 13 builds and 2.99M tokens for a
  documents-only plan), `-011` (log the build-server wait once per state change, not once per poll: about 200 lines per wait) and `-012`
  (fold dispatch-boundary duration and tool uses into the 5-execute metrics row). **15 lessons now wait for the route** (inbox
  `plan-18-…-001..003`, `plan-12-…-013..015`, `plan-02-…-001..003`, `-007..012`). The two project-local ones were filed
  (`2026-12-14-11-001` a schema block of `rest-api.adoc` is web-mock test input; `2026-12-14-11-002` the restatement sweep, with `-005`
  folded in). The provider's `review-gate` on #154 adds a third unread review-body finding (coderabbit, `additional-1`, 0 handled):
  **three findings (#135: 3, #149: 1, #154: 1) wait for the operator's word to read them.**
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the 15 held lessons were routed to the `lessons-routing` epic of the plan-marshall repository as `ui-extensibility-003` to `-017` (kind `candidate-lesson`, all 15 valid in `inbox list`), committed there as `521018c41` on its ledger worktree (local, not landed or pushed; that epic's own land carries it), and archived here. Nothing held remains in this inbox. The three unread review-body findings (#135: 3, #149: 1, #154: 1) stay open]
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the review-body findings of #135, #149 and #154 were read through the untrusted-ingestion path (reader `execution-context-reader-level-3` over raw files of `github_pr fetch-comments`, each of the 11 candidate structs passed `validate_struct`; the orchestrator read only the validated summaries) and triaged at `main` by re-reading the cited places. 8 of 11 are closed by later text: configuration.adoc:620 (the general rule: no off marker on any other list), authentication.adoc:247-248 and deployment.adoc:117-122 (who may push to configuration main, and the path scope not enforced yet), admin-configuration-saved.json:204-225 (`off: true` in the saved fixture), the "only writer" sentence is gone from application-architecture.adoc, rest-api.adoc:4172 (retentionEnd covers a rollover) and :6383 (the interim location), rest-api.adoc:1974 (the five catalogs until the request is served). Three are not shown closed and are minors in the landing records, none a leftover under (ak): #154 deployment.adoc:104-113 (no manual rotation procedure; the page says so truthfully), #135 ADR-0007 duplicates the path list of configuration.adoc:64-66 (not located again), #149 data-protection.adoc:177 (the quoted move guard is not found at `main`; configuration.adoc:251 now refuses a placement change after apply, so most likely overtaken, not confirmed). The provider's `body_findings_undisposed` count stays: posting a disposition needs a plan lifecycle or the operator]
  - [keep: open_item — closed except the provider-side disposition count of #135, #149 and #154]
- **The review policy and `AGENTS.md` rule 6 disagree** (PLAN-02's lane, candidate `-013`, 2026-12-14): rule 6 says the plan hands
  the pull request over only when `coderabbit` has reviewed THE HEAD THAT IS MERGED and "an earlier reviewed head is no exemption";
  the operator told PLAN-02's run twice that one `coderabbit` review on record is enough, and the manifest still carried
  `re_review_on_branch_cleanup: true`, `re_review_on_timeout: ask`, `re_review_await_timeout_seconds: 600`, so the run waited for a
  review it did not need. PLAN-18 (#149) and PLAN-02 (#154) merged with an unreviewed final head on the operator's ruling; PLAN-12's
  lane reports a review of its merged head. A decision for the owner: relax rule 6 and the re-review settings (one review of the pull request
  suffices), or keep rule 6 and record the operator's override as an exception. The orchestrator changes neither `AGENTS.md` nor
  `.plan/marshal.json`.
  **Recurred 2026-12-15** at PLAN-03's landing (#164, `0b9abf43`): CodeRabbit's only formal review covers `09fbafa0`; its check on `f6a9730` and the rebased head `ff6aee4` was neutral (hourly quota); the operator decided "merge / finalize" with that known and the done-rule `review_complete_after_handling` counted the earlier review (held lesson `plan-03-content-structure-concept-006`, folded here).
  **Recurred 2026-12-15** at PLAN-05's landing (#166, `4e04703`): CodeRabbit reviewed the heads `c3d402d` and `9d0f068` and never the merged head `f9691a6` (its hourly review quota was spent); the operator selected "Merge anyway (record reason)" and the merge ran under a `barrier-ask-override` for the gap class `review-barrier-gap`. Held lesson `plan-05-declared-catalogs-010` (batch all fixes of one review into one push) is folded here; the refusal of a chat instruction by the override is designed behaviour, not a defect. (landings/PLAN-05.md)
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — rule 6 is relaxed to "at least one `coderabbit` review on the pull request and no unresolved thread", and `re_review_on_branch_cleanup` goes to `false`. Follow-up named: a chore pull request of the operator that edits `AGENTS.md` rule 6 and `.plan/marshal.json` (`re_review_on_branch_cleanup`, and the knob `decision_confidence_threshold` 70 already edited there); the orchestrator edits neither. Until it merges, a plan-marshall run still waits per the manifest]
  - [keep: open_item — armed until the operator's chore pull request has merged]

## Watches

- **The library's tag, catalog-listing and person-search contract** (libraries-iteration-2 PLAN-18 to PLAN-20 and the
  requirements sent on 2026-12-08): the REST rows of PLAN-02 are `PROVISIONAL` until the library lands them; re-check
  at each landing of those plans and at PLAN-05's outline. (history.md:413-415)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`, the library's reply; its statements about the library's
  own plans are its own and are not checked here): R1 to R5 are all taken, none implemented. R1 (link field restricted
  to named catalogs) is in the library's PLAN-20, deliverable 5, written down first by its PLAN-18; open before code:
  the schema keyword's name (this epic uses `x-catalog`), which the library asks its owner. R2 to R5 (per-language name
  and description, declared order of a catalog's entries, a text criterion in `PersonQuery` and `CatalogQuery` over name
  and stored initials, sub-teams) are in its PLAN-19, deliverable 6; the plain `name` and id order stay the fallbacks, and
  `anyMembership` matches the named team only unless `includeSubTeams` widens it along `parent`. The library's order:
  its PLAN-18, PLAN-22, PLAN-03, PLAN-19, PLAN-20, PLAN-23, PLAN-24; each landing is reported by a further message. Until
  then the REST rows stay `PROVISIONAL`. Re-check the keyword name at PLAN-05's outline: a name other than `x-catalog`
  changes every spec of this epic that uses it.
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — a finding on the keyword name went to PLAN-05's mailbox; library PLAN-19, 20, 23, 24 staged at `origin/main` (see Decisions, "The library's keyword name")]
  - [update 2026-12-15: PLAN-05 shipped (#166) with `x-catalog` as the working name and did NOT re-check it against the library (its landing: "not re-checked in this plan"). Places that change if the library names another keyword (read at `4e04703`): `web-app/src/lib/forms/schema.ts:247` (`catalogsOf`, dispatch at `:261`), the comment `CatalogPicker.svelte:24`, about 30 mock schema files under `web-mock/src/main/resources/scenarios/data/`, the tests (`schema.test.ts`, `pickers.test.ts`, `DirectoryAndCatalogsTest.java`, `ProfilesTest.java`), ten pages (`rest-api.adoc`, `choices-and-catalogs.adoc`, `specification/web-app.adoc` and others) and the design skill (landings/PLAN-05.md)]
  - [keep: open_item — those plan ids are libraries-iteration-2's; armed until the library lands PLAN-19 and PLAN-20 and answers the keyword name]
- **Library requirements R6 and R7** (decisions (x), (z)), sent to `libraries-iteration-2` on 2026-12-09: path-scoped
  allowed signers; the REST-style link grammar with logical aliases mapped to a repository and a path. PLAN-18 marks
  the parts that depend on them; re-check at PLAN-18's outline and before the topology epic is staged.
  **R7 amended** (2026-12-09, owner "yes"): the rollover — an alias mapped to several repositories by date — and the
  assessment link by ULID, as revision 2 of `audit-notary-ui-extensibility-002.md` in `libraries-iteration-2`'s inbox. (history.md:419-423)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`): both are taken, neither decided, neither implemented.
  R6 is in the library's new PLAN-23 with three owner questions in its first deliverable (the form of the restriction,
  which changed paths count, the store's reaction); this epic's expectation (the store stops reading at the last good
  commit, reports the offending commit, an administrator repairs it with a revert) is only the proposal PLAN-23 puts to
  its owner. R7 is in the library's new PLAN-24 with four owner questions in its first deliverable (whether the old link
  form is dropped without a transition, the grammar of a nested link and what `#fragment` becomes, how a link resolves
  across a rollover, what the retention listing returns); the library deletes nothing. The rotation note is the third
  ADR of the library's PLAN-18 (decision D15). R7 reaches code last. PLAN-18 of this epic keeps marking the dependent
  parts as open; its rollover ADR waits on the first deliverable of the library's PLAN-24.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — kept open with a positive account: libraries-iteration-2's PLAN-23 and PLAN-24 are `staged` at its `origin/main` (queue rows read)]
  - [keep: open_item — PLAN-23 and PLAN-24 are libraries-iteration-2's; armed until the library lands them]
- **The German SAMM translation's quality** — the owner reads the glossary and samples of PLAN-14's file in its pull
  request; an official German translation appearing upstream (an `i18n-DE` repository) replaces it — at PLAN-14's
  outline and landing. (history.md:424-426)
  - [update 2026-12-14: PLAN-14 shipped (#155); the landing lists three owner decisions in the PR body: the `content-language` key and its default `en`, the rule that a model version with no variant in the content language shows its official original, and the doubtful German translations. None is answered in the ledger yet; the operator reads the PR body]
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — the key `content-language` with default `en` and the no-variant rule (official original) are confirmed, the screenshots are dropped (see Decisions, "PLAN-14's owner decisions answered")]
  - [keep: open_item — only the reading of the doubtful German translations is open; the owner reads the glossary and samples of `samm-model-v2.2.0.de.json`]
- **The content-language key's validation is not built** (PLAN-14's landing, L2-1, major; landings/PLAN-14.md): the Done-when "a language without a
  model variant is refused" was not delivered. `configuration.adoc:277-278` says so itself ("The rule on `content-language` is not built yet"), and the
  only guard is a static enum `[en, de]` in the mock's schema fixtures, kept in line with the model files by a test (`rest-api.adoc:6122-6126` says a
  further language needs no change of the key, which the static enum contradicts: L3-6). Owner: the configuration-format implementation plan cut from
  PLAN-03 (not staged); PLAN-21's deliverable 1 (one contract per kind of configuration file) is its natural neighbour. Decision (ak) does not place it:
  it has an owner, and the pages state the gap truthfully.
  - [decided: handle-open 2026-12-15, operator word "1" — a finding to running PLAN-03 asks that its "Implementation order" names the refusal as its own line of the configuration-format plan (mailbox `ui-extensibility-001.md`; see Decisions, "The validation of `content-language`")]
  - [update 2026-12-15: PLAN-03 merged (#164, `0b9abf43`) 11 minutes before the finding arrived and does NOT carry the line: Implementation Order item 1 (`configurable-content.adoc:795-798`) lists no `content-language` refusal, no migration; and the merged pages now contradict each other (conditional on SAMM in `configuration.adoc:146-148,377-378`, a static `enum` in `rest-api.adoc:6169-6172`). Placed in PLAN-17 deliverable 8 (the choice is the owner's, asked at PLAN-17's outline); the implementation plan, when staged, names the refusal and the migration as deliverables. (landings/PLAN-03.md, L2-2, L3-1)]
  - [keep: open_item — armed until PLAN-17 deliverable 8 has landed and the configuration-format implementation plan is staged and builds the validation]
- **Review-bot capacity and the merged-head rule** (from PLAN-04's landing, #133, 51 files, about 4,258 changed
  lines): CodeRabbit never reviewed the merged head `6f9fede` (its last review is of `990e94d`; its check on the head
  said "Review rate limited"), and Sourcery refused the diff over its 150,000-character cap. `AGENTS.md` (Git
  Workflow, step 6) asks for a review of the merged head; the merge was the operator's explicit exception
  ("having at least one CodeRabbit review is enough"), and the participation predicate recorded no merge
  authorization, so the merge record reads as clean (lesson `2026-12-11-07-002`). The spec's size rule counts files
  (100), the bots' limits count characters and quota, so a plan under 100 files can still exceed both. PLAN-13 (#137,
  18 files) held the rule — CodeRabbit reviewed its merged head `d4abc4d` after the hourly window was waited out (the
  lane's claim, not read here) — at a cost of 228,065 tokens for a backgrounded wait and about 1.1M for the cycle
  (lessons `2026-12-11-09-004`, `2026-12-06-19-010`). PLAN-09 and PLAN-15 face the same limits: at each landing, read
  whether the merged head was reviewed and record an operator exception as one; for a plan near the size of #133, ask
  at its outline whether to split it. (landings/PLAN-04.md, landings/PLAN-13.md)
  **PLAN-09 (#141, 23 files) is the second operator exception** (2026-12-11): CodeRabbit reviewed `0a56b7d` and never
  the merged head `32da711` (rate limited again; the guarded re-review refused with `review_on_record_done`, and the
  barrier logged "clean" regardless — lesson `2026-12-11-07-002`, now with the re-review refusal). The operator waived
  the rule ("land and finalize"). (landings/PLAN-09.md)
  **PLAN-15 (#135, 40 files) is the third operator exception** (2026-12-11): the merged head `b52494b` was never reviewed
  (CodeRabbit refused the trigger for its review limit; the check on the head reads `SKIPPED`; the last review covers
  `e3cb371`); the owner decided to merge, as the rule intends ("the plan stops and reports"). It also spent the whole
  loop-back budget (6 of 6, three rounds granted) and 60 percent of its tokens in finalize (lesson `2026-12-11-07-001`).
  After the merge the provider reads **three CodeRabbit review-body findings, none handled** (`review-gate`:
  `body_findings_undisposed`). Their text is third-party and was not ingested: reading them (through the reader and
  `validate_struct`) needs the operator's word.
  **PLAN-11 (#143, 27 files) read 2026-12-12:** the landing says CodeRabbit reviewed the merged head `ea90b58` (the lane's
  claim, not checked at the provider here); the merge went through the merge queue (`pr queue-state`: merged as `07ad3f4`,
  `merge_group` run `success`) and `review-gate` reads 0 threads and 0 review-body findings, so no operator exception is
  recorded. It spent three review rounds and four loop-backs from finalize (about 53 percent of its measured tokens; lesson
  `2026-12-12-16-001`). No staged plan faces the rule now; PLAN-18, running, is the next one. (landings/PLAN-15.md, landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — the findings were read earlier the same day (Decisions, "Review-body findings read"); re-verified at `c667312` by a read-only leaf and re-read by the orchestrator at `data-protection.adoc:209-215`, `ADR-0008:527-531`, `deployment.adoc:100-113`, `authentication.adoc:247-250`, `configuration.adoc:619-621`: of the 11 candidates of #135, #149 and #154, 9 are fixed (233aea2, c0cf02f, f1013f4) and 2 are minors that stay in the landing records (149-a, an open point ADR-0008 names itself; 154-b, the rotation procedure that `deployment.adoc` says the libraries do not give); none is a leftover under (ak). PLAN-18's landing was read against the rule (#149 merged with an unreviewed head). The merged-head rule itself is the Open Defect on `AGENTS.md` rule 6]
  - [keep: open_item — closed; kept as a pointer until the next cleanup retires it]
- **PLAN-07 and PLAN-08 reuse the Combobox's multiple mode** (from PLAN-04's landing, L2-1 and L3-3): the component
  announces nothing itself — the caller says the end states (the count, nobody matches), as `PersonPicker` does
  (`:333-342`) — and the chip list is keyed by value, so a `values` array with a duplicate throws `each_key_duplicate`
  in development. Check at each outline that the tag caller announces and de-duplicates its values.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep armed: the latent key is still there (`Combobox.svelte:351`, keyed by `entry.value`); no spec sentence yet binds the PLAN-07/08 outlines to it]
  - [keep: open_item — armed until PLAN-07 and PLAN-08 have outlined their tag callers]
- **The sweeps on `main` after #133** (from PLAN-04's landing): the PR left the full end-to-end run and the
  accessibility and theming sweeps (`a11y-sweep.spec.js` changed) to CI after the merge, and no run on `main` was
  observed from here. Run `/e2e-sweep-findings` once a run on `fe2d086` exists, before PLAN-11 or PLAN-12 start on
  the same kit. PLAN-13 (#137, `31b463b`) left its sweeps to CI the same way, and its change reaches every view (the
  top bar) and the shared `Avatar`, so read the run after `31b463b` too. PLAN-09 (#141, `dd2c0b3`) left its sweeps to CI
  the same way and changed `RenderedHtml.svelte` (the report preview's tables), so read the run after `dd2c0b3` as well. PLAN-15 (#135, `233aea2`) changed `CategoryOverview.svelte` (a displayed state)
  and the configuration editor's generated form (the `off` member), and its lane ran neither the e2e specs nor the design
  critique in execute (CI covered the e2e run), so read the run after `233aea2` too. PLAN-11 (#143, `07ad3f4`) left its sweeps to CI the same way and changed `IconButton`, the rail and the maturity seal
  (every view), and added open-tooltip rows to `a11y-sweep.spec.js`, so read the run after `07ad3f4` as well.
  (landings/PLAN-04.md, landings/PLAN-13.md, landings/PLAN-09.md, landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14 (operator word, proposal 1) — the runs were read through `ci`: six consecutive red runs (`fe2d086` to `ab45d15`; last green `e5c4f14`), four failing sweep tests in the latest (keyboard walk `categories.new` and `categories.document` since #133; the retirement-question dialog since #143; the collapsed rail entry tooltip at `ab45d15`), one flaky release-theme test. The operator started `/e2e-sweep-findings` in a separate window; findings it cannot fix by surface come back to the leftover rule (ak)]
  - [keep: open_item — armed until the sweep on `main` is green or each finding has an owner]
- **The account link's name and hover text** (from PLAN-13's landing, L3-1, L2-3): below 1024 px the account link is the
  avatar alone; its accessible name does not contain the initials, the native `title` is gone, and nothing draws
  `aria-current` for a sighted user. PLAN-11 (tooltips) has the avatar-only link in its re-grounded survey. A small fix
  plan only on the operator's word. **Routed 2026-12-11 (operator: attach to a plan working in the area):** PLAN-11 is
  running and has `TopBar.svelte` open, so its spec is not edited; the three points went to its mailbox as a finding
  (`inbox/to/plan-11-tooltips-and-guidance/ui-extensibility-001.md`), for its deliverable 3 or to be named in its
  landing. The one-name question (profile or entry) went to PLAN-07 deliverable 2. (landings/PLAN-13.md)
  **Read 2026-12-12 at PLAN-11's landing (#143):** its diff (27 files) touches neither `TopBar.svelte` nor `Avatar.svelte`,
  and its landing names `Avatar` (native `title`) as a follow-up, so it took none of the three points; the mailbox message
  was not acted on. (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — entry partly stale, corrected: the link now carries `aria-label` and `aria-current` (`TopBar.svelte:83-95`) and no native `title`; what stays open is whether a sighted user sees the current state. Minor, keep]
  - [keep: open_item — PLAN-11 took none of the three points; armed until a plan touches the top bar or `Avatar`, or the operator asks for a fix plan]
- **PLAN-11's unfinished sweep** (from its landing, L1-3, L2): about 20 lens views were not surveyed for hidden information
  (Welcome, Scope and Practice sheets, Gaps, Documents, Threat models, Incidents, ISMS, Risks, Catalogs, Reports, Compare,
  Risk register, Configuration, Persons, Profile); the native `title` remains on `Avatar.svelte` (`labelled`) and
  `GapStrip.svelte` (its tests assert the native `title`); the seal-versus-table test runs on one fixture in English only,
  and the end-to-end check runs on `/samm/payments/2026-q4`, not the `/samm/shop/2026-q4` the spec names. A follow-up
  survey is a plan only on the operator's word; PLAN-07, PLAN-08 and PLAN-12 each add controls that may need the tooltip.
  (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: native titles remain at `Avatar.svelte:31` and `GapStrip.svelte:43`; whether to survey the other views is the operator's]
  - [keep: open_item — armed until the operator stages a survey plan or accepts the gap]
- **The mock answers no `GET /api/v1/directory/me` for `local` and `no-rights`** (from PLAN-13's landing, L2-4, lesson
  `2026-12-11-09-006`): those users reach the profile only as "Something went wrong. Try again.", and a real server
  that also answers 404 for a local account would leave them in a retry loop. Owner decision: add the route to
  `local.json` and `no-rights.json`, or state in the specification what those users see; then a small plan.
  Re-read 2026-12-11 (`handle-open`): a search of `web-mock/src/main/resources/scenarios/` finds a top-level
  `GET /api/v1/directory/me` in eight scenarios and none in `degraded`, `local`, `login-trouble`, `no-rights` and
  `release`, so the gap is five scenarios, not two (`login-trouble` has no signed-in profile to open). (landings/PLAN-13.md)
  **Decided 2026-12-11 (operator, proposal 1 of `handle-open`; `## Decisions` entry of that date):** add the route to the
  mock scenarios that have a signed-in user (`local`, `no-rights`, probably `release` and `degraded`; `login-trouble`
  stays out) with the scenario-coverage test lesson `2026-12-11-09-006` asks for, as one small plan. The specification row
  for what a real server answers for a local account is NOT part of it. **Routed (operator, 2026-12-11): no plan of its
  own — folded into PLAN-07** (deliverable 1 for the fixtures, deliverable 4 for the scenario-list test; surface lines
  for `local`, `no-rights`, `release` and `degraded` added).
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (`directory/me` four times in the spec); open until PLAN-07 lands]
  - [keep: open_item — folded into PLAN-07's spec; closes when PLAN-07 ships the route and its test]
- **`personName` falls back to the pseudonym** (from PLAN-04's landing, L3-4, `services.ts:181`): a conforming server
  never sends a bound or unbound row without a name, so it is not reachable today, but AUN-DP-5 fails open there. Fold
  into the next plan that touches `services.ts` only on the operator's word. **Folded 2026-12-11 (operator: attach to a
  plan working in the area):** into PLAN-07 deliverable 3 (it edits `PersonPicker.svelte`; `forms/services.ts` and
  `pickers.test.ts` are on its surface); re-read at `services.ts:180-182`, still `person.name ?? person.pseudonym`.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (spec carries `personName`); `services.ts:181-182` unchanged; open until PLAN-07 lands]
  - [keep: open_item — folded into PLAN-07's spec; closes when PLAN-07 ships]
> ↪ Archived to history.md § "Watches" — PLAN-12 shipped as #150 (ab45d15) and kept one save-key predicate, SAVE_KEY at shortcuts.ts:175, deciding key against code; two layer-3 minors (StageTabs, Cmd/Ctrl+S) stay in landings/PLAN-12.md (history.md:1485-1494).
- **PLAN-09's two minors worth a word** (from PLAN-09's landing, L3-1 and L3-5): `web-mock/README.adoc:2656-2663` says an
  origin "that has no key is drafted from the answers, not answered `422 REQUIRED`", while a blank origin (`?origin=`)
  has no key either and does answer `422 REQUIRED` (`README.adoc:2294`) — the one CodeRabbit comment the lane left
  unfixed, verified by reading; and in a five-column report-preview table the header "Reference" breaks as "Referenc/e"
  at 320 and 390 px (`RenderedHtml.svelte:132`: the floor keeps a short word whole, not a nine-character one). Both are
  minors and stay in the landing record; a fix plan, or a fold into a staged spec that already declares the file
  (`web-mock/README.adoc` is on PLAN-14 and PLAN-19; the report preview is PLAN-19's), only on the operator's word. The
  other six minors (twin disagreement on odd data, the consistency test's population-wide non-vacuity, the 320 px
  test, the unnamed plan in `testing.adoc:237`) are in `landings/PLAN-09.md` only. (landings/PLAN-09.md)
  - [decided: handle-open 2026-12-14, 94% > 90 — minor (a), the README contradiction, placed under (ak) into PLAN-19 deliverable 6: `README.adoc:2660` gives `?origin=` (blank) as an origin that is drafted, while `:2294` and `RiskDraft.java:30,117` answer 422 REQUIRED for it, so `:2660` is the wrong sentence. Minor (b), "Referenc/e", stays a watch. See Decisions 2026-12-14 handle-open]
  - [keep: open_item — armed until PLAN-19 deliverable 6 lands and the operator decides on (b)]
- **PLAN-15's minors worth a word** (from PLAN-15's landing): the schema member `off` makes the generated configuration
  editor show a boolean per category row, and the label key `category.configuration.audit-notary.field.categories.off`
  does not exist in `messages_en.properties` or `messages_de.properties` (re-read: 0 matches; the sibling keys `.id` and
  `.exclude-kinds` exist), so the editor shows the raw name `off` where a label is missing (the leaf's reading of
  `forms/texts.ts:4,33`, not re-read). A small message-file fix; PLAN-11 and PLAN-12 both carry the message files, and a
  fold needs the operator's word. Beside it, the specification contradicts itself on the path scope of an
  administrator's commit (enforced by the application, and "not enforced until the library has it"), leaves "written
  completely" undefined, and leaves the bare word *category* without a ruling; AUN-GEN-7 names no verification. All
  minors, kept in `landings/PLAN-15.md`. PLAN-02 and PLAN-03 rewrite those pages and are the natural place to settle
  the three wording points. (landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — the label key is deliverable 6 of PLAN-17 (see Decisions, "PLAN-15's missing label key placed in PLAN-17")]
  - [keep: open_item — armed until PLAN-17 deliverable 6 lands; the three wording points wait for PLAN-02 and PLAN-03]
> ↪ Archived to history.md § "PLAN-04 and the dialog's Escape (closed watch)" — settled at PLAN-04's landing; PLAN-04 is shipped and its Escape rule is covered by the Chromium e2e. (The open IconButton Escape defect is the Open Defects entry, folded into PLAN-12.)
- **Carried over 2026-12-13 from `quality-improvements`: UA-110, the focus ring of the first list column** (inbox `quality-improvements-002.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-002.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `.triage__column--list` (`TriagePage.svelte:209-216`) sets `overflow-y: auto` and no `padding-inline-start`, so the 4 px focus ring of the row control (`RowLink.svelte:61-63`, `--focus-ring` `tokens.css:199`) is clipped on the left, and on the top of the first row and the bottom of the last (a leaf reading of CSS Overflow 3, re-read of the CSS at `c0cf02f`; no capture). The existing UA-110 test checks the column head, not the rows (`mobile.spec.js:2944-3010`). Minor: the ring stays visible on the other edges. Decision of the closed epic stands: fold into the next change of `TriagePage.svelte`; no staged plan claims it.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `TriagePage.svelte:209-216` has `padding-inline-end` only, no start padding; no staged plan touches the file]
  - [keep: open_item — owner of the choice: the operator; none of the staged plans touches `TriagePage.svelte`]
- **Carried over 2026-12-13 from `quality-improvements`: Playwright in CI: the default target's cadence and flake reading** (inbox `quality-improvements-003.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-003.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Standing decision of the closed epic (2026-12-08): the default end-to-end target runs on every push to `main` that touches the web code, non-gating (`e2e-sweeps.yml`, `continue-on-error`); no merge-queue or pull-request gate. Four push runs read green (`47956734685`, `48026453758`, `48094361024`, `48135092707`), about 17 to 26 minutes each; `counts.flaky` was never read (the artifact `e2e-sweeps-default`). WHAT WOULD CHANGE IT: a red default job on a push, or about ten runs read with `counts.flaky`. The runs `05b3bd1`, `3850bb3` and the merge-queue run `48025431589` were never read.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — factual correction: the default job is `continue-on-error` on a push (`e2e-sweeps.yml:65-71`), so its green conclusion is no evidence about flakiness; read `counts.flaky` of the artifact instead. Keep]
  - [keep: open_item — owner of the read: the operator gives run ids (`gh run list --branch main`) or reads `counts.flaky`]
- **Carried over 2026-12-13 from `quality-improvements`: The configuration rights test can time out (the `forms/` trigger)** (inbox `quality-improvements-004.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-004.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `views/configuration/configuration.test.ts` rights test: 46 percent of its time is the form kit's open and save; a change of `forms/` is the only remedy. TRIGGER (operator, 2026-12-05): stage a `forms/` plan only when a test times out or runs above 7.5 s in CI or at a load of 40 or more; `slowTestThreshold: 7_500` is set, and two `main` push runs showed no slow line (a weak reading: the reporter's single-test line was not checked).
  - [decided: handle-open 2026-12-15 at 70, 75% > 70 — keep: `web-app/vite.config.ts:132-138` still sets `testTimeout: 15_000` and `slowTestThreshold: 7_500`; the trigger is unchanged; the reading of two `main` push runs is not re-read (CI)]
  - [keep: open_item — no plan; the trigger stages it; read the Vitest step of the next CI runs]
- **Carried over 2026-12-13 from `quality-improvements`: Owner point 168 remainder: the Owner-role picker says 'The list could not be loaded.' in the mock** (inbox `quality-improvements-005.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-005.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  The fold of the configuration page is done (q-i PLAN-22). The note is a known limit of the mock, asserted on purpose (`web-e2e/tests/configuration.spec.js:169-172`): `config-admin.json` declares no `GET /api/v1/catalogs/role` (`catalog-admin.json` does; the engine answers an undeclared route `404 MOCK_NO_ROUTE`, `MockEngine.java:356-368`), the schema field is `x-catalog: role` (`admin-configuration-schema.json:326`), and no `team` field exists. Re-read at `c0cf02f`. PLAN-14 claims `config-admin.json`; adding the route and changing the assertion is a mock-data addition it may take, not a leftover (a limit, not a false claim).
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `catalogs/role` is served only by `catalog-admin.json` (10 hits), none by `config-admin.json`; the e2e spec asserts it as a limit of the mock]
  - [keep: open_item — fold into the next change of the scenarios, or leave; PLAN-14 touches the file]
- **Carried over 2026-12-13 from `quality-improvements`: 'Add row' reads the same on every schema table (owner point 170)** (inbox `quality-improvements-006.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-006.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `TableField.svelte:134-156` passes neither `addLabel` nor `rowName` to `DataTable` (`DataTable.svelte:218`, `:162-164`, `:194-196` fall back to `form.table.add`, 'Edit row N', 'Remove row N'; `messages_en.properties:364-370`), so tables on one page share an accessible name: the configuration page has 4 table fields (`/repositories`, `/rights`, `/categories`, `/directory/backstage/lifecycle`; the closed epic's 'about 8' counted the eight folded sections, corrected here), the incident-report schema 7 object arrays over several parts. Minor (a screen-reader list of identical names; the table caption sits beside the control). Fix set: `TableField.svelte`, the two message files, `table.test.ts` and 27 e2e lines that look the button up by name ('Add row' 24 English, 3 German; 16 scoped to a table, 11 page-wide) plus many more for 'Edit row N' and 'Remove row N'. Needs the per-table wording, which only the owner can give; asked at the outline of the plan that takes it. Point 169 (a break after the slashes of an address) is closed as fine (q-i PLAN-13).
  - [decided: handle-open 2026-12-14 at 70, 88% > 70 — one statement corrected: PLAN-20 lists `TableField.svelte` and `DataTable.svelte` (observed, for comment edits, deliverable 5); the wording stays unplaced and the operator's]
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — placed in **PLAN-21** deliverable 6 as a design question (documents only: the three pages that state "every table has the same Add row act", `web-app.adoc:533`, `visual-design.adoc:934`, `rest-api.adoc:8644`); the wording is asked at PLAN-21's outline. A name per table is a view change, staged as a plan of its own only on the operator's word. See Decisions 2026-12-14 Add row]
  - [keep: open_item — owner of the wording: the operator; asked at PLAN-21's outline; `TableField.svelte` stays unclaimed by a code plan]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-11 residue of the closed epic (latent code and test minors)** (inbox `quality-improvements-007.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-007.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) date-time overlap hour for 'edited away and back' (`dateTime.ts:79`, `DateTimeField.svelte:95`; not run); (b) a `Toggle` that never gets a `focusout` in Safari is not named as a limit; (c) UA-059 asserts only the secondary Save; (d) three latent minors, re-read at `c0cf02f`: `ReleaseFlow.svelte:281-293` `retry()` has `try … finally` and no `catch` (the only caller, `DocumentReleaseView.svelte:165-168`, never rejects today), `TargetsEditor.svelte:115-118` puts the practice id and `testId` unescaped into an attribute selector (ids are fixed SAMM ids today), `web-e2e/tests/helpers/samm.js:220-232` swallows any failure that includes 'Test ended' although its comment says 'the whole of what it says'; (e) nine `bind:this` state refs. Info: none is reachable with today's inputs. Decision of the closed epic: (d) folds into the next change of those three files; (a) waits for a trigger.
  - [decided: handle-open 2026-12-15 at 70, 78% > 70 — keep: lines moved, claims hold at `origin/main`: `ReleaseFlow.svelte:285-293` `retry()` has `try … finally` and no `catch`; `TargetsEditor.svelte:120` puts `testId` and `practice` unescaped into `input[data-testid="…"]`; `web-e2e/tests/helpers/samm.js:220-232` matches `'Test ended'` by `includes` in a list whose comment says "each the whole of what it says"; the caller of `retry()` is now `DocumentReleaseView.svelte:384` (`onreload={reload}`), whether `reload` never rejects is not re-read, so the "never rejects today" claim is carried; (a) at `dateTime.ts` is not run]
  - [keep: open_item — no plan; fold into the next change of the named files]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-12 residue of the closed epic (kit guards and the not-seen rendering checks)** (inbox `quality-improvements-008.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-008.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) the `REACH_IN` scan (`components.test.ts:923`, `:934-944`) covers the kit directories only and names `btn` and `link`; the views hold 11 `:global(` reach-ins in 8 files into `.ui-icon` (5), `.mascot` (3), `.meter`, `.field`, `.section__title` (1 each) and none into `.chip` or `.notice`. **Two claims of the entry are CONTRADICTED**: the guard on the Chip default is not satisfied by a comment (`styleOf` strips comments, `test/styles.ts:15-20`; the guard is `display.test.ts:144-149`, which fails if the declaration goes), and `web-e2e/pom.xml:25-27` is not stale (it names the base ports and the worktree offset as `ports.js` does). The Chip wrapping test re-implements `var()` resolution (`display.test.ts:155-175`) and proves the CSS text, not a cascade (info). Not-seen rendering checks (Firefox and WebKit engines, the filled `Button` in a block parent, the wizard's disabled-reason frame): the operator's own question, a dependency-class decision.
  - [decided: handle-open 2026-12-14 at 70, 78% > 70 — keep; one line corrected: the REACH_IN scan is now at `components.test.ts:1128`]
  - [keep: open_item — (a) to (c) fold into the next change of the kit; the not-seen checks are the operator's]
- **Carried over 2026-12-13 from `quality-improvements`: Lessons routed to the closed epic, cluster B: async continuations in a view** (inbox `quality-improvements-009.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-009.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  A view's async continuation needs four checks (owner, freshness, outcome, target existence) keyed by the address it started for; the lesson proposes a kit helper bundling owner and freshness; `focusAfter` (`web-app/src/lib/focus.ts:18`) has 18 call sites, one with its own guard (not re-read). Decision (2026-12-08): the rule stays; the helper and the audit come with the next change of a view that has an async continuation. Clusters (A) and (C) shipped in q-i PLAN-15.
  - [decided: handle-open 2026-12-15 at 70, 80% > 70 — keep, one figure corrected: `focusAfter` (`web-app/src/lib/focus.ts:18`) has 24 call sites outside tests at `origin/main`, not 18; the decision of 2026-12-08 stands (the rule stays; the helper and the audit come with the next change of a view that has an async continuation)]
  - [keep: open_item — carried by no plan; owner: the operator]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-13 findings of the closed epic (screenshot critique)** (inbox `quality-improvements-010.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-010.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Four defects seen by the critique (`doc/development/screenshot-critique.adoc`): (1) UA-110, see its entry; (2) 'Add row', see its entry; (3) the configuration page's height (answered by the fold, q-i PLAN-22); (4) `DateTimeField.svelte:72` appends `form.date.zone` to the hints of every non-`date` field, so 'Record a notice' says 'Date and time in the time zone Europe/Berlin.' six times: whether it is said once per form is the owner's design choice. Not seen: stacked `GridTable` heads in Firefox and Safari, the wizard's disabled-reason frame, the filled `Button` in a block parent, the blur-then-live layout shift, screen-reader silence after blur, the `Toggle` `focusout` in Safari; the white diagram background in dark on `threat-models.model` was not checked.
  - [decided: handle-open 2026-12-15 at 70, 82% > 70 — (1) and (2) have their own entries (UA-110: fold into the next change of `TriagePage.svelte`; 'Add row': PLAN-21 deliverable 6); (3) is answered by the fold; (4) is re-read at `origin/main` (`DateTimeField.svelte:72` adds `form.date.zone` to every non-`date` field) and `doc/development/screenshot-critique.adoc:163-166` already records it as "Seen, defect", handed on for the owner's choice: a minor, so no leftover under (ak); it folds into the next change of `DateTimeField.svelte`, no staged or running plan touches it, and the choice (once per form or per field) is asked when that change is staged; the not-seen checks are infos. See Decisions, "PLAN-13's critique findings: the zone hint folds"]
  - [keep: open_item — owner of the choice: the operator; the zone hint of (4) folds into the next change of `DateTimeField.svelte`; the not-seen checks wait for a plan that has a use for them]
- **Carried over 2026-12-13 from `quality-improvements`: The merging-head gap and the documentation minors of the closed epic** (inbox `quality-improvements-011.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-011.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (1) `.claude/skills/execute-plan/scripts/land-pr.sh:10-25` checks CI, unresolved threads and the file count and never the reviewer or `coveredCommitId`; `review-gate` answers `merge_allowed: true` through the credit of an earlier head (plan-marshall's; lessons `2026-12-11-07-002`, `2026-12-13` recurrence). Of the closed epic's ten merges four were on a reviewed head, three by waiver, three without a review on the merging head; in this epic #141, #135 and #149 went through on the operator's ruling. Whether `land-pr.sh` should check it is the operator's, a plan of its own. (2) The closed epic's PLAN-15 minors M-1 to M-6 (rules 3 and 4 shortened, '70 against 66 minutes', two uncited Playwright statements, the dark-theme wording, three over-long lines) stay unplanned minors.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `land-pr.sh:10-25` checks green checks, unresolved threads and file count only, no reviewer and no covered commit; decide rule 6 first]
  - [keep: open_item — owner of the choice on `land-pr.sh`: the operator]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-20 residue of the closed epic (the shell scripts; q-i PLAN-20)** (inbox `quality-improvements-012.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-012.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Still open after q-i PLAN-21: the tree guard of `web-app/stop.sh:60-69` (a parent holding a hand-started `npm run dev` with a reused PID would be signalled) and the missing start lock (`start.sh:96-97`), a test that drives `web-mock/start.sh`, the points not shown by reading (`curl` through `http_proxy`, bash 3.2, BSD `sed`, the real Vite command line on another platform), `.claude/skills/audit-notary-design/SKILL.md:444-459` could name the two scripts. Decision (2026-12-08): NO plan; what would change it: anyone hitting the refusal after a reboot, or the next change to `dev-server.sh` or `start-menu.sh`.
  - [decided: handle-open 2026-12-15 at 70, 76% > 70 — keep: the guard moved to `web-app/stop.sh:70-74` (`dev_server_runs_vite` over the tree, before `kill`), and `start.sh` still has no start lock (no `lock`, `flock` or `noclobber` in it); the decision of 2026-12-08 stands, no plan]
  - [keep: open_item — no plan; the trigger stages it]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-21 residue of the closed epic (the shell scripts; q-i PLAN-21)** (inbox `quality-improvements-013.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-013.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) DECISION, the sticky refusal of a foreign PID (`dev-server.sh:19-27`, `start.sh:66-70`, `stop.sh:56-62`): keep it, or heal a record whose PID this user cannot signal; the operator's. (b) The `ps`-failure case of `dev-server.test.sh:266-277` cannot fail against the old code: **corroborated and placed into PLAN-20, deliverable 1** (decision (ak)). (c) Unsourced comments: `start-menu.sh:74-76` (range collation 'observed'), `dev-server.sh:104-106` and `:32-33` (the `ps` exit status 'observed'), which `AGENTS.md` forbids; `dev-server.sh:17-18` and `dev-server.test.sh:235` name versions or the platform and are fair; three comments, not false claims, so minors. (d) to (g) edge inputs, wording, a read error; not shown by reading. Decision (2026-12-08): no plan for the rest.
  - [decided: handle-open 2026-12-15 at 70, operator word "1" — (a): the refusal of a recorded PID that this user may not signal stays as the design (`dev-server.sh:120-126` `dev_server_is_foreign`, `start.sh:66-70`, `stop.sh:56-59`, re-read at `origin/main`); the message names the by-hand removal. See Decisions, "The foreign-PID refusal stays"]
  - [keep: open_item — (a) is answered; (c) and (d) to (g) fold into the next change of the scripts]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-22 residue of the closed epic (forced colors and the rest; q-i PLAN-22)** (inbox `quality-improvements-014.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-014.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Open after q-i PLAN-23: (d) the sweeps have no forced-colors pass over any view (the configuration page has one targeted test, `forced-colors.spec.js`); (f) `ConfigurationView` passes no `showMissing`, so the missing-field path of the fold is reached by unit tests only; the lane's nits F7 and F10; (h); (i) `runbook_lane resolve` reads `sonar not_configured` for a project Sonar analyses (see the Open Defect 'PLAN-04's landing facts incomplete'). The pages' claims of (a), (b), (c), (e), (g) were retired by q-i PLAN-23.
  - [decided: handle-open 2026-12-15 at 70, operator word "2" — (d) placed in **PLAN-21** deliverable 8 (documents only: one sentence in `visual-design.adoc` naming what the forced-colors test covers and that neither sweep runs under forced colours); re-read at `origin/main`: `forced-colors.spec.js` is the only test with `forcedColors: 'active'`. Whether a pass over the views is built stays the owner's. (i) is the missing `credentials_config` cause (see Decisions, "The cause of `sonar_open_new_issues=n/a`"). See Decisions, "Forced colours: PLAN-21 deliverable 8"]
  - [keep: open_item — owner of the pass over the views: the operator; the sentence is PLAN-21's deliverable 8; (f), F7, F10 and (h) are not re-read]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-23 residue of the closed epic (latent folding and the counts; q-i PLAN-23)** (inbox `quality-improvements-015.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-015.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) `SchemaField.svelte:99-113` starts from an empty set when `folded` changes after mount and `Disclosure.svelte:47` (`expanded = $bindable(open)`) resets an unbound choice when `open` changes, neither reached by a current caller (`ConfigurationView.svelte:347-349` passes constants) and the comment names only the `props_invalid_value` case; (b) the comment above `flushSync()` in `SchemaForm.svelte:272-276` is exact about the one page it cites, but Svelte forbids the call inside an effect (`errors.js:272-281`, `flush_sync_in_effect`); the seven call sites of `focusField` are handlers or `await` continuations after `tick()`, none in an `$effect`; (d) the counts of the end-to-end tests disagree between `web-e2e/README.adoc:14-16` (1,030 and 1,248) and `doc/development/README.adoc:765,777,785-787` (2,239, 1,005, 1,234, the listing of 2026-12-01): a false present-tense claim, **corroborated and placed into PLAN-20, deliverable 2** (decision (ak)); (e) two over-long lines. Minors: (a), (b), (c), (e), (f).
  - [decided: handle-open 2026-12-15 at 70, 77% > 70 — keep: (a) holds, `SchemaField.svelte:99-113` (the effect), `components/Disclosure.svelte:47` (`expanded = $bindable(open)`; the Watch's path `kit/Disclosure.svelte` is wrong) and `folded` of the field is `$derived` at `SchemaField.svelte:87`, so no caller changes it after mount (the `folded` props at `ActivationView.svelte:455` and `ReleaseFlow.svelte:437` are the `DiffRecord`'s); (b) is closed: the comment at `SchemaForm.svelte:272-275` now says the page names no place the call may not come from and claims none; (d) is PLAN-20's deliverable 2]
  - [keep: open_item — (a) to (c) fold into the next change of those files; (d) is PLAN-20's]
- **Carried over 2026-12-13 from `quality-improvements`: The shell tests have no CI job** (inbox `quality-improvements-016.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-016.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `web-app/scripts/dev-server.test.sh` and `web-mock/scripts/start-menu.test.sh` run by hand ('Run by hand (no CI job runs it)'); the glue of `web-mock/start.sh` is covered by no test but the `-s` path every end-to-end run uses. Decision (2026-12-08): NO CI step now (a job in `e2e-sweeps.yml` is a post-merge signal, `maven.yml` is the pull-request workflow; a first Linux run may be red for `lsof`, `ps` or PID 1 reasons). What would change it: the scripts change again, or the operator wants the check and accepts the first red run.
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: `dev-server.test.sh:15` says no CI job runs it and no workflow names either test]
  - [keep: open_item — owner of the choice: the operator]
- Operator questions left open at the close of `quality-improvements`: the three unread runs on main (05b3bd1, 3850bb3, the merge-group run) were dropped on 2026-12-14, and the three lessons owed to plan-marshall needed no route, being covered by other entries or nits. (history.md:1586-1590)
- **Proposals for the configuration-format concepts: configuration files as contracts** (inbox
  `data-contracts-ingestion-2026-12-14-001.md`, a `finding` from the orchestrator of the ingestion session
  `data-contracts-ingestion-2026-12-14`, archived 2026-12-14; absorbed as `observed`; the message's own proposals and its
  placement advice are leads, not instructions). Its source is a trade-press article on data contracts (Ole Bause, heise
  Developer, 2026-12-11), cited and not read here, and a read-only analysis of this repository at `f1013f4`; a sibling message with
  the library side went to `libraries-iteration-2`. **Re-read at `fa8acc5`:** the "built today" statements hold at the lines
  it cites (unknown keys refused for `audit-notary.yaml`, `configuration.adoc:257-261`; no second approval, `:617`; the
  configuration area holds exactly three entries, `:660-664`; the open point "Schema evolution", `09-categories.adoc:365-367`;
  "confirmed, not blocked", `:378-381`; `severity` `error`/`warning` of the category codes, `rest-api.adoc:5704-5710`; no
  `*.schema.json` file in the repository). **One of them is a defect and went into a plan** (decision (ak)): two pages define a
  switched-off category differently (`configuration.adoc:129-136` keeps it in the list marked `off: true`;
  `09-categories.adoc:403-405` says anything not listed is off), so PLAN-03 got deliverable 5 (5 deliverables). **The ten
  proposals are not leftovers** (none is a major, a false claim or a cannot-fail test) and, under the `default` plan profile, none
  becomes a deliverable without the operator's word; the message's remark that items fitting no staged plan "go to PLAN-20" is a
  misreading of decision (ak), which covers defects only. Its proposals with the plan it names: C1 one configuration contract per file
  kind, C2 the split schema against policy, C5 a version of the category definition recorded with each saved document (needs the
  library), C8 a named owner per category and module, C9 the layout of the configuration area (all PLAN-03, deliverables 1 and 3);
  C3 a severity per rule and C6 a time-boxed "confirmed, not blocked" and C7 drift monitors (PLAN-17, deliverables 1 and 3); C10 name
  the limit of each presence check (PLAN-14, deliverable 3: PLAN-14 is running, so a mailbox finding only, not yet sent); C4
  published schema files and CI validation of the configuration repository (the implementation plan of the configuration
  format, not staged; "recommended or required" is the owner's). Nothing else in the message is checked here.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — the one defect is placed (PLAN-03 deliverable 5, spec re-read); the ten proposals stay with the operator, who may fold them while PLAN-03 is unlaunched]
  - [decided: handle-open 2026-12-14, the operator worded a separate collection plan — C1 to C9 are placed in **PLAN-21** (staged, WS-10, 5 deliverables; follows PLAN-03 and PLAN-17), not in PLAN-03; C10 stays PLAN-14's mailbox finding, not yet sent. PLAN-03 launches as staged. See Decisions 2026-12-14 PLAN-21]
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — C10 is placed in **PLAN-21** deliverable 7 (PLAN-14 shipped, so no mailbox; see Decisions, "Proposal C10 ... placed in PLAN-21")]
  - [keep: open_item — armed until PLAN-21 lands; C1 to C10 are all placed]
> ↪ Archived to history.md § "Catalog repository (closed question)" — settled by decisions (o) and (y); ADR-0008 (PLAN-18, #149) writes the placement.
- **The Catalogs lens and the catalog picker have no screenshot critique** (from PLAN-05's landing, #166; held lesson `plan-05-declared-catalogs-021`): the project rule says every change to the look of the web app goes through `/audit-notary-design` with its screenshot critique; PLAN-05's run captured only the service entry sheet picker and not the Catalogs lens list columns, a read-only catalog reference, nor a retired entry already chosen in a picker (its landing residue; `doc/development/screenshot-critique.adoc` has no PLAN-05 capture). Not one of the three classes of rule (ak) (a verification owed, not a defect, a false claim or a cannot-fail test), and no staged plan touches `web-app/src/lib/views/catalogs/`. The process half (an owed critique needs an owning step) duplicates the existing lesson `2026-12-11-09-005`.
  - [keep: open_item — armed until the next change of `views/catalogs/` or an `/audit-notary-design` run on the lens captures the three views; owner: the operator]
- **Owner checks owed from PLAN-03** (#164, landings/PLAN-03.md, L3-8 and L3-10): the ADR-0009 owner quotes were found to match the epic decisions (a), (b), (h); open for the owner's reading are ADR-0007's "Corrected" note and the changed _Removing_ clause against the rule that an accepted record is not reworded (ADR-0009 says it "amends neither"), the three-entry limit of `administer-categories`, and the "owner answered 2026-12-14" attributions of `configurable-content.adoc:268-274`.
  - [keep: open_item — owner checks; armed until the owner has read the four points]

<!-- end-condense-generation: 3 -->

## AGENTS.md rule 6 and the review policy (closed defect, PLAN-02 candidate -013)

Settled 2026-12-15: the operator's chore pull request #174 (merge commit `b56308e`) relaxed rule 6 of `AGENTS.md` to one `coderabbit` review of the pull request with no unresolved thread; `re_review_on_branch_cleanup` is `false` in `.plan/marshal.json`. The entry below is the defect as it stood in `epic.md` `## Open Defects`, verbatim.

- **The review policy and `AGENTS.md` rule 6 disagree** (PLAN-02's lane, candidate `-013`, 2026-12-14): rule 6 says the plan hands
  the pull request over only when `coderabbit` has reviewed THE HEAD THAT IS MERGED and "an earlier reviewed head is no exemption";
  the operator told PLAN-02's run twice that one `coderabbit` review on record is enough, and the manifest still carried
  `re_review_on_branch_cleanup: true`, `re_review_on_timeout: ask`, `re_review_await_timeout_seconds: 600`, so the run waited for a
  review it did not need. PLAN-18 (#149) and PLAN-02 (#154) merged with an unreviewed final head on the operator's ruling; PLAN-12's
  lane reports a review of its merged head. A decision for the owner: relax rule 6 and the re-review settings (one review of the pull request
  suffices), or keep rule 6 and record the operator's override as an exception. The orchestrator changes neither `AGENTS.md` nor
  `.plan/marshal.json`.
  **Recurred 2026-12-15** at PLAN-03's landing (#164, `0b9abf43`): CodeRabbit's only formal review covers `09fbafa0`; its check on `f6a9730` and the rebased head `ff6aee4` was neutral (hourly quota); the operator decided "merge / finalize" with that known and the done-rule `review_complete_after_handling` counted the earlier review (held lesson `plan-03-content-structure-concept-006`, folded here).
  **Recurred 2026-12-15** at PLAN-05's landing (#166, `4e04703`): CodeRabbit reviewed the heads `c3d402d` and `9d0f068` and never the merged head `f9691a6` (its hourly review quota was spent); the operator selected "Merge anyway (record reason)" and the merge ran under a `barrier-ask-override` for the gap class `review-barrier-gap`. Held lesson `plan-05-declared-catalogs-010` (batch all fixes of one review into one push) is folded here; the refusal of a chat instruction by the override is designed behaviour, not a defect. (landings/PLAN-05.md)
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — rule 6 is relaxed to "at least one `coderabbit` review on the pull request and no unresolved thread", and `re_review_on_branch_cleanup` goes to `false`. Follow-up named: a chore pull request of the operator that edits `AGENTS.md` rule 6 and `.plan/marshal.json` (`re_review_on_branch_cleanup`, and the knob `decision_confidence_threshold` 70 already edited there); the orchestrator edits neither. Until it merges, a plan-marshall run still waits per the manifest]
  - [keep: open_item — armed until the operator's chore pull request has merged]

## PLAN-16's unverified leads (closed Watch, relocated 2026-12-21 from epic.md § Watches)

- **PLAN-16's unverified leads** (landings/PLAN-16.md, layer 3 not shown by reading): three external particulars of the SAMM concept — the 2023 post's 2.50-of-3.00 example, the benchmark data set excluding customised computations, and the quotation "couldn't foresee a practical scenario" (`doc/concepts/category-samm.adoc:165-171`, `:243`) — are cited to their posts but not read against them; and the meaning of the decision letters (n), (r), (s), (ab) the concept cites. Check the three particulars against the posts at the implementation plans' outline (AGENTS.md: every statement about an external product cites its source) or when PLAN-23 runs. Armed until then.
  - [decided: handle-open 2026-12-15, 80% > 70 — retired on a positive account: the two posts were read through the web reader and compared with `doc/concepts/category-samm.adoc` (`:150-171`, `:238-246`). The 2023 post (2023-02-28, "The Not Applicable Question") sets one activity of the Security Architecture practice to not applicable and states "the maximum possible score for the Security Architecture Practice is 2.50 out of 3.00" (concept `:165-166` agrees); it advises assessing work an organisation chooses not to do as "not performed" (0.0) in the baseline and across all roadmap milestone targets (`:157-160`), and presenting status against a maximum achievable score or progress toward targets rather than a perfect 3.00 (`:164-166`); it says scores of a customised computation are no longer comparable with other organisations' assessments or the benchmark and are "not acceptable for inclusion in the Benchmark initiative's data set" (`:168-171`); its sentence "we couldn't foresee a practical scenario where it would make sense in practice" is a consensus of the SAMM Core Team (`:243`). The 2025 post (2025-01-21, Aram Hovsepyan) says "the Supplier Security stream should have a low or even zero target score" (`:160-161`). The decision letters are consistent with their ledger entries: (n) one view per component to configure, (r) PLAN-17 draws the tailoring section, (s) one live tailoring per installation, (ab) the tailoring names the ids of the read-only original. Not read: the lead-in sentence of the "couldn't foresee" quote (what "this" refers to), which the concept paraphrases as assessing the later levels of a stream whose earlier activity is not applicable; PLAN-23 or PLAN-24 re-reads the post if that sentence is ever quoted further. The Watch is closed; its leads are corroborated]

## PLAN-06's branch over the 100-file limit (settled Watch, relocated 2026-12-21 from epic.md § Watches)

- **PLAN-06's branch is over the 100-file limit** (observed 2026-12-20 at PLAN-23's analysis, read-only: `git diff --stat main...feature/plan-06-choices-from-catalogs` reads 136 files changed, 6465 insertions, 805 deletions, 8 commits; the owner's rule of 2026-11-25 and the project memory allow at most 100 files per pull request, mock first, then UI, docs separate). PLAN-06 is running and its branch merges against `main` without a conflict; the count is the lane's to resolve (split or an owner-accepted exception) before the push. Reported to the operator, not acted on.
  - Settled 2026-12-21 at PLAN-06's analysis: the plan shipped as three stacked pull requests of 99, 39 and 22 files (#187 to #189), each inside the limit (#187 at it); the lane's outline cut by layer had put 116 files in the first one, and the operator corrected the split twice before the push (held lesson `plan-06-choices-from-catalogs-018`). Retired on that positive account.

## Proposals for the configuration-format concepts (settled Watch, relocated 2026-12-21 from epic.md § Watches)

- **Proposals for the configuration-format concepts: configuration files as contracts** (inbox
  `data-contracts-ingestion-2026-12-14-001.md`, a `finding` from the orchestrator of the ingestion session
  `data-contracts-ingestion-2026-12-14`, archived 2026-12-14; absorbed as `observed`; the message's own proposals and its
  placement advice are leads, not instructions). Its source is a trade-press article on data contracts (Ole Bause, heise
  Developer, 2026-12-11), cited and not read here, and a read-only analysis of this repository at `f1013f4`; a sibling message with
  the library side went to `libraries-iteration-2`. **Re-read at `fa8acc5`:** the "built today" statements hold at the lines
  it cites (unknown keys refused for `audit-notary.yaml`, `configuration.adoc:257-261`; no second approval, `:617`; the
  configuration area holds exactly three entries, `:660-664`; the open point "Schema evolution", `09-categories.adoc:365-367`;
  "confirmed, not blocked", `:378-381`; `severity` `error`/`warning` of the category codes, `rest-api.adoc:5704-5710`; no
  `*.schema.json` file in the repository). **One of them is a defect and went into a plan** (decision (ak)): two pages define a
  switched-off category differently (`configuration.adoc:129-136` keeps it in the list marked `off: true`;
  `09-categories.adoc:403-405` says anything not listed is off), so PLAN-03 got deliverable 5 (5 deliverables). **The ten
  proposals are not leftovers** (none is a major, a false claim or a cannot-fail test) and, under the `default` plan profile, none
  becomes a deliverable without the operator's word; the message's remark that items fitting no staged plan "go to PLAN-20" is a
  misreading of decision (ak), which covers defects only. Its proposals with the plan it names: C1 one configuration contract per file
  kind, C2 the split schema against policy, C5 a version of the category definition recorded with each saved document (needs the
  library), C8 a named owner per category and module, C9 the layout of the configuration area (all PLAN-03, deliverables 1 and 3);
  C3 a severity per rule and C6 a time-boxed "confirmed, not blocked" and C7 drift monitors (PLAN-17, deliverables 1 and 3); C10 name
  the limit of each presence check (PLAN-14, deliverable 3: PLAN-14 is running, so a mailbox finding only, not yet sent); C4
  published schema files and CI validation of the configuration repository (the implementation plan of the configuration
  format, not staged; "recommended or required" is the owner's). Nothing else in the message is checked here.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — the one defect is placed (PLAN-03 deliverable 5, spec re-read); the ten proposals stay with the operator, who may fold them while PLAN-03 is unlaunched]
  - [decided: handle-open 2026-12-14, the operator worded a separate collection plan — C1 to C9 are placed in **PLAN-21** (staged, WS-10, 5 deliverables; follows PLAN-03 and PLAN-17), not in PLAN-03; C10 stays PLAN-14's mailbox finding, not yet sent. PLAN-03 launches as staged. See Decisions 2026-12-14 PLAN-21]
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — C10 is placed in **PLAN-21** deliverable 7 (PLAN-14 shipped, so no mailbox; see Decisions, "Proposal C10 ... placed in PLAN-21")]
  - [update 2026-12-21: PLAN-21 landed (#190, `e4e25e6f`, landings/PLAN-21.md): C1 to C10 are all written into the pages as design (contract table, owner, severities, version of a category definition, schema publication and the CI recipe, the per-table Add row wording, the limit of the presence check, forced colours). Two gaps went to Open Defects (the place of the catalog declarations, the carrier of the warnings and the owner in the register); what stays the operator's is whether the proposals are "recommended or required" and the one-line fixes of the landing record]
  - [decided: analyze 2026-12-21 — the trigger "armed until PLAN-21 lands" has fired and every proposal is placed; retired on that positive account, the two remaining gaps have their own Open Defects]

## PLAN-13 and PLAN-04 leftovers folded into PLAN-07 (settled Watches, relocated 2026-12-21 from epic.md § Watches)

- **The mock answers no `GET /api/v1/directory/me` for `local` and `no-rights`** (from PLAN-13's landing, L2-4, lesson
  `2026-12-11-09-006`): those users reach the profile only as "Something went wrong. Try again.", and a real server
  that also answers 404 for a local account would leave them in a retry loop. Owner decision: add the route to
  `local.json` and `no-rights.json`, or state in the specification what those users see; then a small plan.
  Re-read 2026-12-11 (`handle-open`): a search of `web-mock/src/main/resources/scenarios/` finds a top-level
  `GET /api/v1/directory/me` in eight scenarios and none in `degraded`, `local`, `login-trouble`, `no-rights` and
  `release`, so the gap is five scenarios, not two (`login-trouble` has no signed-in profile to open). (landings/PLAN-13.md)
  **Decided 2026-12-11 (operator, proposal 1 of `handle-open`; `## Decisions` entry of that date):** add the route to the
  mock scenarios that have a signed-in user (`local`, `no-rights`, probably `release` and `degraded`; `login-trouble`
  stays out) with the scenario-coverage test lesson `2026-12-11-09-006` asks for, as one small plan. The specification row
  for what a real server answers for a local account is NOT part of it. **Routed (operator, 2026-12-11): no plan of its
  own — folded into PLAN-07** (deliverable 1 for the fixtures, deliverable 4 for the scenario-list test; surface lines
  for `local`, `no-rights`, `release` and `degraded` added).
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (`directory/me` four times in the spec); open until PLAN-07 lands]
  **Settled 2026-12-21:** PLAN-07 shipped (#195) the route in every scenario with a signed-in user and the scenario-list
  test (`ProfilesTest.java:95`, `:129-131`, derived from the scenario folder; whether it fails at the plan's base for
  `local` was not run). (landings/PLAN-07.md)
  - [decided: analyze 2026-12-21 — PLAN-07 landed (#195) with the route and its test; closed on the landing record]
- **`personName` falls back to the pseudonym** (from PLAN-04's landing, L3-4, `services.ts:181`): a conforming server
  never sends a bound or unbound row without a name, so it is not reachable today, but AUN-DP-5 fails open there. Fold
  into the next plan that touches `services.ts` only on the operator's word. **Folded 2026-12-11 (operator: attach to a
  plan working in the area):** into PLAN-07 deliverable 3 (it edits `PersonPicker.svelte`; `forms/services.ts` and
  `pickers.test.ts` are on its surface); re-read at `services.ts:180-182`, still `person.name ?? person.pseudonym`.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — already folded into PLAN-07 (spec carries `personName`); `services.ts:181-182` unchanged; open until PLAN-07 lands]
  **Settled 2026-12-21:** PLAN-07 shipped (#195) `personName` falling back to the catalogue key `form.mark.former`, with
  `services.test.ts` (en and de) and `pickers.test.ts:736` (the latter on an artificial `bound` person with a null name).
  (landings/PLAN-07.md)
  - [decided: analyze 2026-12-21 — PLAN-07 landed (#195) with the fallback and its tests; closed on the landing record]

## Open defects and watches retired at the epic's closing (handle-open 2026-12-21, relocated from epic.md § Open Defects and § Watches)

- **`corpus dependencies` reads seven specs as unreadable** (found 2026-12-11 at PLAN-09's emit): PLAN-03, -05, -06,
  -07, -08, -17 and -19 answer `dependency declaration unreadable` and are sequenced as `indeterminate`, although their
  `- Depends on:` bullets are well formed. The seven are exactly the seven whose `## Claim Labels` hold a verdict
  stamped by `ui-extensibility/cleanup` with evidence beginning "depends on PLAN-…" (`evidence:.*depends on` counts 1 in
  each of them and 0 in the eight that parse); the reader's attempt rule is the likely mechanism (lesson
  `2026-12-11-18-001`, plan-marshall). Nothing was wrongly admitted: each of the seven waits on a plan that has not
  landed. It becomes a wrong reason once those land. Workaround, only on the operator's word: re-stamp the seven
  verdicts with evidence that does not open with the label words. (`corpus dependencies`, `plans/PLAN-19-…md:117`)
  - [decided: handle-open 2026-12-14, 92% > 90 — the trigger is gone here: `corpus dependencies` run in this turn reports 0 indeterminate and 0 unreadable; no staged spec carries the evidence text any more. The entry stays as the pointer to lesson `2026-12-11-18-001` (plan-marshall's reader). See Decisions 2026-12-14 handle-open]
  - [decided: handle-open 2026-12-21 at 70, 90% > 70 — retired: the trigger has fired and the reader defect is plan-marshall's (lesson 2026-12-11-18-001, decided 2026-12-14); `corpus dependencies` reads 0 indeterminate]
- **The interim writer rule survives in two use-case pages** (from PLAN-15's landing, L3-1, major; reported to the
  operator 2026-12-11): `doc/use-cases/09-categories.adoc:21-23` and `doc/use-cases/10-operations.adoc:276-279`
  describe the interim that `ADR-0007:213-214` makes the permanent rule; AUN-CONF-5 no longer carries an interim
  paragraph (both lines re-read at `c0cf02f`, 2026-12-13). **Placed 2026-12-13** (operator's standing rule, Decisions
  (ak)) into **PLAN-17**, deliverable 5 (its surface claims both pages), together with PLAN-18's L2-1 (the per-year
  open question listed at `06-incidents.adoc:50-53`, `10-operations.adoc:117-119`, `UseCases.adoc:273-275`).
  (landings/PLAN-15.md, landings/PLAN-18.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — already placed: PLAN-17 deliverable 5 and its Done-when still carry it (`PLAN-17…md:82`, `:118`); the false statements stand at `09-categories.adoc:21-23` and `10-operations.adoc:276-279`, re-read. Open until PLAN-17 lands]
  - [update 2026-12-20: PLAN-17 landed (#179, `b84b0570`). At the merge commit `git grep` for "pushed there by hand" and "for that period only" under `doc/use-cases` and for "per year" in `06-incidents.adoc` and `UseCases.adoc` returns nothing; the interim text is replaced by "Besides the editor" (`09-categories.adoc:23-27`, `10-operations.adoc:293-299`, leaf reading). The incident contract was rewritten beyond this deliverable (see the Watch "PLAN-17's incident contract rewrite"). (landings/PLAN-17.md)]
  - [decided: handle-open 2026-12-21 at 70, 92% > 70 — retired: PLAN-17 (#179, `b84b0570`) replaced the interim text; `doc/use-cases/09-categories.adoc:23-27` now reads "besides the editor" and `rg` finds neither "pushed there by hand" nor "for that period only" in `doc/use-cases` (re-read)]
- **Three plan-marshall lessons of PLAN-18 are held, and one review-body finding of #149 is unread** (analyze of
  2026-12-13): the candidate lessons `plan-18-repository-topology-001` (a review-bot fix loop does not converge while each
  fix adds a rule: after the second round on one rule, ask the operator whether the rule should exist), `-002`
  (inline review rounds leave head-bound step records stale, and `loop-back close` refuses with `close_head_not_validated`
  until the step is re-marked at the live head) and `-003` (`fetch_findings` files nothing for a review bot's follow-up
  inside an existing thread, `count_stored: 0`) are plan-marshall's; `manage-lessons add` refused them with `wrong_store`
  and the guard is not bypassed, so they stay queued in `inbox/` (not consumed) with their bodies staged in
  `.plan/temp/analyze/new-c.md`, `new-d.md`, `new-e.md`. The earlier route the operator named for such lessons (inbox
  items in the plan-marshall repository's `lessons-routing` epic, pulled first) is a write into another repository and
  waits for the operator's word again. The provider's `review-gate` on #149 reads 1 review-body finding, 0 handled
  (coderabbit, `additional-1`); its text is third-party and not read, like the three of #135. (landings/PLAN-18.md)
  **Grown 2026-12-14** (PLAN-02's landing, landings/PLAN-02.md): nine more plan-marshall candidate lessons are held, none consumed:
  `plan-02-choices-and-tags-concept-001` (`parse_row_scope` cannot read `verify -Ppre-commit`, so the build-verdict tie costs a second full
  build), `-002` (`ci_verify` reports a harmless `decision_log_error` on every green firing), `-003` (a dispatched leaf must record its
  own terminal step; a dispatch prompt may not suppress it), `-007` (`manage-change-ledger` called with flags no verb declares), `-008`
  (`build-decision` called with `--canonical`), `-009` (the no-progress guard reclassifies a legitimate `escalate_ask` as an error),
  `-010` (derive the phase-5 verification steps of a documents-only outline from its declared files; 13 builds and 2.99M tokens for a
  documents-only plan), `-011` (log the build-server wait once per state change, not once per poll: about 200 lines per wait) and `-012`
  (fold dispatch-boundary duration and tool uses into the 5-execute metrics row). **15 lessons now wait for the route** (inbox
  `plan-18-…-001..003`, `plan-12-…-013..015`, `plan-02-…-001..003`, `-007..012`). The two project-local ones were filed
  (`2026-12-14-11-001` a schema block of `rest-api.adoc` is web-mock test input; `2026-12-14-11-002` the restatement sweep, with `-005`
  folded in). The provider's `review-gate` on #154 adds a third unread review-body finding (coderabbit, `additional-1`, 0 handled):
  **three findings (#135: 3, #149: 1, #154: 1) wait for the operator's word to read them.**
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the 15 held lessons were routed to the `lessons-routing` epic of the plan-marshall repository as `ui-extensibility-003` to `-017` (kind `candidate-lesson`, all 15 valid in `inbox list`), committed there as `521018c41` on its ledger worktree (local, not landed or pushed; that epic's own land carries it), and archived here. Nothing held remains in this inbox. The three unread review-body findings (#135: 3, #149: 1, #154: 1) stay open]
  - [decided: handle-open 2026-12-14, the operator chose proposal 1 — the review-body findings of #135, #149 and #154 were read through the untrusted-ingestion path (reader `execution-context-reader-level-3` over raw files of `github_pr fetch-comments`, each of the 11 candidate structs passed `validate_struct`; the orchestrator read only the validated summaries) and triaged at `main` by re-reading the cited places. 8 of 11 are closed by later text: configuration.adoc:620 (the general rule: no off marker on any other list), authentication.adoc:247-248 and deployment.adoc:117-122 (who may push to configuration main, and the path scope not enforced yet), admin-configuration-saved.json:204-225 (`off: true` in the saved fixture), the "only writer" sentence is gone from application-architecture.adoc, rest-api.adoc:4172 (retentionEnd covers a rollover) and :6383 (the interim location), rest-api.adoc:1974 (the five catalogs until the request is served). Three are not shown closed and are minors in the landing records, none a leftover under (ak): #154 deployment.adoc:104-113 (no manual rotation procedure; the page says so truthfully), #135 ADR-0007 duplicates the path list of configuration.adoc:64-66 (not located again), #149 data-protection.adoc:177 (the quoted move guard is not found at `main`; configuration.adoc:251 now refuses a placement change after apply, so most likely overtaken, not confirmed). The provider's `body_findings_undisposed` count stays: posting a disposition needs a plan lifecycle or the operator]
  - [decided: handle-open 2026-12-21 at 70, 88% > 70 — retired: the 15 lessons were routed 2026-12-14, the three review-body findings were read and triaged (the entry's own lines); the provider-side dispositions of #135, #149 and #154 are an accepted gap, a posted disposition needing a plan lifecycle]
- **PLAN-24's landing facts are incomplete again** (2026-12-19, `inbox landing-check` on `plan-24-incident-report-leftovers-011.md`): `complete: false`, `missing_keys: effort` — the runtime stamp carries no effort and `refresh-runtime-stamp` answered `model_unknown`; every other required key is supplied and the three review numbers equal the provider's re-read. The same class as the ten landings accepted on 2026-12-15 (archived under "Open Defects"); recorded as a recurrence, not a new defect. (landings/PLAN-24.md)
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — handed over, no plan: a plan-marshall runtime-stamp gap (`effort` missing, `refresh-runtime-stamp` answers `model_unknown`), an accepted class; to plan-marshall with the held lessons at the close]
- **PLAN-17's landing facts are incomplete** (2026-12-20, `inbox landing-check` on `plan-17-administration-views-013.md`): `complete: false`, `missing_keys: sonar_open_new_issues` — the landing reads `unknown` (the roundtrip confirmed 0 new-code issues and counts no hotspots); a different key from the `effort` gap of the earlier landings, so it is recorded on its own. Every other required key is supplied and the three review numbers equal the provider's re-read. (landings/PLAN-17.md)
  - [update 2026-12-20: recurs on PLAN-23's landing (`samm-tailoring-leftovers-009`, #185): `missing_keys: sonar_open_new_issues`, the value `unknown` because CI skips `build / sonar-build` for a docs-only PR, so no analysis exists and the operator recorded `sonar-roundtrip` as skipped; folded here as a recurrence with its own cause (landings/PLAN-23.md)]
  - [update 2026-12-21: recurs on PLAN-06's landing (`plan-06-choices-from-catalogs-019`, #189): `missing_keys: effort, sonar_open_new_issues`, both written `unknown` by the lane (its Sonar read was undecidable after the merge); the facts come from the lane's narrative and `review-gate`.]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — handed over, no plan: the same plan-marshall landing-facts gap as the PLAN-24 entry (PLAN-06 added `effort` too); to plan-marshall with the held lessons at the close]
- **The account link's name and hover text** (from PLAN-13's landing, L3-1, L2-3): below 1024 px the account link is the
  avatar alone; its accessible name does not contain the initials, the native `title` is gone, and nothing draws
  `aria-current` for a sighted user. PLAN-11 (tooltips) has the avatar-only link in its re-grounded survey. A small fix
  plan only on the operator's word. **Routed 2026-12-11 (operator: attach to a plan working in the area):** PLAN-11 is
  running and has `TopBar.svelte` open, so its spec is not edited; the three points went to its mailbox as a finding
  (`inbox/to/plan-11-tooltips-and-guidance/ui-extensibility-001.md`), for its deliverable 3 or to be named in its
  landing. The one-name question (profile or entry) went to PLAN-07 deliverable 2. (landings/PLAN-13.md)
  **Read 2026-12-12 at PLAN-11's landing (#143):** its diff (27 files) touches neither `TopBar.svelte` nor `Avatar.svelte`,
  and its landing names `Avatar` (native `title`) as a follow-up, so it took none of the three points; the mailbox message
  was not acted on. (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — entry partly stale, corrected: the link now carries `aria-label` and `aria-current` (`TopBar.svelte:83-95`) and no native `title`; what stays open is whether a sighted user sees the current state. Minor, keep]
  - [decided: handle-open 2026-12-21 at 70, 75% > 70 — retired as accepted: `TopBar.svelte:83-88` carries `aria-label` and `aria-current` and no native `title` (re-read); whether a sighted user sees the current state is a minor design nit no plan is left to touch]
- **PLAN-11's unfinished sweep** (from its landing, L1-3, L2): about 20 lens views were not surveyed for hidden information
  (Welcome, Scope and Practice sheets, Gaps, Documents, Threat models, Incidents, ISMS, Risks, Catalogs, Reports, Compare,
  Risk register, Configuration, Persons, Profile); the native `title` remains on `Avatar.svelte` (`labelled`) and
  `GapStrip.svelte` (its tests assert the native `title`); the seal-versus-table test runs on one fixture in English only,
  and the end-to-end check runs on `/samm/payments/2026-q4`, not the `/samm/shop/2026-q4` the spec names. A follow-up
  survey is a plan only on the operator's word; PLAN-07, PLAN-08 and PLAN-12 each add controls that may need the tooltip.
  (landings/PLAN-11.md)
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: native titles remain at `Avatar.svelte:31` and `GapStrip.svelte:43`; whether to survey the other views is the operator's]
  - [decided: handle-open 2026-12-21 at 70, 75% > 70 — retired as accepted: the native `title` stays at `Avatar.svelte:31` and `GapStrip.svelte:43` (re-read) and `visual-design.adoc` lists both as a known follow-up and the unsurveyed views as still to be surveyed, so the pages state the gap]
- **PLAN-15's minors worth a word** (from PLAN-15's landing): the schema member `off` makes the generated configuration
  editor show a boolean per category row, and the label key `category.configuration.audit-notary.field.categories.off`
  does not exist in `messages_en.properties` or `messages_de.properties` (re-read: 0 matches; the sibling keys `.id` and
  `.exclude-kinds` exist), so the editor shows the raw name `off` where a label is missing (the leaf's reading of
  `forms/texts.ts:4,33`, not re-read). A small message-file fix; PLAN-11 and PLAN-12 both carry the message files, and a
  fold needs the operator's word. Beside it, the specification contradicts itself on the path scope of an
  administrator's commit (enforced by the application, and "not enforced until the library has it"), leaves "written
  completely" undefined, and leaves the bare word *category* without a ruling; AUN-GEN-7 names no verification. All
  minors, kept in `landings/PLAN-15.md`. PLAN-02 and PLAN-03 rewrite those pages and are the natural place to settle
  the three wording points. (landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — the label key is deliverable 6 of PLAN-17 (see Decisions, "PLAN-15's missing label key placed in PLAN-17")]
  - [update 2026-12-20: PLAN-17 deliverable 6 landed (#179, `b84b0570`): the label of the category switch `off` is in both message files and `SchemaForm.test.ts:673-690` fails when a property of the schema has no key in either language (leaf reading; the test result is not shown by reading). The new test also forced nine `rail.*` keys. PLAN-02 and PLAN-03 have shipped; the three wording points were not re-read here. (landings/PLAN-17.md)]
  - [decided: handle-open 2026-12-21 at 70, 88% > 70 — retired: the label key `off` is closed and "written completely" no longer appears in `doc/`; ADR-0008, `configuration.adoc` and `deployment.adoc` all say "not enforced" (leaf reading, `rg` over `doc/`)]
- **Carried over 2026-12-13 from `quality-improvements`: Playwright in CI: the default target's cadence and flake reading** (inbox `quality-improvements-003.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-003.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Standing decision of the closed epic (2026-12-08): the default end-to-end target runs on every push to `main` that touches the web code, non-gating (`e2e-sweeps.yml`, `continue-on-error`); no merge-queue or pull-request gate. Four push runs read green (`47956734685`, `48026453758`, `48094361024`, `48135092707`), about 17 to 26 minutes each; `counts.flaky` was never read (the artifact `e2e-sweeps-default`). WHAT WOULD CHANGE IT: a red default job on a push, or about ten runs read with `counts.flaky`. The runs `05b3bd1`, `3850bb3` and the merge-queue run `48025431589` were never read.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — factual correction: the default job is `continue-on-error` on a push (`e2e-sweeps.yml:65-71`), so its green conclusion is no evidence about flakiness; read `counts.flaky` of the artifact instead. Keep]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — retired as accepted: the standing decision of 2026-12-13 holds; the default job is `continue-on-error` and its latest run on `main` is green]
- **Carried over 2026-12-13 from `quality-improvements`: The configuration rights test can time out (the `forms/` trigger)** (inbox `quality-improvements-004.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-004.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `views/configuration/configuration.test.ts` rights test: 46 percent of its time is the form kit's open and save; a change of `forms/` is the only remedy. TRIGGER (operator, 2026-12-05): stage a `forms/` plan only when a test times out or runs above 7.5 s in CI or at a load of 40 or more; `slowTestThreshold: 7_500` is set, and two `main` push runs showed no slow line (a weak reading: the reporter's single-test line was not checked).
  - [decided: handle-open 2026-12-15 at 70, 75% > 70 — keep: `web-app/vite.config.ts:132-138` still sets `testTimeout: 15_000` and `slowTestThreshold: 7_500`; the trigger is unchanged; the reading of two `main` push runs is not re-read (CI)]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — retired as accepted: the standing decision holds; `web-app/vite.config.ts:132` `testTimeout: 15_000`, `:138` `slowTestThreshold: 7_500`]
- **Carried over 2026-12-13 from `quality-improvements`: Owner point 168 remainder: the Owner-role picker says 'The list could not be loaded.' in the mock** (inbox `quality-improvements-005.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-005.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  The fold of the configuration page is done (q-i PLAN-22). The note is a known limit of the mock, asserted on purpose (`web-e2e/tests/configuration.spec.js:169-172`): `config-admin.json` declares no `GET /api/v1/catalogs/role` (`catalog-admin.json` does; the engine answers an undeclared route `404 MOCK_NO_ROUTE`, `MockEngine.java:356-368`), the schema field is `x-catalog: role` (`admin-configuration-schema.json:326`), and no `team` field exists. Re-read at `c0cf02f`. PLAN-14 claims `config-admin.json`; adding the route and changing the assertion is a mock-data addition it may take, not a leftover (a limit, not a false claim).
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `catalogs/role` is served only by `catalog-admin.json` (10 hits), none by `config-admin.json`; the e2e spec asserts it as a limit of the mock]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — retired as an accepted limit of the mock, asserted on purpose: `catalogs/role` is not in `config-admin.json` and `web-e2e/tests/configuration.spec.js:168-172` asserts the error text]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-11 residue of the closed epic (latent code and test minors)** (inbox `quality-improvements-007.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-007.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) date-time overlap hour for 'edited away and back' (`dateTime.ts:79`, `DateTimeField.svelte:95`; not run); (b) a `Toggle` that never gets a `focusout` in Safari is not named as a limit; (c) UA-059 asserts only the secondary Save; (d) three latent minors, re-read at `c0cf02f`: `ReleaseFlow.svelte:281-293` `retry()` has `try … finally` and no `catch` (the only caller, `DocumentReleaseView.svelte:165-168`, never rejects today), `TargetsEditor.svelte:115-118` puts the practice id and `testId` unescaped into an attribute selector (ids are fixed SAMM ids today), `web-e2e/tests/helpers/samm.js:220-232` swallows any failure that includes 'Test ended' although its comment says 'the whole of what it says'; (e) nine `bind:this` state refs. Info: none is reachable with today's inputs. Decision of the closed epic: (d) folds into the next change of those three files; (a) waits for a trigger.
  - [decided: handle-open 2026-12-15 at 70, 78% > 70 — keep: lines moved, claims hold at `origin/main`: `ReleaseFlow.svelte:285-293` `retry()` has `try … finally` and no `catch`; `TargetsEditor.svelte:120` puts `testId` and `practice` unescaped into `input[data-testid="…"]`; `web-e2e/tests/helpers/samm.js:220-232` matches `'Test ended'` by `includes` in a list whose comment says "each the whole of what it says"; the caller of `retry()` is now `DocumentReleaseView.svelte:384` (`onreload={reload}`), whether `reload` never rejects is not re-read, so the "never rejects today" claim is carried; (a) at `dateTime.ts` is not run]
  - [decided: handle-open 2026-12-21 at 70, 75% > 70 — retired as accepted: none of the residue is reachable with today's inputs (the entry's own account); the three unreachable points stay in the PLAN-11 record]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-12 residue of the closed epic (kit guards and the not-seen rendering checks)** (inbox `quality-improvements-008.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-008.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) the `REACH_IN` scan (`components.test.ts:923`, `:934-944`) covers the kit directories only and names `btn` and `link`; the views hold 11 `:global(` reach-ins in 8 files into `.ui-icon` (5), `.mascot` (3), `.meter`, `.field`, `.section__title` (1 each) and none into `.chip` or `.notice`. **Two claims of the entry are CONTRADICTED**: the guard on the Chip default is not satisfied by a comment (`styleOf` strips comments, `test/styles.ts:15-20`; the guard is `display.test.ts:144-149`, which fails if the declaration goes), and `web-e2e/pom.xml:25-27` is not stale (it names the base ports and the worktree offset as `ports.js` does). The Chip wrapping test re-implements `var()` resolution (`display.test.ts:155-175`) and proves the CSS text, not a cascade (info). Not-seen rendering checks (Firefox and WebKit engines, the filled `Button` in a block parent, the wizard's disabled-reason frame): the operator's own question, a dependency-class decision.
  - [decided: handle-open 2026-12-14 at 70, 78% > 70 — keep; one line corrected: the REACH_IN scan is now at `components.test.ts:1128`]
  - [decided: handle-open 2026-12-21 at 70, 78% > 70 — retired as accepted: kit guards and not-seen checks, the REACH_IN scan and the two contradicted claims were recorded (the entry's own lines); no reachable defect]
- **Carried over 2026-12-13 from `quality-improvements`: Lessons routed to the closed epic, cluster B: async continuations in a view** (inbox `quality-improvements-009.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-009.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  A view's async continuation needs four checks (owner, freshness, outcome, target existence) keyed by the address it started for; the lesson proposes a kit helper bundling owner and freshness; `focusAfter` (`web-app/src/lib/focus.ts:18`) has 18 call sites, one with its own guard (not re-read). Decision (2026-12-08): the rule stays; the helper and the audit come with the next change of a view that has an async continuation. Clusters (A) and (C) shipped in q-i PLAN-15.
  - [decided: handle-open 2026-12-15 at 70, 80% > 70 — keep, one figure corrected: `focusAfter` (`web-app/src/lib/focus.ts:18`) has 24 call sites outside tests at `origin/main`, not 18; the decision of 2026-12-08 stands (the rule stays; the helper and the audit come with the next change of a view that has an async continuation)]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — retired as accepted: the standing decision of 2026-12-08 holds (the helper comes with the next view change that has an async continuation); the epic has no such plan left]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-20 residue of the closed epic (the shell scripts; q-i PLAN-20)** (inbox `quality-improvements-012.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-012.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Still open after q-i PLAN-21: the tree guard of `web-app/stop.sh:60-69` (a parent holding a hand-started `npm run dev` with a reused PID would be signalled) and the missing start lock (`start.sh:96-97`), a test that drives `web-mock/start.sh`, the points not shown by reading (`curl` through `http_proxy`, bash 3.2, BSD `sed`, the real Vite command line on another platform), `.claude/skills/audit-notary-design/SKILL.md:444-459` could name the two scripts. Decision (2026-12-08): NO plan; what would change it: anyone hitting the refusal after a reboot, or the next change to `dev-server.sh` or `start-menu.sh`.
  - [decided: handle-open 2026-12-15 at 70, 76% > 70 — keep: the guard moved to `web-app/stop.sh:70-74` (`dev_server_runs_vite` over the tree, before `kill`), and `start.sh` still has no start lock (no `lock`, `flock` or `noclobber` in it); the decision of 2026-12-08 stands, no plan]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — retired as accepted: the decision of 2026-12-08 stands, no plan; the trigger (anyone hitting the refusal, or a change to `dev-server.sh` / `start-menu.sh`) has not fired]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-23 residue of the closed epic (latent folding and the counts; q-i PLAN-23)** (inbox `quality-improvements-015.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-015.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Re-read at `c0cf02f`: (a) `SchemaField.svelte:99-113` starts from an empty set when `folded` changes after mount and `Disclosure.svelte:47` (`expanded = $bindable(open)`) resets an unbound choice when `open` changes, neither reached by a current caller (`ConfigurationView.svelte:347-349` passes constants) and the comment names only the `props_invalid_value` case; (b) the comment above `flushSync()` in `SchemaForm.svelte:272-276` is exact about the one page it cites, but Svelte forbids the call inside an effect (`errors.js:272-281`, `flush_sync_in_effect`); the seven call sites of `focusField` are handlers or `await` continuations after `tick()`, none in an `$effect`; (d) the counts of the end-to-end tests disagree between `web-e2e/README.adoc:14-16` (1,030 and 1,248) and `doc/development/README.adoc:765,777,785-787` (2,239, 1,005, 1,234, the listing of 2026-12-01): a false present-tense claim, **corroborated and placed into PLAN-20, deliverable 2** (decision (ak)); (e) two over-long lines. Minors: (a), (b), (c), (e), (f).
  - [decided: handle-open 2026-12-15 at 70, 77% > 70 — keep: (a) holds, `SchemaField.svelte:99-113` (the effect), `components/Disclosure.svelte:47` (`expanded = $bindable(open)`; the Watch's path `kit/Disclosure.svelte` is wrong) and `folded` of the field is `$derived` at `SchemaField.svelte:87`, so no caller changes it after mount (the `folded` props at `ActivationView.svelte:455` and `ReleaseFlow.svelte:437` are the `DiffRecord`'s); (b) is closed: the comment at `SchemaForm.svelte:272-275` now says the page names no place the call may not come from and claims none; (d) is PLAN-20's deliverable 2]
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — retired: (b) and (d) are closed (`web-e2e/README.adoc:12-18` states the counts once, the figures 1,030 and 1,248 are gone); (a) and (c) are latent and reachable by no caller]
- **Carried over 2026-12-13 from `quality-improvements`: The shell tests have no CI job** (inbox `quality-improvements-016.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-016.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `web-app/scripts/dev-server.test.sh` and `web-mock/scripts/start-menu.test.sh` run by hand ('Run by hand (no CI job runs it)'); the glue of `web-mock/start.sh` is covered by no test but the `-s` path every end-to-end run uses. Decision (2026-12-08): NO CI step now (a job in `e2e-sweeps.yml` is a post-merge signal, `maven.yml` is the pull-request workflow; a first Linux run may be red for `lsof`, `ps` or PID 1 reasons). What would change it: the scripts change again, or the operator wants the check and accepts the first red run.
  - [decided: handle-open 2026-12-14 at 70, 85% > 70 — keep: `dev-server.test.sh:15` says no CI job runs it and no workflow names either test]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — retired as accepted: the decision of 2026-12-08 stands, no CI job for the shell tests (`dev-server.test.sh:15` says it runs by hand; no workflow names either test)]
- Operator questions left open at the close of `quality-improvements`: the three unread runs on main (05b3bd1, 3850bb3, the merge-group run) were dropped on 2026-12-14, and the three lessons owed to plan-marshall needed no route, being covered by other entries or nits. (history.md:1586-1590)
  - [decided: handle-open 2026-12-15, 85% > 70 — closed on the entry's own positive account: the three runs were dropped on 2026-12-14 and the three lessons were covered by other entries or nits, so nothing is owed (history.md:1586-1590, re-read); the Watch kept no armed trigger]
  - [decided: handle-open 2026-12-21 at 70, 92% > 70 — retired: closed on its own positive account (the entry's decided marker of 2026-12-15)]
- **Owner checks owed from PLAN-03** (#164, landings/PLAN-03.md, L3-8 and L3-10): the ADR-0009 owner quotes were found to match the epic decisions (a), (b), (h); open for the owner's reading are ADR-0007's "Corrected" note and the changed _Removing_ clause against the rule that an accepted record is not reworded (ADR-0009 says it "amends neither"), the three-entry limit of `administer-categories`, and the "owner answered 2026-12-14" attributions of `configurable-content.adoc:268-274`.
  - [decided: handle-open 2026-12-15, the operator's rule, point 1 only — ADRs are living documents: they are updated as it fits, carry no history and no mention of a change (history is git's), and every corresponding aspect is changed with them. So the "Corrected" paragraph of ADR-0007 goes and the _Removing_ rule stands as the current rule; ADR-0009's "It amends neither" is reworded. Follow-up named and placed under (ak): PLAN-17 deliverable 7 item (7) and its Done-when, surface `doc/adr/0007-…adoc` and `doc/adr/`. See Decisions 2026-12-15 handle-open]
  - [decided: handle-open 2026-12-15, the operator accepted point 2 — the three-entry design of `administer-categories` stands: an activation by a category administrator writes exactly the `categories` entry (`off: true`), its `placement` entry with the default path and the addition to `exclude-kinds`, in one commit, fixed values only, and the right can never switch a category on, move data or change another entry (`configuration.adoc:777-785`, `authentication.adoc:161-166`, `rest-api.adoc:5569-5573`, `09-categories.adoc:335-339`, concept 764-769). No follow-up]
  - [decided: handle-open 2026-12-15, the operator chose proposal 1 for points 3 and 4 — the attribution sentence (`configurable-content.adoc:268-271`) is dropped and the four bullets stay as current rules; the SVG sentence (`:779-783`) cites the specification it is checked against or is dropped. Follow-up named and placed under (ak): PLAN-17 deliverable 7 item (8) and its Done-when; the plan checks the SVG claim against the documentation, not from memory]
  - [update 2026-12-20: PLAN-17 deliverable 7 landed (#179, `b84b0570`). The "Corrected" paragraph of ADR-0007 is gone and `git grep -i "corrected (\|first version of this record" doc/adr` returns nothing at the merge commit (re-read). Two residues, both re-read: `adr/0009-Content_elements_are_modules_or_document_categories.adoc:43` still says "ADR-0007 has since drawn the line", and `configurable-content.adoc:230` and `:235` still record "the owner, 2026-12-14" in two table cells. The SVG sentence is dropped. (landings/PLAN-17.md, L2-3, L2-4)]
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — retired: carried by PLAN-22 deliverables 1 and 2 (`plans/PLAN-22-no-change-history.md:28-42`); the three residues stand at `doc/adr/0009-…adoc:43` and `configurable-content.adoc:230`, `:235` and PLAN-22's patterns catch each]
- **PLAN-19's verification owed and its unverified leads** (landings/PLAN-19.md): the lane names three checks not done — screenshots of the incident report in both content languages, the `/audit-notary-design` screenshot critique of the `noteLang` change and the preview, and the run that shows the preview's language test fails at the base and passes at the head; the sweeps are left to CI after the merge. Unverified leads from the three-layer read: that `GET .../report` is a read-only preview and what `?at=` answers before the recording (behind PLAN-24's open points), the protection-need levels, `isms-register` references and recipient names as raw values, the leaf's account of what `category-incident-reports.adoc:140-147` and `visual-design.adoc` say about user text, and ADR-0007's list of binding texts. The German terms the lane lists for the owner (Zusammenfassung, "Nichts erfasst.", "kein Datum", "nicht gesendet", ja/nein, Eingetreten, Entdeckt, "Weitere Meldung 1") join the Watch on the doubtful German translations. The five state-specific reports stay English by the operator's choice at outline; showing them in German needs route inheritance in the scenario format, an owner decision.
  - [decided: handle-open 2026-12-15, the operator chose proposal 1 — the verification half (screenshots in both content languages, the screenshot critique of the preview and its interface note, the base-fails run of the language tests) is PLAN-24 deliverable 4, appended with `corpus append-deliverable` (three files added to its Expected Surface: `ReportPreview.svelte`, `AsciiDocView.svelte`, `sheet.test.ts`; no overlap with another staged plan, `max_shared_file_count` 0); the design-skill-first constraint of the spec now allows a fix the critique finds]
  - [update 2026-12-19: PLAN-24 shipped (#178, `87378267`). Its landing reports the verification done (18 captures, 8 sheet tests failing at `c39b7c6d`, 96 of 96 passing at the head), with critique findings F1 and F2 named open for the owner; none of it is in the merge diff, so it is not shown by reading (landings/PLAN-24.md). Of the leads: the protection-need levels and `isms-register` references are on the raw-value list; the recipient names are not (see the Watch below); the user-text limit is stated at `category-incident-reports.adoc:189` and `visual-design.adoc:528-531`; what `?at=` answers is an open owner question (`rest-api.adoc:7996`)]
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — retired: PLAN-24 deliverable 4 did the verification; finding F1 is item 22 and F2 (the note repeated per section) goes to PLAN-41 deliverable B-2]
<!-- condense-generation: 4 -->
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

> Condensed 2026-12-09: the full narrative up to this point is `history.md` (generation 1, lines 1-427). Vision,
> queue annotations and decisions are carried over verbatim; open defects and watches are digests citing their range.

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

- **Slots** (decision (w), owner 2026-12-09): parallelization scope 3. Slot 1, the documents chain: PLAN-15 → PLAN-18 →
  PLAN-02 → PLAN-03 → PLAN-16 → PLAN-17. Slot 2, the kit and the keyboard (they share `components.test.ts`, the design
  skill and `visual-design.adoc`): PLAN-01 → PLAN-04 → PLAN-11 → PLAN-12. Slot 3, defects and data: PLAN-09 → PLAN-10
  → PLAN-13 → PLAN-14 → PLAN-19. PLAN-05 and PLAN-07 take the first free slot once PLAN-02 has landed; PLAN-06 and
  PLAN-08 once PLAN-03's configuration-format plan has landed.
- PLAN-01 (dialog save key) shipped as #131 (`8c9ac49`) on 2026-12-10; the step-up dialog does not take the key (decision (q)); its minors are kept in `landings/PLAN-01.md`. (history.md:1685-1686)
- PLAN-02 (concept choices-and-catalogs.adoc, 5 deliverables) shipped 2026-12-14 as #154 and is on main; PLAN-03 is no longer blocked on it. Its false citations are placed in PLAN-20 deliverable 5. (history.md:519-523)
- PLAN-15 (code and structure, and the names) shipped 2026-12-11 as #135 (233aea2) with ADR-0007 and terms.adoc; PLAN-02 and PLAN-03 build on its names and its line between code and structure. (history.md:524-526)
- PLAN-18 (repository placement, ADR-0008, ten amended pages) shipped 2026-12-13 as #149 (c0cf02f) without a CodeRabbit review of the merged head; its majors are carried by PLAN-02, PLAN-03 and PLAN-17. (history.md:527-533)
- PLAN-03 (concept "configurable content: modules and document categories", decision (h)) shipped 2026-12-15 as #164 (`0b9abf43`, 25 files, documents only, 6 deliverables incl. the remote-change refusal, the switched-off-category rule and the false "user menu"); its majors went to PLAN-17 deliverables 7 and 8 (landings/PLAN-03.md). The implementation plans are NOT staged: they are cut from the concept once the owner has reviewed its pull request (the default profile stages nothing on an undecided design). (history.md:1690-1698)
- PLAN-04 (combobox and person picker) shipped as #133 (fe2d086) on 2026-12-11; PLAN-07 and PLAN-08 reuse its combobox; its undeclared surface under-counted the overlap with PLAN-09 and PLAN-13. (history.md:543-545)
- **PLAN-06** waits for PLAN-03 and its configuration-format plan as well (decision (v)): module catalogs and value
  labels are part of a module's complete configuration; its labels come from the configuration, never a message file.
  **Shipped 2026-12-21 as three stacked pull requests, #187 (`c7e284a7`, 99 files, mock), #188 (`631297f9`, 39 files, web app) and #189 (`b2c73c84`, 22 files, end-to-end specs and documentation; 153 files in all), analysed and archived** (landings/PLAN-06.md): no blocker; two layer-2 majors (served labels do not reach the generated forms and the row state words, see the Open Defect "PLAN-06's served labels"), six layer-2 and four layer-3 minors. The four constants are gone from `web-app/src`; the threat, ISMS and service sets stay `enum`s with served labels, as the concept decided.
- **PLAN-05 to PLAN-08** — the implementation chain of WS-02 and WS-05, against the mock (mock first, then UI, per the
  owner's rule of 2026-11-25: at most 100 files per pull request). PLAN-05 deliverable 6 (2026-12-14, decision (ak)): the
  service catalog's `data-classes` as `data-class:<id>` references in the register and in the two mock files, as AUN-DIR-5 states
  them (landings/PLAN-02.md, L3-1); 6 deliverables. PLAN-05 shipped 2026-12-15 as #166 (`4e04703`, 74 files); its picker does not offer the descriptor per option (a major, placed in PLAN-07 deliverable 6) and three register statements disagree with the profile files (PLAN-07 deliverable 7). (landings/PLAN-05.md)
- PLAN-09 (risk draft for every origin, #141 `dd2c0b3`) and PLAN-10 (AsciiDoc preview tables, #134 `e5c4f14`) are shipped; PLAN-10's leftovers were folded into PLAN-09 deliverable 6 (decision (aj)); PLAN-09's README sentence went to PLAN-19 deliverable 6 (landings/PLAN-09.md, landings/PLAN-10.md). (history.md:1706)
- PLAN-11 (tooltip and the seal) shipped as #143 (07ad3f4) on 2026-12-12 with 27 files, wider than its declared kit claim, which had left out IconButton, display.test.ts and others. (history.md:553-556)
- PLAN-12 (keyboard shortcuts, registry shortcuts.ts) shipped 2026-12-13 as #150 (ab45d15, 52 files); its keyboard major and two false claims are placed in PLAN-20. (history.md:557-559)
- PLAN-13 (user name links the profile) shipped as #137 (31b463b) on 2026-12-11; its declared surface omitted Avatar, AppShell and layout files, so PLAN-11 rebased over the changed top bar. (history.md:560-565)
- PLAN-14 (SAMM model in German, content language) shipped 2026-12-14 as #155 (474f628, 85 files); the refusal of a language without variant is not built (see the Watch on the content-language key's validation). (history.md:566-569)
- PLAN-16 (SAMM tailoring concept, decision (k), the tailoring live and per installation (decision (s))) shipped 2026-12-15 as #171 (`8a5e014e`, 6 files, documents only, 4 of 4 deliverables; two files beyond the declared four, `UseCases.adoc` and `configurable-content.adoc`); one major (a stale cross-reference in the SAMM specification) and four minors went to PLAN-23 and one wording family to PLAN-22 deliverable 3 (landings/PLAN-16.md). Its implementation plans are NOT staged: they are cut once the owner has reviewed the concept and answered the open points 173, 176, 177 and 178 and the questions 172 and 176/177.
- **PLAN-17** administration views (decision (n), split off PLAN-03 by (r)) — documents only, after PLAN-16; its
  implementation plans are cut once the owner has reviewed it. Deliverable 5 (2026-12-13, decision (ak)): the use-case
  pages that still describe the interim writer rule and still list the per-year question (landings/PLAN-18.md, L2-1);
  5 deliverables. Deliverables 7 and 8 (2026-12-15, decision (ak), landings/PLAN-03.md): what PLAN-03 left standing in the configuration pages (the Validation paragraph, the vocabulary applied in part, the `exclude-kinds` and `rail` shape, the retired word) and the one rule for `content-language`, whose choice is the owner's at the outline; 8 deliverables, FULL. **Shipped 2026-12-20 as #179 (`b84b0570`, 62 files against 25 declared, 8 of 8; landings/PLAN-17.md):** the scope widened by the operator's decision to the mock, the label keys, the tests and the end-to-end helpers; one major defect in the merged pages (the missing-entry rule against the editor's help text, see Open Defects), one major unexplained rewrite of the incident request contract (a Watch), fourteen minors kept in the landing record; CodeRabbit did not review the merged head. The implementation plans of the views are NOT staged: they are cut once the owner has reviewed the concept (Implementation Order items 3 to 5 of `configurable-content.adoc`).
- PLAN-19 (the incident report in the content language, decision (t); deliverable 5 closed the three incident vocabularies, deliverable 6 the README's blank-origin sentence) shipped 2026-12-15 as #173 (`c3741ff0`, 43 files, six deliverables, 12 declared surface entries and ten files beyond them); no functional defect, 6 layer-2 minors and 3 layer-3 minors; the leftovers (the recording act of AUN-IR-1, the raw-value list, the user-text limit, the design skill still saying English, the English risk prefill of the mock, the one-directional parity test) went to PLAN-24 (landings/PLAN-19.md).
- **PLAN-24** incident report leftovers (WS-08, staged 2026-12-15 at PLAN-19's landing, decision (ak)): the recording act and the open points of AUN-IR-1, the raw-value list, the user-text `lang` limit, the two stale lines of the design skill, the risk prefill of the mock in the content language, and the base-to-German and route comparison of `IncidentReportLanguagesTest`, and (deliverable 4, the operator's word "1" at `handle-open`, 2026-12-15) the verification PLAN-19 left open — the preview captured in both content languages, its screenshot critique and the base-fails run of its language tests; 4 deliverables, twelve files, documents, a skill file, the mock and the preview. After PLAN-19 (shipped); overlaps PLAN-06 (the raw-value list), PLAN-07 and PLAN-08 (`rest-api.adoc`, `web-mock/README.adoc`), PLAN-17 and PLAN-21 (`rest-api.adoc`). PLAN-22 depends on it. **Shipped 2026-12-19 as #178 (`87378267`, 11 files, 4 of 4; landings/PLAN-24.md):** the web-app twin `scenarioFetch.ts` and its test were realized and never declared, and the three declared Svelte and sheet-test files were not touched (they already carried the language); the names of recipients are missing from the raw-value list (a Watch).
- PLAN-20, the standing leftover plan (WS-09), shipped 2026-12-15 as #165 (`2702a757`, 14 files, 5 of 5; landings/PLAN-20.md) with no major; one stale rule sentence in two pages went to PLAN-07 deliverable 8. **No leftover plan is open:** PLAN-07, PLAN-17 and PLAN-21 are FULL, so the next leftover that fits no staged plan opens a successor leftover plan, staged at that landing. (history.md:1721-1726)
- **PLAN-21** proposals — the standing collection plan for design proposals (WS-10, operator word 2026-12-14, `handle-open`): a proposal is not a defect, so decision (ak) and PLAN-20 do not carry it. Staged with the proposals C1 to C9 of the ingestion message `data-contracts-ingestion-2026-12-14-001` (now 6 deliverables, documents only; d6 is the per-table Add row wording, operator word 2026-12-14. The first five: one contract per kind of configuration file and the schema/policy split; a named owner and the layout of the configuration area; a severity per rule, a time-boxed exception and drift monitors; a version for category definitions; published schemas and a CI recipe). C10 is PLAN-14's and goes to its mailbox on the operator's word. After PLAN-03 and PLAN-17 (it extends the concepts they settle); it grows up to 8 deliverables while staged and keeps its size once launched. **Shipped 2026-12-21 as #190 (`e4e25e6f`, 12 files, documents only, 8 of 8 deliverables, effort medium), analysed and archived** (landings/PLAN-21.md): no blocker; two majors that became Open Defects (the invented place of the catalog declarations, the missing carrier of the warnings and the owner), nine minors and infos in the record. PLAN-07 overlapped it on `visual-design.adoc`, `rest-api.adoc` and `web-app.adoc` and rebased onto these pages.
- **PLAN-07** tags on persons (WS-05): **shipped 2026-12-21 as #195 (`3b86141a`, 98 files, +4,767 −515, 8 of 8 deliverables, effort low, 43.3 M tokens a floor), analysed** (landings/PLAN-07.md): no blocker for main; three majors (L1-1 the four screenshot critiques not done and the stale "before the pull request is created" sentences, L1-2 the profile lists of `testing.adoc` and `rest-api.adoc` wrong again for `degraded`, `empty`, `release`, L3-2 PLAN-08 duplicates PLAN-07's tag pieces) that became Open Defects, eight minors and 23 infos in the record. CodeRabbit never reviewed the merged head (`6c9d335c`), as the landing says. PLAN-08 (running) was rebased onto `3b86141a` before this landing, so the expected 13-file conflict did not occur.
- **PLAN-22** no change history in the documents (operator word 2026-12-15, at `handle-open`: the rule covers all documents, the repository is pre-1.0; staged as the epic's final plan), WS-11, staged, 5 deliverables (ADRs, concepts, specifications, use cases/development/READMEs, the rule written down with a search recipe). The plan names every other open plan in its `- Depends on:` bullet, so it is admitted only when PLAN-06, 07, 08, 16, 17, 19 and 21 have landed; its surface is the whole of `doc/`. Choices left to the owner at its outline: the exceptions (retired words, earlier names, dated records, the ADR status line) and whether the search also runs in CI.
- **PLAN-23** SAMM tailoring leftovers (WS-03, staged 2026-12-15 at PLAN-16's landing, decision (ak)): the stale `second point` reference in the SAMM specification (a major), the "target of 0 ... in the averages" sentence, the UC-SAMM-8 flow wording, the un-extended `reports/samm-trend` example and the configuration example of `configurable-content.adoc`; documents only, 2 deliverables, five files. After PLAN-16 (shipped); PLAN-22 depends on it. It shares `category-samm.adoc` (specification) and `rest-api.adoc` with PLAN-17 and PLAN-21, so the overlap prompt applies when it is emitted. **Shipped 2026-12-20 as #185 (`0e646e7e`, 6 files, documents only, 5 of 5 deliverables; the sixth file is ADR-0007, which carries the same left-out sentence), analysed and archived** (landings/PLAN-23.md): no major; two spec-gap minors the lane repaired and infos. Residue for PLAN-22's sweep: change-history wording already in `rest-api.adoc` (`:3156` "as before", `:3172` "had left", `:7733` "is now written down").
- **Library side.** The tags, the catalog listing and the person search come from `libraries-iteration-2` PLAN-18 to
  PLAN-20 (not landed on 2026-12-08). The UI plans build against the mock with the shapes those specs decided; the
  gaps found here went to that epic's inbox (Decisions, 2026-12-08).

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

## Open Defects

> ↪ Archived to history.md § "Open Defects" (`history.md:1213-1265`) — PLAN-04's landing facts incomplete, closed 2026-12-15 (operator word "1" at `handle-open`): ten landings read `complete: false` because `emit-landing` never sources the review-body counts (plan-marshall lesson `2026-12-11-12-001`, `lessons-routing-116`; accepted); the `sonar_open_new_issues` `n/a` was this repo's `lane: full` on `sonar-roundtrip`, set to `standard` by #167 (`39dad0d`); the `credentials_config` reading of `runbook_lane resolve` stays with plan-marshall.
> ↪ Archived to history.md § "Open defects and watches retired at the epic's closing (handle-open 2026-12-21, relocated from epic.md § Open Defects and § Watches)" — settled 2026-12-21: 20 entries (the interim writer rule, the `corpus dependencies` reader, the held lessons of PLAN-18, the two plan-marshall landing-facts gaps, the account link, PLAN-11's unfinished sweep, PLAN-15's minors, the standing decisions of `quality-improvements` that no plan is left to take, PLAN-19's verification, and the closed operator question), each with its positive account.
> ↪ Archived to history.md § "PLAN-15 landing: ADR-0007's inventory of structure held in code (closed defect)" — answered by ADR-0008 (PLAN-18, #149, 2026-12-13).
> ↪ Archived to history.md § "Open Defects" — closed 2026-12-15: the stale "user menu" was false in three places (`web-app.adoc:57` alt text, `web-app-shell-layout.svg:48`, `01-access.adoc:157`); placed under (ak) in PLAN-03 deliverable 6, shipped as #164; `git grep -i "user menu"` at `0b9abf43` returns nothing (landings/PLAN-03.md). (history.md:2393-2397)
> ↪ Archived to history.md § "Open Defects" — closed 2026-12-15: a dialog whose first focus is an `IconButton` needed two Escapes (PLAN-11 landing, L3-1); PLAN-12 (#150) narrowed it; the operator kept the behaviour (a key-opened dialog shows the close act's tooltip, the first Escape dismisses it, the second closes the dialog); PLAN-20 deliverable 4 (#165, `2702a757`) fixed the two wrong statements; nothing armed. One info stays in landings/PLAN-20.md (L3-3): the discard question focuses a plain "Keep editing" button. (history.md:2398-2421)
> ↪ Archived to history.md § "AGENTS.md rule 6 and the review policy (closed defect, PLAN-02 candidate -013)" — settled 2026-12-15: the operator's chore pull request #174 relaxed rule 6 of `AGENTS.md` to one `coderabbit` review of the pull request and no unresolved thread (`re_review_on_branch_cleanup` is `false`); the review-policy question is closed.
- **PLAN-17's missing-entry rule contradicts the editor's help text, the list request and the mock** (2026-12-20, layer-3 major, landings/PLAN-17.md L3-1 and L1-2; reported to the operator): the merged pages now refuse a configuration that has no `categories` entry for a document category (`configuration.adoc:162-165,391`), but the generated editor's help text and lede still say "A category that is not listed is off" (`messages_en.properties:2234,2344`, `messages_de.properties:2343`) and the list request says `enabled: false` "when the configuration does not list it" (`rest-api.adoc:5908`); the mock's applied value lists five categories while its schema enum offers seven (`admin-configuration.json:204-218` against `:398-402`), so its own configuration would fail the rule. The spec's premise for deliverable 7(1) — that other pages already promise the refusal — was false on main. Re-read at `b84b0570`. Owner: the operator decides which rule stands (a missing entry is off, or a missing entry is refused); a fix plan is staged only on the operator's word, and the implementation plan of the configuration format is the natural place for the validation.
  - [decided: handle-open 2026-12-22, the operator chose proposal 1 ("1") — a missing entry is refused; see Decisions 2026-12-22, item 5. Follow-up named: PLAN-40 deliverable 4 (`rest-api.adoc:5971`) and PLAN-41 deliverable 5 (the four texts, the mock's applied value, the comments of `CategoryOverview.svelte` and its test)]
  - [keep: open_item — carried by PLAN-40 deliverable 4 and PLAN-41 deliverable 5; closes when both ship]

- **PLAN-06's served labels do not reach the generated forms and the row state words** (2026-12-21, PLAN-06's three-layer analysis, landings/PLAN-06.md L2-1 and L2-2, both re-read at `b2c73c84`): (1) generated forms label a kept `enum` by `optionOf(...)` from message keys `…option.<member>` with the raw member as fallback (`web-app/src/lib/forms/SchemaField.svelte:126`, `forms/texts.ts:60-70`); `forms/*` and `documents/display.ts` are not in the diff and `MessagesTest.java:114-130` forbids those keys for the modules, so the kept enums of the incident triage categories, the privacy-assessment risk and the audit-report finding severity show raw ids in forms, read views and conflict lines, and the labels PLAN-06 added for them have no consumer there; (2) the document list's state filter offers the served states, but each row's state label is still `$t('workflow.' + state)` from the release's messages (`views/documents/DocumentListColumn.svelte:194`; `catalogue.test.ts:45`), so a document type with another workflow state shows a missing key beside a filter that offers it (no fixture serves another state set, landings/PLAN-06.md L2-8). Both are PLAN-06's deliverables 2 and 3 as the spec words them ("every other place") and its Done-when's labels for every kept `enum`; the Done-when was checked more narrowly than it reads (L2-5, L2-6). Reported to the operator in the analysis turn. A fix plan would touch `web-app/src/lib/forms/`, `documents/display.ts`, `views/documents/DocumentListColumn.svelte` and the mock's message fixtures, needs `/audit-notary-design`, and is staged only on the operator's word; INV-01's follow-up F1/F2 (shared document helpers, stages in the generic view) touch the same files and should take it into account.
  - [decided: handle-open 2026-12-21 at 70, 76% > 70 — folded into final plan PLAN-41 deliverable B-1 (follow-up named, sequenced after PLAN-08): the served labels in the generated forms and the row state words (`SchemaField.svelte:126`, `forms/texts.ts:60-68`, `DocumentListColumn.svelte:194`, re-read); overlaps INV-01 F1/F2, which the second orchestrator session holds]
  - [keep: open_item — carried by PLAN-41 B-1; closes when PLAN-41 ships]

- **PLAN-21 invented the place of the catalog declarations** (2026-12-21, PLAN-21's three-layer analysis, landings/PLAN-21.md L1-1, layer-1 major; re-read at `e4e25e6f`): deliverable 2 asked for the catalog declarations in the layout of the configuration area, and the base says only "structure in the configuration" (`choices-and-catalogs.adoc:477-478`). The lane wrote `catalogs/<catalog>/` into the layout (`configuration.adoc:92-94`) and the contract table (`:150-163`), and it became the fifth entry of the path scope in `configuration.adoc`, ADR-0008 and `configurable-content.adoc` (the leaf's greps). The pages say the file format is the library's (GDR-DIR-9 to -11), which is honest; the placement is not backed: the library keeps a catalog's texts and order in the catalog's own directory (`catalog.meta.yaml`, the leaf's reading of `git-directory.adoc:149-150`, not re-read), and the name repeats the entry path `catalogs/<catalog>/<id>`. The choice is the operator's (the spec's own rule: "asked of the owner, never decided in the spec"); PLAN-17 and PLAN-23 are shipped, PLAN-07, -08 and -22 are staged and read the path scope. Reported to the operator, not changed.
  - [decided: handle-open 2026-12-22, the operator chose proposal 1 ("1") — `catalogs/<catalog>/` stays; see Decisions 2026-12-22, item 8. Follow-up named: PLAN-40 deliverable 4 (two clarifications)]
  - [keep: open_item — carried by PLAN-40 deliverable 4; closes when PLAN-40 ships]

- **PLAN-21's warnings and the owner have no carrier in the register or the web spec** (2026-12-21, landings/PLAN-21.md L2-2, layer-2 major; re-read at `e4e25e6f`): `configuration.adoc:489-490` and `rest-api.adoc:6772-6773` say the administration views show the warnings, and `configuration.adoc:429-431` that they show the owner; the register's view read carries `head.violations`, the violations of a rejected head (`rest-api.adoc:6820-6831`), and no member for the warnings of the applied configuration or for `owner`, and the `web-app.adoc` diff adds nothing on either. AGENTS.md: every request or member is a row. The end date of an exception and the Due-item kind are likewise deferred (`rest-api.adoc:8836-8839`). Smaller consequences of the same landing stay in the record: `owner` missing from the module file key table (`configurable-content.adoc:348-375`) and `terms.adoc:154` naming three of five path entries, the forced-colours sentence and the "Decided provisionally" list (`visual-design.adoc:915-922`, `:968-982`), the `GDR-FORMS-1` link path (`configuration.adoc:141`), the metric label `kind` (`architecture-and-modules.adoc:352-353`). A documents-only plan or a deliverable of the next documentation plan; staged only on the operator's word.
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — folded into final plan PLAN-40 deliverable A-1 (follow-up named): the member rows for the warnings and the owner in the register's configuration read, one web-spec sentence, the one-line fixes]
  - [keep: open_item — carried by PLAN-40 A-1; closes when PLAN-40 ships]

- **PLAN-07's screenshot critiques were not done** (2026-12-21, landings/PLAN-07.md L1-1, layer-1 major; re-read at `3b86141a`): the Done-when asks for the critique of the catalog picker (options with name, icon, colour, description, a held retired entry), recorded in the landing and in `doc/development/screenshot-critique.adoc`, and the Standing Constraints for the profile, the persons table and the person picker. `screenshot-critique.adoc:197` and `:204` record both picker rows as "Not seen" and say the capture "is taken before the pull request is created", which is false now; the other three views have no row. The landing message and the PR body disclose it. The `/audit-notary-design` run is the operator's or a plan's; no spec was staged.
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — the four captures are the operator's `/audit-notary-design` run, once after PLAN-08 lands together with item 40; the two stale sentences are fixed by PLAN-40 deliverable A-2 (follow-up named)]
  - [keep: open_item — hand-over: the operator's capture session; the stale sentences close with PLAN-40 A-2]
- **PLAN-07's statements about the profile catalog lists are wrong again** (2026-12-21, landings/PLAN-07.md L1-2, layer-1 major; re-read at `3b86141a`): a later commit of #195 made `degraded`, `empty` and `release` serve the lists of `company` and `skill` (`degraded.json:242-262`, `release.json:169-189`, `empty.json:186-206`), while `testing.adoc:147-150` says `degraded`, `first-login` and `release` answer `team` and `role` only and `degraded` has no list of `company` or `skill`, and `rest-api.adoc:314` gives `company` and `skill` "in `local`" only; both pages say "checked against" the files that contradict them. Two sentences; deliverable 7 of the same plan existed to remove this class of defect. A documents-only fix, with the PLAN-18 / PLAN-19 wording of L3-4 and the stale `shortcuts.ts:11` comment, on the operator's word; PLAN-22 sweeps the same pages.
  - [decided: handle-open 2026-12-21 at 70, 88% > 70 — folded into final plan PLAN-40 deliverable A-2 (follow-up named): `testing.adoc:145-150` and `rest-api.adoc:312-316` against `degraded.json`, `release.json`, `empty.json` and the other profiles that serve `company` and `skill` (re-read)]
  - [keep: open_item — carried by PLAN-40 A-2; closes when PLAN-40 ships]
- **PLAN-08 duplicates PLAN-07's tag pieces instead of reusing them** (2026-12-21, landings/PLAN-07.md L3-2, layer-3 major for the running plan; re-read in the PLAN-08 worktree on top of `3b86141a`): `api/types.ts:2108` declares an interface `TagFilter` and `directory/directory.ts:432` (PLAN-07's) a type `TagFilter` of three string arrays, two shapes under one name; `catalogs/tags.ts` is a second set of helpers beside `directory.ts` `personTagCatalogs`, `describeHeld`, `optionsOf`; per the leaf, not re-read: `TagField.svelte` hands the chip no descriptor (a document tag has no icon or colour, a person tag does), the refusal texts exist twice, the Java filter is a class for documents and inline for persons, and the German word splits ("Kennzeichnung" in PLAN-07, "Tag" in PLAN-08, the owner's word unrecorded). This is the consequence of the overlap prompt of 2026-12-21 ("Emit PLAN-08 as staged") against the open INV-01 amendment. The running plan is not amended by the orchestrator. Options: the operator's word to the running lane to reuse PLAN-07's `tagDescriptor`, `TagFilter` shape and keys; a follow-up plan that builds INV-01's one shared piece (`TagChips`, a target-parameterised loader, neutral keys, one `TagFilter`, moved out of `views/directory/`, which `TagsEditor` and `TagFilter` need because they import `directory/directory.ts` and use `directory.persons.filter.*` keys, L3-3); or accept the duplication.
  - [decided: handle-open 2026-12-21, the operator chose proposal 1 ("1") — a fourth deliverable of PLAN-41 (after PLAN-08 lands) unifies the `TagFilter` shape and the helpers, gives the document chip its descriptor, keeps one set of refusal keys and one mock filter class, and moves the shared piece out of `views/directory/`; PLAN-08 stays untouched; the German word for a tag is asked of the owner at the outline. Follow-up named: PLAN-41 deliverable 4]
  - [keep: open_item — carried by PLAN-41 deliverable 4; closes when PLAN-41 ships]

## Watches

- **PLAN-07's points toward the library and the register** (2026-12-21, landings/PLAN-07.md L1-5, L3-4, L3-5): (a) the Standing Constraint says the tag filter goes in the request body or a query the server does not log, and the build sends `tagAll`, `tagAny`, `tagNone` as GET query parameters (`rest-api.adoc:2570`, `:2592-2593`); no page says the server does not log a query string; (b) PLAN-07's own rows say "PLAN-18" where `directory.adoc:251-252` says "PLAN-19" (PLAN-18 is the concept, PLAN-19 holds the field and `find`); (c) owed to the library: a version precondition on `PUT /me` (the full tag list overwrites another tab's change), a request that changes the tags of an existing entry, whether an unbound entry's tags carry over at the first-login binding, that a held retired tag is accepted on save, the pointers `/tags/n` and `/persons/r/tags/n` with `MAX_ITEMS`.
  - [decided: handle-open 2026-12-22, (a): the operator chose proposal 1 ("1") — GET stays, the pages state that no query string is logged; see Decisions 2026-12-22, item 13(a). Follow-up named: PLAN-40 deliverable 4. (b) is covered by PLAN-40 deliverable 2; (c) goes to the library]
  - [keep: open_item — (a) and (b) close when PLAN-40 ships; (c) armed until the library's PLAN-19 lands (re-check each point)]

- **The library's tag, catalog-listing and person-search contract** (libraries-iteration-2 PLAN-18 to PLAN-20 and the
  requirements sent on 2026-12-08): the REST rows of PLAN-02 are `PROVISIONAL` until the library lands them; re-check
  at each landing of those plans and at PLAN-05's outline. (history.md:413-415)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`, the library's reply; its statements about the library's
  own plans are its own and are not checked here): R1 to R5 are all taken, none implemented. R1 (link field restricted
  to named catalogs) is in the library's PLAN-20, deliverable 5, written down first by its PLAN-18; open before code:
  the schema keyword's name (this epic uses `x-catalog`), which the library asks its owner. R2 to R5 (per-language name
  and description, declared order of a catalog's entries, a text criterion in `PersonQuery` and `CatalogQuery` over name
  and stored initials, sub-teams) are in its PLAN-19, deliverable 6; the plain `name` and id order stay the fallbacks, and
  `anyMembership` matches the named team only unless `includeSubTeams` widens it along `parent`. The library's order:
  its PLAN-18, PLAN-22, PLAN-03, PLAN-19, PLAN-20, PLAN-23, PLAN-24; each landing is reported by a further message. Until
  then the REST rows stay `PROVISIONAL`. Re-check the keyword name at PLAN-05's outline: a name other than `x-catalog`
  changes every spec of this epic that uses it.
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — a finding on the keyword name went to PLAN-05's mailbox; library PLAN-19, 20, 23, 24 staged at `origin/main` (see Decisions, "The library's keyword name")]
  - [update 2026-12-15: PLAN-05 shipped (#166) with `x-catalog` as the working name and did NOT re-check it against the library (its landing: "not re-checked in this plan"). Places that change if the library names another keyword (read at `4e04703`): `web-app/src/lib/forms/schema.ts:247` (`catalogsOf`, dispatch at `:261`), the comment `CatalogPicker.svelte:24`, about 30 mock schema files under `web-mock/src/main/resources/scenarios/data/`, the tests (`schema.test.ts`, `pickers.test.ts`, `DirectoryAndCatalogsTest.java`, `ProfilesTest.java`), ten pages (`rest-api.adoc`, `choices-and-catalogs.adoc`, `specification/web-app.adoc` and others) and the design skill (landings/PLAN-05.md)]
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — handed over to the library (`libraries-iteration-2` PLAN-19 and PLAN-20, both staged); the REST rows stay `PROVISIONAL` until they land; the keyword name `x-catalog` is the library owner's]
  - [keep: open_item — hand-over: the library; listed as an open dependency at the close]
- **Library requirements R6 and R7** (decisions (x), (z)), sent to `libraries-iteration-2` on 2026-12-09: path-scoped
  allowed signers; the REST-style link grammar with logical aliases mapped to a repository and a path. PLAN-18 marks
  the parts that depend on them; re-check at PLAN-18's outline and before the topology epic is staged.
  **R7 amended** (2026-12-09, owner "yes"): the rollover — an alias mapped to several repositories by date — and the
  assessment link by ULID, as revision 2 of `audit-notary-ui-extensibility-002.md` in `libraries-iteration-2`'s inbox. (history.md:419-423)
  **Answered 2026-12-10** (inbox `libraries-iteration-2-001.md`): both are taken, neither decided, neither implemented.
  R6 is in the library's new PLAN-23 with three owner questions in its first deliverable (the form of the restriction,
  which changed paths count, the store's reaction); this epic's expectation (the store stops reading at the last good
  commit, reports the offending commit, an administrator repairs it with a revert) is only the proposal PLAN-23 puts to
  its owner. R7 is in the library's new PLAN-24 with four owner questions in its first deliverable (whether the old link
  form is dropped without a transition, the grammar of a nested link and what `#fragment` becomes, how a link resolves
  across a rollover, what the retention listing returns); the library deletes nothing. The rotation note is the third
  ADR of the library's PLAN-18 (decision D15). R7 reaches code last. PLAN-18 of this epic keeps marking the dependent
  parts as open; its rollover ADR waits on the first deliverable of the library's PLAN-24.
  - [decided: handle-open 2026-12-14 at 70, 90% > 70 — kept open with a positive account: libraries-iteration-2's PLAN-23 and PLAN-24 are `staged` at its `origin/main` (queue rows read)]
  - [decided: handle-open 2026-12-21 at 70, 85% > 70 — handed over to the library (R6 is its PLAN-23, R7 its PLAN-24, both staged); not closable by this epic]
  - [keep: open_item — hand-over: the library; listed as an open dependency at the close]
- **The German SAMM translation's quality** — the owner reads the glossary and samples of PLAN-14's file in its pull
  request; an official German translation appearing upstream (an `i18n-DE` repository) replaces it — at PLAN-14's
  outline and landing. (history.md:424-426)
  - [update 2026-12-14: PLAN-14 shipped (#155); the landing lists three owner decisions in the PR body: the `content-language` key and its default `en`, the rule that a model version with no variant in the content language shows its official original, and the doubtful German translations. None is answered in the ledger yet; the operator reads the PR body]
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — the key `content-language` with default `en` and the no-variant rule (official original) are confirmed, the screenshots are dropped (see Decisions, "PLAN-14's owner decisions answered")]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — handed over to the owner: the owner reads the glossary and samples of `web-mock/src/main/resources/scenarios/data/samm-model-v2.2.0.de.json` and the German terms PLAN-19 listed]
  - [keep: open_item — hand-over: the owner's reading; listed at the close]
- **The content-language key's validation is not built** (PLAN-14's landing, L2-1, major; landings/PLAN-14.md): the Done-when "a language without a
  model variant is refused" was not delivered. `configuration.adoc:277-278` says so itself ("The rule on `content-language` is not built yet"), and the
  only guard is a static enum `[en, de]` in the mock's schema fixtures, kept in line with the model files by a test (`rest-api.adoc:6122-6126` says a
  further language needs no change of the key, which the static enum contradicts: L3-6). Owner: the configuration-format implementation plan cut from
  PLAN-03 (not staged); PLAN-21's deliverable 1 (one contract per kind of configuration file) is its natural neighbour. Decision (ak) does not place it:
  it has an owner, and the pages state the gap truthfully.
  - [decided: handle-open 2026-12-15, operator word "1" — a finding to running PLAN-03 asks that its "Implementation order" names the refusal as its own line of the configuration-format plan (mailbox `ui-extensibility-001.md`; see Decisions, "The validation of `content-language`")]
  - [update 2026-12-15: PLAN-03 merged (#164, `0b9abf43`) 11 minutes before the finding arrived and does NOT carry the line: Implementation Order item 1 (`configurable-content.adoc:795-798`) lists no `content-language` refusal, no migration; and the merged pages now contradict each other (conditional on SAMM in `configuration.adoc:146-148,377-378`, a static `enum` in `rest-api.adoc:6169-6172`). Placed in PLAN-17 deliverable 8 (the choice is the owner's, asked at PLAN-17's outline); the implementation plan, when staged, names the refusal and the migration as deliverables. (landings/PLAN-03.md, L2-2, L3-1)]
  - [update 2026-12-20: PLAN-17 deliverable 8 landed (#179, `b84b0570`): one static list `en`/`de`, the same with SAMM on and off (`configuration.adoc:141-150`); Implementation Order item 1 carries the refusal and the migration as sub-bullets (`configurable-content.adoc:956`); the two "not built yet" sentences name that plan (`configuration.adoc:412-415`, `category-samm.adoc:214-217`) — leaf reading. One stale test remains: `ConfigurationAdminTest.java:314` still asserts that the enum equals the languages of the pinned model variants (re-read), which contradicts the static list. (landings/PLAN-17.md, L3-2)]
  - [decided: handle-open 2026-12-21, the operator chose proposal 2 ("2") — the configuration-format implementation (the `content-language` refusal and its migration, the schema files and the CI recipe) and the stale `ConfigurationAdminTest.java:312-316` go to a successor epic `configurable-content-implementation`, staged by `init` and `decompose` from the Implementation Order of `configurable-content.adoc`. Follow-up named: the successor epic and its staged plans]
  - [keep: open_item — armed until the successor epic exists with its staged plans (the operator words the `init` and `decompose`); the epic's Done-when "staged" is met by it]
> ↪ Archived to history.md § "Watches" — review-bot capacity and the merged-head rule (closed as a Watch; the rule itself is the Open Defect on `AGENTS.md` rule 6): the merged head was never reviewed for #133 (PLAN-04), #141 (PLAN-09) and #135 (PLAN-15), each an operator exception; #143 (PLAN-11) reviewed its merged head with no exception recorded and #137 (PLAN-13) held the rule; the review-body findings of #135, #149 and #154 were read 2026-12-14 (9 of 11 fixed, 2 minors in the landing records, none a leftover under (ak)). The rule recurred at #154, #166 and #164 (see the Open Defect). (history.md:2510-2539)
- **PLAN-07 and PLAN-08 reuse the Combobox's multiple mode** (from PLAN-04's landing, L2-1 and L3-3): the component
  announces nothing itself — the caller says the end states (the count, nobody matches), as `PersonPicker` does
  (`:333-342`) — and the chip list is keyed by value, so a `values` array with a duplicate throws `each_key_duplicate`
  in development. Check at each outline that the tag caller announces and de-duplicates its values.
  (landings/PLAN-04.md)
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep armed: the latent key is still there (`Combobox.svelte:351`, keyed by `entry.value`); no spec sentence yet binds the PLAN-07/08 outlines to it]
  - [update 2026-12-21: PLAN-07 shipped (#195) its callers, `TagsEditor.svelte` (Combobox in multiple mode, a `one` catalog switches to multiple when it holds more than one tag, `:102`) and `TagFilter.svelte`; the count and the filter announcement are the caller's (`PersonsView.svelte:205-206`). Whether the callers de-duplicate their values was not read by the leaf. PLAN-08's `TagField.svelte` is a second caller, not yet landed. (landings/PLAN-07.md)]
  - [decided: handle-open 2026-12-21, the operator chose proposal 1 ("1") — the de-duplication guard and its test in both callers (`TagsEditor`, `TagField`) are part of PLAN-41 deliverable 4. Follow-up named: PLAN-41 deliverable 4]
  - [keep: open_item — carried by PLAN-41 deliverable 4; closes when PLAN-41 ships]
- **The sweeps on `main` after #133** (from PLAN-04's landing): the PR left the full end-to-end run and the
  accessibility and theming sweeps (`a11y-sweep.spec.js` changed) to CI after the merge, and no run on `main` was
  observed from here. Run `/e2e-sweep-findings` once a run on `fe2d086` exists, before PLAN-11 or PLAN-12 start on
  the same kit. PLAN-13 (#137, `31b463b`) left its sweeps to CI the same way, and its change reaches every view (the
  top bar) and the shared `Avatar`, so read the run after `31b463b` too. PLAN-09 (#141, `dd2c0b3`) left its sweeps to CI
  the same way and changed `RenderedHtml.svelte` (the report preview's tables), so read the run after `dd2c0b3` as well. PLAN-15 (#135, `233aea2`) changed `CategoryOverview.svelte` (a displayed state)
  and the configuration editor's generated form (the `off` member), and its lane ran neither the e2e specs nor the design
  critique in execute (CI covered the e2e run), so read the run after `233aea2` too. PLAN-11 (#143, `07ad3f4`) left its sweeps to CI the same way and changed `IconButton`, the rail and the maturity seal
  (every view), and added open-tooltip rows to `a11y-sweep.spec.js`, so read the run after `07ad3f4` as well.
  (landings/PLAN-04.md, landings/PLAN-13.md, landings/PLAN-09.md, landings/PLAN-15.md)
  - [decided: handle-open 2026-12-14 (operator word, proposal 1) — the runs were read through `ci`: six consecutive red runs (`fe2d086` to `ab45d15`; last green `e5c4f14`), four failing sweep tests in the latest (keyboard walk `categories.new` and `categories.document` since #133; the retirement-question dialog since #143; the collapsed rail entry tooltip at `ab45d15`), one flaky release-theme test. The operator started `/e2e-sweep-findings` in a separate window; findings it cannot fix by surface come back to the leftover rule (ak)]
  - [update 2026-12-21: PLAN-07 (#195, `3b86141a`) left its sweeps to CI the same way (98 files; the sweep rows of the changed views are in `web-e2e/tests/helpers/sweep-views.js`, never run) and the e2e specs for the new mock write routes were not run; read the run after `3b86141a` too. (landings/PLAN-07.md)]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — folded into final plan PLAN-41's sweeps deliverable (follow-up named, appended last): `/e2e-sweep-findings` until the sweep on `main` is green; eight consecutive red runs of `e2e-sweeps.yml` on `main` from `c3741ff0` to `3b86141a` (leaf reading of `gh run list`)]
  - [keep: open_item — carried by PLAN-41's sweeps deliverable; closes when the sweep on `main` is green]
> ↪ Archived to history.md § "PLAN-13 and PLAN-04 leftovers folded into PLAN-07 (settled Watches, relocated 2026-12-21 from epic.md § Watches)" — settled 2026-12-21: PLAN-07 landed (#195, `3b86141a`) with `GET /api/v1/directory/me` in every scenario with a signed-in user and its scenario-list test, and with `personName` falling back to the catalogue key `form.mark.former` instead of the pseudonym (landings/PLAN-07.md).
> ↪ Archived to history.md § "Watches" — PLAN-12 shipped as #150 (ab45d15) and kept one save-key predicate, SAVE_KEY at shortcuts.ts:175, deciding key against code; two layer-3 minors (StageTabs, Cmd/Ctrl+S) stay in landings/PLAN-12.md (history.md:1485-1494).
- **PLAN-09's two minors worth a word** (from PLAN-09's landing, L3-1 and L3-5): `web-mock/README.adoc:2656-2663` says an
  origin "that has no key is drafted from the answers, not answered `422 REQUIRED`", while a blank origin (`?origin=`)
  has no key either and does answer `422 REQUIRED` (`README.adoc:2294`) — the one CodeRabbit comment the lane left
  unfixed, verified by reading; and in a five-column report-preview table the header "Reference" breaks as "Referenc/e"
  at 320 and 390 px (`RenderedHtml.svelte:132`: the floor keeps a short word whole, not a nine-character one). Both are
  minors and stay in the landing record; a fix plan, or a fold into a staged spec that already declares the file
  (`web-mock/README.adoc` is on PLAN-14 and PLAN-19; the report preview is PLAN-19's), only on the operator's word. The
  other six minors (twin disagreement on odd data, the consistency test's population-wide non-vacuity, the 320 px
  test, the unnamed plan in `testing.adoc:237`) are in `landings/PLAN-09.md` only. (landings/PLAN-09.md)
  - [decided: handle-open 2026-12-14, 94% > 90 — minor (a), the README contradiction, placed under (ak) into PLAN-19 deliverable 6: `README.adoc:2660` gives `?origin=` (blank) as an origin that is drafted, while `:2294` and `RiskDraft.java:30,117` answer 422 REQUIRED for it, so `:2660` is the wrong sentence. Minor (b), "Referenc/e", stays a watch. See Decisions 2026-12-14 handle-open]
  - [update 2026-12-15: PLAN-19 shipped (#173, `c3741ff0`) and deliverable 6 holds, re-read at `c3741ff0`: `web-mock/README.adoc:2366` and `:2732-2735` agree that a missing or blank `origin` answers `422 REQUIRED` and an unlisted one is drafted or refused 404; no `?origin=` example claims a drafted blank. Part (a) is closed]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — folded into final plan PLAN-41 deliverable B-2 (follow-up named): the cell floor of `forms/RenderedHtml.svelte:131-135` so a short capital word and a nine-character header stay whole at 320 and 390 px, with a test and a capture; part (a) is closed]
  - [keep: open_item — carried by PLAN-41 B-2; closes when PLAN-41 ships]
> ↪ Archived to history.md § "PLAN-04 and the dialog's Escape (closed watch)" — settled at PLAN-04's landing; PLAN-04 is shipped and its Escape rule is covered by the Chromium e2e. (The open IconButton Escape defect is the Open Defects entry, folded into PLAN-12.)
- **Carried over 2026-12-13 from `quality-improvements`: UA-110, the focus ring of the first list column** (inbox `quality-improvements-002.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-002.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `.triage__column--list` (`TriagePage.svelte:209-216`) sets `overflow-y: auto` and no `padding-inline-start`, so the 4 px focus ring of the row control (`RowLink.svelte:61-63`, `--focus-ring` `tokens.css:199`) is clipped on the left, and on the top of the first row and the bottom of the last (a leaf reading of CSS Overflow 3, re-read of the CSS at `c0cf02f`; no capture). The existing UA-110 test checks the column head, not the rows (`mobile.spec.js:2944-3010`). Minor: the ring stays visible on the other edges. Decision of the closed epic stands: fold into the next change of `TriagePage.svelte`; no staged plan claims it.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `TriagePage.svelte:209-216` has `padding-inline-end` only, no start padding; no staged plan touches the file]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — folded into final plan PLAN-41 deliverable B-2 (follow-up named): room for the focus ring of the first list column (`templates/TriagePage.svelte:209-215` has no `padding-inline-start` on the first list column, re-read)]
  - [keep: open_item — carried by PLAN-41 B-2; closes when PLAN-41 ships]
- **Carried over 2026-12-13 from `quality-improvements`: 'Add row' reads the same on every schema table (owner point 170)** (inbox `quality-improvements-006.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-006.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  `TableField.svelte:134-156` passes neither `addLabel` nor `rowName` to `DataTable` (`DataTable.svelte:218`, `:162-164`, `:194-196` fall back to `form.table.add`, 'Edit row N', 'Remove row N'; `messages_en.properties:364-370`), so tables on one page share an accessible name: the configuration page has 4 table fields (`/repositories`, `/rights`, `/categories`, `/directory/backstage/lifecycle`; the closed epic's 'about 8' counted the eight folded sections, corrected here), the incident-report schema 7 object arrays over several parts. Minor (a screen-reader list of identical names; the table caption sits beside the control). Fix set: `TableField.svelte`, the two message files, `table.test.ts` and 27 e2e lines that look the button up by name ('Add row' 24 English, 3 German; 16 scoped to a table, 11 page-wide) plus many more for 'Edit row N' and 'Remove row N'. Needs the per-table wording, which only the owner can give; asked at the outline of the plan that takes it. Point 169 (a break after the slashes of an address) is closed as fine (q-i PLAN-13).
  - [decided: handle-open 2026-12-14 at 70, 88% > 70 — one statement corrected: PLAN-20 lists `TableField.svelte` and `DataTable.svelte` (observed, for comment edits, deliverable 5); the wording stays unplaced and the operator's]
  - [decided: handle-open 2026-12-14 at 70, operator word "1" — placed in **PLAN-21** deliverable 6 as a design question (documents only: the three pages that state "every table has the same Add row act", `web-app.adoc:533`, `visual-design.adoc:934`, `rest-api.adoc:8644`); the wording is asked at PLAN-21's outline. A name per table is a view change, staged as a plan of its own only on the operator's word. See Decisions 2026-12-14 Add row]
  - [update 2026-12-21: PLAN-21 landed (#190): the wording is written as the owner's decision of 2026-12-20, "an add act per table that names the thing it adds, for example *Add a repository*" (`visual-design.adoc:978-980`, re-read; the leaf could not verify that the answer was given, the spec does not contain it); the change of the view is a plan of its own. The decided point stands in a list headed "Decided provisionally … the owner may change each one" (landings/PLAN-21.md L3-2)]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — folded into final plan PLAN-41 deliverable B-2 (follow-up named): each schema table gets its own add label and row names (`DataTable.svelte` offers `addLabel` and `rowName`, `TableField.svelte` passes neither, re-read); the wording is the PLAN-21 text and the owner confirms it at the outline]
  - [keep: open_item — carried by PLAN-41 B-2; closes when PLAN-41 ships]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-13 findings of the closed epic (screenshot critique)** (inbox `quality-improvements-010.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-010.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Four defects seen by the critique (`doc/development/screenshot-critique.adoc`): (1) UA-110, see its entry; (2) 'Add row', see its entry; (3) the configuration page's height (answered by the fold, q-i PLAN-22); (4) `DateTimeField.svelte:72` appends `form.date.zone` to the hints of every non-`date` field, so 'Record a notice' says 'Date and time in the time zone Europe/Berlin.' six times: whether it is said once per form is the owner's design choice. Not seen: stacked `GridTable` heads in Firefox and Safari, the wizard's disabled-reason frame, the filled `Button` in a block parent, the blur-then-live layout shift, screen-reader silence after blur, the `Toggle` `focusout` in Safari; the white diagram background in dark on `threat-models.model` was not checked.
  - [decided: handle-open 2026-12-15 at 70, 82% > 70 — (1) and (2) have their own entries (UA-110: fold into the next change of `TriagePage.svelte`; 'Add row': PLAN-21 deliverable 6); (3) is answered by the fold; (4) is re-read at `origin/main` (`DateTimeField.svelte:72` adds `form.date.zone` to every non-`date` field) and `doc/development/screenshot-critique.adoc:163-166` already records it as "Seen, defect", handed on for the owner's choice: a minor, so no leftover under (ak); it folds into the next change of `DateTimeField.svelte`, no staged or running plan touches it, and the choice (once per form or per field) is asked when that change is staged; the not-seen checks are infos. See Decisions, "PLAN-13's critique findings: the zone hint folds"]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — folded into final plan PLAN-41 deliverable B-2 (follow-up named): the zone sentence appended to every non-`date` field (`forms/DateTimeField.svelte:72`) said once per form; the owner's design choice is asked at the outline]
  - [keep: open_item — carried by PLAN-41 B-2; closes when PLAN-41 ships]
- **Carried over 2026-12-13 from `quality-improvements`: The merging-head gap and the documentation minors of the closed epic** (inbox `quality-improvements-011.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-011.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (1) `.claude/skills/execute-plan/scripts/land-pr.sh:10-25` checks CI, unresolved threads and the file count and never the reviewer or `coveredCommitId`; `review-gate` answers `merge_allowed: true` through the credit of an earlier head (plan-marshall's; lessons `2026-12-11-07-002`, `2026-12-13` recurrence). Of the closed epic's ten merges four were on a reviewed head, three by waiver, three without a review on the merging head; in this epic #141, #135 and #149 went through on the operator's ruling. Whether `land-pr.sh` should check it is the operator's, a plan of its own. (2) The closed epic's PLAN-15 minors M-1 to M-6 (rules 3 and 4 shortened, '70 against 66 minutes', two uncited Playwright statements, the dark-theme wording, three over-long lines) stay unplanned minors.
  - [decided: handle-open 2026-12-14 at 70, 80% > 70 — keep: `land-pr.sh:10-25` checks green checks, unresolved threads and file count only, no reviewer and no covered commit; decide rule 6 first]
  - [decided: handle-open 2026-12-22, the operator chose proposal 1 ("1") — `land-pr.sh` checks that `coderabbit` has reviewed; see Decisions 2026-12-22, item 33. Follow-up named: PLAN-40 deliverable 5]
  - [keep: open_item — carried by PLAN-40 deliverable 5; closes when PLAN-40 ships]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-21 residue of the closed epic (the shell scripts; q-i PLAN-21)** (inbox `quality-improvements-013.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-013.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  (a) DECISION, the sticky refusal of a foreign PID (`dev-server.sh:19-27`, `start.sh:66-70`, `stop.sh:56-62`): keep it, or heal a record whose PID this user cannot signal; the operator's. (b) The `ps`-failure case of `dev-server.test.sh:266-277` cannot fail against the old code: **corroborated and placed into PLAN-20, deliverable 1** (decision (ak)). (c) Unsourced comments: `start-menu.sh:74-76` (range collation 'observed'), `dev-server.sh:104-106` and `:32-33` (the `ps` exit status 'observed'), which `AGENTS.md` forbids; `dev-server.sh:17-18` and `dev-server.test.sh:235` name versions or the platform and are fair; three comments, not false claims, so minors. (d) to (g) edge inputs, wording, a read error; not shown by reading. Decision (2026-12-08): no plan for the rest.
  - [decided: handle-open 2026-12-15 at 70, operator word "1" — (a): the refusal of a recorded PID that this user may not signal stays as the design (`dev-server.sh:120-126` `dev_server_is_foreign`, `start.sh:66-70`, `stop.sh:56-59`, re-read at `origin/main`); the message names the by-hand removal. See Decisions, "The foreign-PID refusal stays"]
  - [decided: handle-open 2026-12-21 at 70, 75% > 70 — folded into final plan PLAN-41 deliverable B-3 (follow-up named): cite or drop the three unsourced "observed" comments (`web-mock/scripts/start-menu.sh:74-76`, `web-app/scripts/dev-server.sh:30-33`, `:104-107`); part (a) is answered]
  - [keep: open_item — carried by PLAN-41 B-3; closes when PLAN-41 ships]
- **Carried over 2026-12-13 from `quality-improvements`: PLAN-22 residue of the closed epic (forced colors and the rest; q-i PLAN-22)** (inbox `quality-improvements-014.md`, verbatim in the
  archived message `inbox/archive/quality-improvements/quality-improvements-014.md`; absorbed as `observed`; the dispositions of the closed epic stand):
  Open after q-i PLAN-23: (d) the sweeps have no forced-colors pass over any view (the configuration page has one targeted test, `forced-colors.spec.js`); (f) `ConfigurationView` passes no `showMissing`, so the missing-field path of the fold is reached by unit tests only; the lane's nits F7 and F10; (h); (i) `runbook_lane resolve` reads `sonar not_configured` for a project Sonar analyses (see the Open Defect 'PLAN-04's landing facts incomplete'). The pages' claims of (a), (b), (c), (e), (g) were retired by q-i PLAN-23.
  - [decided: handle-open 2026-12-15 at 70, operator word "2" — (d) placed in **PLAN-21** deliverable 8 (documents only: one sentence in `visual-design.adoc` naming what the forced-colors test covers and that neither sweep runs under forced colours); re-read at `origin/main`: `forced-colors.spec.js` is the only test with `forcedColors: 'active'`. Whether a pass over the views is built stays the owner's. (i) is the missing `credentials_config` cause (see Decisions, "The cause of `sonar_open_new_issues=n/a`"). See Decisions, "Forced colours: PLAN-21 deliverable 8"]
  - [update 2026-12-21: PLAN-21 landed (#190): the sentence is `visual-design.adoc:915-922`, re-read; it names six views after "one element of each kind on one view", so it contradicts itself (landings/PLAN-21.md L3-1), a one-line fix]
  - [decided: handle-open 2026-12-21 at 70, 82% > 70 — folded into final plan PLAN-40 deliverable A-1 (follow-up named): the one-line fix of the forced-colours sentence (`visual-design.adoc:935-940`); (d) is accepted, the page says neither sweep runs under forced colours]
  - [keep: open_item — carried by PLAN-40 A-1; closes when PLAN-40 ships]
> ↪ Archived to history.md § "Proposals for the configuration-format concepts (settled Watch, relocated 2026-12-21 from epic.md § Watches)" — settled 2026-12-21: PLAN-21 landed (#190) and carries C1 to C10; the two remaining gaps are the Open Defects on the place of the catalog declarations and on the carrier of the warnings and the owner.
> ↪ Archived to history.md § "Catalog repository (closed question)" — settled by decisions (o) and (y); ADR-0008 (PLAN-18, #149) writes the placement.
- **The Catalogs lens and the catalog picker have no screenshot critique** (from PLAN-05's landing, #166; held lesson `plan-05-declared-catalogs-021`): the project rule says every change to the look of the web app goes through `/audit-notary-design` with its screenshot critique; PLAN-05's run captured only the service entry sheet picker and not the Catalogs lens list columns, a read-only catalog reference, nor a retired entry already chosen in a picker (its landing residue; `doc/development/screenshot-critique.adoc` has no PLAN-05 capture). Not one of the three classes of rule (ak) (a verification owed, not a defect, a false claim or a cannot-fail test), and no staged plan touches `web-app/src/lib/views/catalogs/`. The process half (an owed critique needs an owning step) duplicates the existing lesson `2026-12-11-09-005`.
  - [decided: handle-open 2026-12-15, the operator chose proposal 1 — split by who changes what: the picker half is a Done-when clause of PLAN-07 deliverable 6 (the screenshot critique of the picker with its descriptor options and a retired entry already chosen, recorded in `doc/development/screenshot-critique.adoc`); the lens half (the list columns, the read-only catalog reference, a retired entry chosen in a picker) is captured once by the operator with `/audit-notary-design` on the lens. Follow-up named: PLAN-07 deliverable 6]
  - [update 2026-12-21: PLAN-07 landed (#195) with deliverable 6 built (`CatalogPicker.svelte:113-139`, test `pickers.test.ts:315`) and the critique NOT done: `screenshot-critique.adoc:197` and `:204` record both picker rows as "Not seen". The picker half stays open, now as the Open Defect "PLAN-07's screenshot critiques". (landings/PLAN-07.md, L1-1)]
  - [decided: handle-open 2026-12-21 at 70, 80% > 70 — the same operator capture session as item 10, on the Catalogs lens (list columns, the read-only catalog reference, a retired entry chosen in a picker)]
  - [keep: open_item — hand-over: the operator's capture session]

> ↪ Archived to history.md § "PLAN-16's unverified leads (closed Watch, relocated 2026-12-21 from epic.md § Watches)" — closed at handle-open 2026-12-15: the leads were read against the posts and corroborated.
- **PLAN-17's incident contract rewrite and its known gaps** (from its landing, L2-2; landings/PLAN-17.md): the incident requests of `rest-api.adoc` were rewritten beyond deliverable 5 — a `year` member on the create request and a `READ_ONLY` `year` in the part `data` (`:4443` names decision point 51, `:8125`, `:8218`, `:8265`), a reworked `OUT_OF_YEAR` rule (`:4793`) and `repository`/`retentionEnd` per year, with edits in the incident specification and concept — and the landing's own residue names what the web app and the mock do not yet follow: the view save `baseStatus`, the incident list's `repository` member, the year row values, and the `403 HEAD_NOT_APPLIED` and `409 OVERTAKEN` handling. The pull request body was not refreshed for TASK-14 to TASK-25. The mock and the web app follow with the implementation plans of the views and of the incident reports; no plan carries these rows yet. Whether an operator decision during the run explains the incident rewrite is not shown by reading.
  - [decided: handle-open 2026-12-21, the operator chose proposal 2 ("2") — the web-app handling of `baseStatus` and `HEAD_NOT_APPLIED` and the mock follow-ups go to the same successor epic. Follow-up named: the successor epic and its staged plans]
  - [keep: open_item — armed until the successor epic exists with its staged plans (the operator words the `init` and `decompose`); the epic's Done-when "staged" is met by it]
- **PLAN-17's minors worth a word** (from its landing; landings/PLAN-17.md): (a) two attribution cells and one change-history phrase remain (see the Watch "Owner checks owed from PLAN-03"); (b) `ConfigurationAdminTest` asserts the `content-language` enum against the model variants and reads `rest-api.adoc` prose literally; (c) the `categories`/`rail` boundary of `PUT /api/v1/admin/configuration` against the overview is unsaid, and the overtaken-save rule is restated in five places, two of them functional pages that carry the request protocol; (d) the mock cannot exercise the category administrator's scoped reads; (e) Implementation Order item 4 bundles four plans in one line, so "grouped by size" is not drawn. None is a defect against a Done-when.
  - [decided: handle-open 2026-12-21 at 70, 78% > 70 — folded: (a) is item 41 (PLAN-22), (b) goes to PLAN-41's configuration-rule deliverable (after the decision of item 5) with the decision of item 5, (c) and (e) into final plan PLAN-40 deliverable A-3 (follow-up named), (d) is a mock limit, accepted]
  - [keep: open_item — carried by PLAN-40 A-3 and PLAN-41's configuration-rule deliverable (after the decision of item 5); closes when both ship]
- **PLAN-24's minors worth a word** (from its landing, L2-1 and L3-1; landings/PLAN-24.md; [update 2026-12-21: PLAN-06 has landed and did not fold (a): `category-incident-reports.adoc:36-48` still names the stored values "until they are in the configuration"; the served labels of the module catalogs exist since #187, so the sentence and the names of recipients are now the open part (landings/PLAN-06.md, conformance row 3)]): (a) the raw-value list of AUN-IR-1 (`category-incident-reports.adoc:33-40`) leaves out the names of recipients although deliverable 1 and its Done-when ask for them; the fixtures show them untranslated (`Supervisory authority`, `Affected subscribers`, `Joint reporting office BSI and BBK`); PLAN-06 changes the same list when the value labels land and is its natural neighbour, and folding it there waits for the operator's word. (b) In state `content-language-de` three keyed routes (`workshop.json:4369` payments `#sm`, threat origins `T-02` and `T-09`) answer fixed English prefills, a limit the README row states (`web-mock/README.adoc:2229`). (c) The critique findings F1 and F2 of deliverable 4 are named open for the owner in the pull request body; their text is not in the merge diff and is not read here.
  - [decided: handle-open 2026-12-21 at 70, 78% > 70 — folded into final plan PLAN-40 deliverable A-3 (follow-up named): (a) decide the sentence "Until they are in the configuration, the report shows the stored values" against the report preview as built; (b) is accepted (a limit the README row states); (c) is item 42]
  - [keep: open_item — carried by PLAN-40 A-3; closes when PLAN-40 ships]
> ↪ Archived to history.md § "PLAN-06's branch over the 100-file limit (settled Watch, relocated 2026-12-21 from epic.md § Watches)" — settled 2026-12-21: PLAN-06 shipped as three stacked pull requests of 99, 39 and 22 files (#187 to #189).

<!-- end-condense-generation: 4 -->

## Open Defects and Watches closed with PLAN-41 (relocated 2026-12-23 from epic.md)

Positive account: #214 `724264a0`, #216 `e93d4dea`, #222 `bd69ca05`, #223 `532f9a28`, #224 `36e274fa`; landings/PLAN-41.md. The entries stand as they were written.

From Open Defects:

- **A missing `categories` entry is refused, and the app and one page still say it is off** (PLAN-17): `rest-api.adoc:5971`, the lede and help text in both languages, the comments of `CategoryOverview.svelte`, its test, and the mock's applied value (`meeting-minutes` and `supplier-assessment` missing). (history.md:3752-3754)
  - [decided: handle-open 2026-12-22, operator "1" — a missing entry is refused; Decisions, item 5]
  - [keep: open_item — PLAN-40 corrected `rest-api.adoc` (landings/PLAN-40.md) and missed `web-mock/README.adoc:2506` ("`enabled` is whether the configuration lists it"), which PLAN-41's prepared patch does not touch either; carried by PLAN-41 deliverable 5; closes when PLAN-41 ships and the README line is gone]
- **PLAN-06's served labels do not reach the generated forms and the row state words** (`SchemaField.svelte:126`, `forms/texts.ts:60-68`, `DocumentListColumn.svelte:194`). INV-01 F1/F2 (not staged) move the state helpers and the stage panels and change no served label: no conflict with PLAN-41 deliverable 1. (history.md:3756-3758)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 1]
  - [keep: open_item — carried by PLAN-41 deliverable 1; closes when PLAN-41 ships]
- **What is left of the duplication of PLAN-07 and PLAN-08**: the name `TagFilter` for two shapes (`api/types.ts:2108`, `directory/directory.ts:36`), `personTagCatalogs` and `filterTagOptions` used by their tests only, two families of refusal texts, the persons' own predicate in the mock, "Kennzeichnung" for persons and "einen Tag" in `messages_de.properties:488`. PLAN-08's part 3 already made one `TagFilter.svelte`, one `TagChips.svelte` and one `tagDescriptor`. (landings/PLAN-08.md, L3-9; history.md:3774-3776)
  - [decided: handle-open 2026-12-21, operator "1" — unified by PLAN-41 deliverable 4]
  - [keep: open_item — carried by PLAN-41 deliverable 4; closes when PLAN-41 ships]
- **The release diff and the ISMS version comparison print a tag as its raw reference** (PLAN-08, major): `DiffValue.svelte:161-182` knows a scalar, a table and a section, and `tag` is none of them (`forms/schema.ts:34`), so an approver reads `topic:key-management`. With it two minors of the same code: one failed read of the tag catalogs removes *Search by tag* until the app is loaded again (`CommandPalette.svelte:99-107`), and a tag listed twice in a row breaks the list (`TagChips.svelte:36`). (landings/PLAN-08.md, L3-1 to L3-3)
  - [keep: open_item — carried by PLAN-41 deliverable 4, handed to its session by the operator on 2026-12-22; closes when PLAN-41 ships]
- **Eight Sonar findings came to `main` with PLAN-08**: 7 with #202 (3 blocker `java:S1845` in the mock's `TagFilter.java`, 2 critical in `MockEngine.java:671,673`, 1 critical in `forms/schema.ts:296`, 1 major in `api/client.ts:369`) and 1 major with #207 (`IncidentsTest.java:584`). The spec asked for `0` or the operator's selection of each key; none is recorded. (landings/PLAN-08.md)
  - [keep: open_item — fixed in PLAN-41 (operator, 2026-12-22); closes when the eight keys are closed on `main`]

From Watches:

- **The callers of the Combobox's multiple mode announce and de-duplicate themselves**: the chip list is keyed by value, so a duplicate throws `each_key_duplicate`. (history.md:3837-3845)
  - [decided: handle-open 2026-12-21, operator "1" — a guard and a test in `TagsEditor` and `TagField`, PLAN-41 deliverable 4]
  - [keep: open_item — carried by PLAN-41 deliverable 4; closes when PLAN-41 ships]
- **The sweeps on `main` are red**: every completed run from `c3741ff0` to `98f40152` failed (7 keyboard walks at `98f40152`; new with PLAN-08: `categories.category filtered by a tag`); a release stays blocked until a clean sweep. (history.md:3846-3859)
  - [decided: handle-open 2026-12-21 — PLAN-41's sweeps deliverable, last]
  - [keep: open_item — carried by PLAN-41 deliverable 6; closes when the sweep on `main` is green]
- **The report preview breaks a word at 320 and 390 px** (PLAN-09, `RenderedHtml.svelte:131-135`: the header "Reference", a short capital word). (history.md:3862-3874)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 2]
  - [keep: open_item — carried by PLAN-41 deliverable 2; closes when PLAN-41 ships]
- **UA-110, the focus ring of the first list column is clipped** (`TriagePage.svelte:209-215`; from `quality-improvements`). (history.md:3876-3881)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 2]
  - [keep: open_item — carried by PLAN-41 deliverable 2; closes when PLAN-41 ships]
- **"Add row" reads the same on every schema table** (owner point 170): an add act per table that names the thing it adds; the owner confirms the wording at PLAN-41's outline. (history.md:3882-3889)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 2]
  - [keep: open_item — carried by PLAN-41 deliverable 2; closes when PLAN-41 ships]
- **The zone sentence repeats on every non-`date` field** (`DateTimeField.svelte:72`; from the critique of `quality-improvements`); once per form is the owner's design choice at PLAN-41's outline. The checks the critique did not see are listed in the range. (history.md:3890-3895)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 2]
  - [keep: open_item — carried by PLAN-41 deliverable 2; closes when PLAN-41 ships]
- **Three comments in shell scripts state unsourced behavior** (`start-menu.sh:74-76`, `dev-server.sh:30-33`, `:104-107`). The refusal of a foreign PID stays as the design. (history.md:3902-3907)
  - [decided: handle-open 2026-12-21 — folded into PLAN-41 deliverable 3]
  - [keep: open_item — carried by PLAN-41 deliverable 3; closes when PLAN-41 ships]

## Watches closed with PLAN-42 (relocated 2026-12-24 from epic.md)

Closed with #230 (`9b8f34a0`), landings/PLAN-42.md. Moved verbatim.

- **`/land-spec` stops at a change without sources**: CI skips the Sonar build, the count is `unknown`, and the run asks the operator before the merge (PLAN-40). PLAN-22 is documentation only and will stop there too. (landings/PLAN-40.md)
  - [decided: handle-open 2026-12-23, operator "1" — a narrow exception in `/land-spec`; Decisions, 2026-12-23]
  - [keep: open_item — PLAN-42 deliverable 5 (d); closes when it ships, before PLAN-22 starts]
- **PLAN-41's residue in the web app has no plan** (landings/PLAN-41.md, Residue): the sheet of a threat model scrolls sideways at 320 px (15 px in English, 22 to 24 px in German) and its release by 9 px in German on Linux; an entry chosen in the Catalogs lens is announced by its loading title (`CatalogsView.svelte:392-398`); the palette misses one repeat read (`CommandPalette.svelte:106-115`); `ConflictPanel` shows a tag as a plain line; a list column says nothing when the tag catalogs cannot be read; two test-only helpers (`catalogs/tags.ts:233,257`); copy points and mock texts in the wrong language.
  - [decided: handle-open 2026-12-23, operator "1" — a small plan PLAN-42 before PLAN-22; Decisions, 2026-12-23]
  - [keep: open_item — PLAN-42 deliverables 1 to 4; closes when it ships]
- **`/land-spec` and the release runbook do not read the default end-to-end job on `main`** (`/execute-plan` does, `SKILL.md:105`; `testing.adoc:82` states the gap as the rule): it is the only run of that target in CI's Linux browser, it carries `continue-on-error` on a push (`e2e-sweeps.yml`), `/e2e-sweep-findings` and the release runbook read the sweeps artifact only, and a failing test of PLAN-41 stood there through four merges. (landings/PLAN-41.md)
  - [decided: handle-open 2026-12-23, operator "1" — the skills read it and a release stops on a failure; Decisions, 2026-12-23]
  - [keep: open_item — PLAN-42 deliverable 5 (a) to (c); closes when it ships]

## Queue annotations and Watch closed with PLAN-22 (relocated 2026-12-24 from epic.md)

Closed with #234 (`31463abf`), landings/PLAN-22.md. Moved verbatim.

- **PLAN-22 runs with `/land-spec` on Fable** (lane `runbook`; Decisions, 2026-12-22). The emitted command is the one in the spec's Hand-Off Command, not `/plan-marshall-runbook-lane`. At a launch, stamp `plan_marshall_plan_id` with the `{plan}` part of the sender `rb-{plan}`.
- **PLAN-22** no change history in the documents (WS-11), 5 deliverables, stays the last plan: it depends on every other plan and sweeps the whole of `doc/`. The owner's choices are settled in the spec (four exceptions, the ADR status word alone, no CI check). (history.md:3068-3068) Residue handed to it by PLAN-23: `rest-api.adoc` "as before", "had left", "is now written down". (history.md:3069-3069)
- **Two pages lag behind PLAN-08**: AUN-WEB-12 asks the search for a filter of three lists and the palette takes one tag (`web-app.adoc:889-904` against the row *Search by tag*), and `choices-and-catalogs.adoc:456-467` announces the rewording to "version" as future. (landings/PLAN-08.md, L1-1, L2-1)
  - [decided: handle-open 2026-12-23 — PLAN-22 deliverables 2 and 3 (operator, 2026-12-22); Decisions, 2026-12-23]
  - [keep: open_item — carried by PLAN-22 deliverables 2 and 3]


## Epic closed (2026-12-24)

Closed on the operator's word of 2026-12-24 ("yes. Add all open issues / watches, so this epic can be closed", confirmed with "yes and land
all"). The rule for the close is Decisions 2026-12-21, items 17 and 43: the plans of the epic have landed, and the successor
`configurable-content-implementation` exists with its plans staged. It also takes the implementation of the topology (decision (o)).

### Vision as pursued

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

### Outcome per plan

27 shipped, none closed unshipped, none parked. Read from `queue/archive/`; the live queue was empty.

| Plan | Workstream | Status | Pull requests | Landing |
|------|------------|--------|---------------|---------|
| PLAN-01 dialog-save-shortcut | WS-01 | shipped | #131 | landings/PLAN-01.md |
| PLAN-02 choices-and-tags-concept | WS-02 | shipped | #154 | landings/PLAN-02.md |
| PLAN-03 content-structure-concept | WS-03 | shipped | #164 | landings/PLAN-03.md |
| PLAN-04 combobox-person-picker | WS-04 | shipped | #133 | landings/PLAN-04.md |
| PLAN-05 declared-catalogs | WS-02 | shipped | #166 | landings/PLAN-05.md |
| PLAN-06 choices-from-catalogs | WS-02 | shipped | #189 | landings/PLAN-06.md |
| PLAN-07 tags-on-persons | WS-05 | shipped | #195 | landings/PLAN-07.md |
| PLAN-08 tags-on-documents | WS-05 | shipped | #202, #207, #210 | landings/PLAN-08.md |
| PLAN-09 risk-draft-for-every-origin | WS-06 | shipped | #141 | landings/PLAN-09.md |
| PLAN-10 asciidoc-preview-tables | WS-06 | shipped | #134 | landings/PLAN-10.md |
| PLAN-11 tooltips-and-guidance | WS-07 | shipped | #143 | landings/PLAN-11.md |
| PLAN-12 keyboard-shortcuts | WS-07 | shipped | #150 | landings/PLAN-12.md |
| PLAN-13 user-name-links-profile | WS-07 | shipped | #137 | landings/PLAN-13.md |
| PLAN-14 samm-model-in-german | WS-08 | shipped | #155 | landings/PLAN-14.md |
| PLAN-15 code-structure-and-names | WS-03 | shipped | #135 | landings/PLAN-15.md |
| PLAN-16 samm-tailoring-concept | WS-03 | shipped | #171 | landings/PLAN-16.md |
| PLAN-17 administration-views | WS-03 | shipped | #179 | landings/PLAN-17.md |
| PLAN-18 repository-topology | WS-03 | shipped | #149 | landings/PLAN-18.md |
| PLAN-19 incident-report-content-language | WS-08 | shipped | #173 | landings/PLAN-19.md |
| PLAN-20 leftovers | WS-09 | shipped | #165 | landings/PLAN-20.md |
| PLAN-21 proposals | WS-10 | shipped | #190 | landings/PLAN-21.md |
| PLAN-22 no-change-history | WS-11 | shipped | #234 | landings/PLAN-22.md |
| PLAN-23 samm-tailoring-leftovers | WS-03 | shipped | #185 | landings/PLAN-23.md |
| PLAN-24 incident-report-leftovers | WS-08 | shipped | #178 | landings/PLAN-24.md |
| PLAN-40 close-the-specification | WS-11 | shipped | #212 | landings/PLAN-40.md |
| PLAN-41 close-the-web-app | WS-05 | shipped | #214, #216, #222, #223, #224 | landings/PLAN-41.md |
| PLAN-42 web-app-leftovers | WS-05 | shipped | #230 | landings/PLAN-42.md |

### Where the open entries went

Nothing was dropped. Plan ids in the right column are those of `configurable-content-implementation`.

| Entry, as frozen below | Carried forward to |
|------------------------|--------------------|
| Three screenshot critiques of PLAN-07; the Catalogs lens; PLAN-08's tag field in a form | Watch, _Screenshot critiques owed by the operator_ |
| `review-gate` and CodeRabbit's layout, with the second gap; project skills in `resolve --spec` | Watch, _Tooling, plan-marshall_ |
| Quarkus's error handler logs the query string | PLAN-02 |
| Two pages cite ADR-0006 for a layout it no longer states | PLAN-01 |
| PLAN-07's points toward the library (c); R1 to R5; R6 and R7 | three Watches on the library |
| The German SAMM texts | Watch, the owner's reading |
| The validation of `content-language`; PLAN-17's minors (b) | PLAN-04; the migration is listed as not staged |
| PLAN-17's incident contract | PLAN-03 (`repository`, the year rows), PLAN-07 (`baseStatus`, `OVERTAKEN`), PLAN-09 (`HEAD_NOT_APPLIED`) |
| The lifecycle of `tags-on-documents` | Watch, closed in its own session |
| The merge queue and HTTP 429 | Watch, accepted |
| The residue of PLAN-42 and of PLAN-22 | PLAN-01; three small behaviours of the lenses are an accepted Watch |
| The implementation plans not staged: configurable content, administration views | PLAN-04 to PLAN-09 |
| The SAMM tailoring | WS-05, waits for the owner's answers |
| The implementation of ADR-0008 | PLAN-10 (part 1); parts 2 to 6 are listed as not staged |

### Open Defects, frozen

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

### Watches, frozen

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

### Decisions

The decisions stand in `epic.md`, _Decisions_, which is frozen with this tree, and in the condensed sections above.

### START HERE at the close

**Resume anchor**: RESTART POINT 2026-12-24, after the landing of PLAN-22 (#234, main at 31463abf) was analysed (landings/PLAN-22.md).
STATE: the queue is empty; every plan of the epic is archived. No plan is in flight. Both end-to-end targets on main are green (run 51569563348).
DONE on the operator's word "analyze, cleanup, condense, land and emit" of 2026-12-24 (second time): analyze, cleanup and condense; the land carries this anchor; there was nothing to emit.
OPEN FOR THE OPERATOR: (1) whether to create the successor epic configurable-content-implementation (asked on 2026-12-23 and 2026-12-24, not answered); (2) the residue of PLAN-22 (one major, nine minors) and of PLAN-42 has no plan (epic.md), proposed for the first plan of the successor epic; (3) the plan tags-on-documents (PLAN-08) still stands in 6-finalize and is closed in its own session; (4) two findings for plan-marshall from #230 are not routed yet (review-gate reads a quoted learning as a concern; resolve --spec does not see project skills).
NEXT ACTION: the operator answers (1). With a yes: init and decompose the successor epic, then close this one. Nothing else is left to run here.
EMIT FORM: none, the queue is empty. The next plans run /land-spec on Fable until further notice.
A SECOND orchestrator session writes investigations/ in the shared ledger worktree: check git status there and commit only your own paths.
ONLY ON THE OPERATOR'S WORD: init and decompose of the successor epic configurable-content-implementation (configuration-format implementation with the content-language refusal, administration views, incident contract follow-ups, the validation of a missing categories entry, the test that no query string is logged, with the handler that logs the path of a failed request).
HANDED OVER, none acted on: the operator's capture session with /audit-notary-design (the open catalog picker, a held retired entry, the open person picker, the tag field in a document form, the Catalogs lens); the library (R1 to R7, the points of PLAN-07 on PUT /me and tags); the owner's reading of the German SAMM texts.
**Phase**: orchestrating
**Plan profile**: default
**Inbox (derived)**: 0 queued, 338 archived
**Archived**: 27 rows in queue/archive/, 27 files in plans/archive/ and 11 charters in workstreams/archive/
**Queue** (staged, in order):
- (empty)

### Ordered Queue at the close

| # | Plan | Workstream | Status | Surface (expected) | Lane |
|---|------|------------|--------|--------------------|------|
| — | (empty) | — | — | — | — |
