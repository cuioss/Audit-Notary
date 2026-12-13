# PLAN-02: Every choice is a state or a catalog; declared catalogs, their display, and tags — concept and requirements

epic: ui-extensibility
workstream: WS-02

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-02-choices-and-tags-concept.md` and is queued as one row file, `queue/PLAN-02.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

The owner (2026-12-08): "What are source for the dropdowns? States or Catalogs. It must be not plain text in the
application but either a state or a catalog. Analyze this thoroughly and model." And, for tags: "Tags are to be
maintained / maintainable by the UI as well and added / removed / filtered on the components."

This plan writes the model down, DOCUMENTS ONLY: the rule that every choice of the web app is a workflow state of the
document type or a reference to a catalog entry; the inventory of every choice the app offers today and where each
goes; declared catalogs instead of the five fixed in code, including catalogs a category delivers; one display
descriptor for a catalog entry (name and description per language, icon, colour, order) that the configurable content
of PLAN-03 reuses; and the tags of the libraries in the application (tag catalogs, tags on persons and documents,
filters). PLAN-05 to PLAN-08 implement it against the mock.

## Deliverables

1. **The concept.** A concept page (a new `doc/concepts/choices-and-catalogs.adoc`, or a section of an existing
   concept if the plan finds one that owns catalogs — `doc/concepts/service-catalog.adoc` is the candidate; the plan
   decides and says why), with:
   - **The rule.** A field that offers a choice stores a workflow state (only the document's own state, through its
     transitions), a catalog reference `<catalog>:<id>`, or a value of a JSON-schema `enum` declared in the category's
     schema; never a value from a constant in the application's code, never free text where a choice is meant.
     **When an `enum`, when a catalog** (owner, 2026-12-08: "If it is a fixed set that is usually the same it can stay
     an enum, especially for numbers and such"): a set that is fixed and the same in every installation (a scale, a
     level, a number, a set a method or a law fixes) stays an `enum` of the schema, its labels per language being
     structure in the configuration (PLAN-15; its repository is PLAN-18's; for a module, the default the module writes on switching
     on); a set an organisation tailors or extends (its notification channels, its root-cause
     categories, its teams) is a catalog. The concept applies the criterion to every row of the inventory and gives the
     reason per row; a row it cannot decide by the criterion goes to the owner through the question tool.
   - **The inventory** — one row per choice the app offers at the plan's base, with its source today and its target:
     at `9a4ceb5` (read by the orchestrator's leaf) the constants `THREAT_TREATMENTS`, `STRIDE_CATEGORIES`,
     `MITIGATION_STATUSES`, `WORKFLOW_STATES` and `CATALOGS` in `web-app/src/lib/api/types.ts`; the literal scope
     subject kinds of `views/samm/NewScopeSheet.svelte`; the computed target steps of `views/samm/TargetsEditor.svelte`;
     the free-text issue ids of `views/threats/CountermeasureEditor.svelte`; the `lifecycle` enum of the service
     catalog (`doc/specification/directory.adoc`, AUN-DIR-5) and its protection-need levels; every string `enum` of the
     category schemas (about 20 fields at `9a4ceb5`, listed under Claim Labels) and of the mock's custom category; the choices already served by catalogs (`forms/CatalogPicker.svelte`, `x-catalog`), by the
     directory (`forms/PersonPicker.svelte`, `x-person`) and by the API (model versions, scopes, categories to copy).
     The plan re-reads the code at its base for the complete list (a search for `Select`, `ChoiceGroup`,
     `CheckboxGroup`, `SegmentedControl`, `enum` and literal option arrays); the leaf's list is a lower bound.
   - **Delivered catalogs** (owner, 2026-12-08): a category definition may ship catalogs beside its kinds, for the sets
     the criterion above makes catalogs; a delivered catalog the category fixes is read-only in the Catalogs lens;
     stored as `<catalog>:<id>`. The owner's later answer of the same day (a fixed set that is the same everywhere may
     stay an `enum`) narrows the earlier decision: a set the method fixes and nobody tailors (STRIDE, for example) may
     stay an `enum` with translated labels — the concept decides per row by the criterion and says so. What the change means for the stored threat-model file (OTM, `models/<ulid>/model.yaml`,
     AUN-TM-2/AUN-TM-4 in `doc/specification/category-threat-models.adoc`): the plan states whether OTM carries the
     reference or the catalog id, with the OTM page it read.
   - **Modules and document categories** (owner, 2026-12-09, decision (h); PLAN-03 holds the split; the concept uses
     PLAN-15's terms, and PLAN-15's line between code and structure):
     - **In a module** (SAMM, threat models, incident reporting, ISMS), the values the module's logic turns on (an
       untreated threat, a risk's rating, an answer's score) are the module's own: an `enum` or a read-only module
       catalog. Their ids are code, fixed by the release; their labels are structure and live in the configuration
       (PLAN-15: no hidden default; a release that changes a label merges it three ways, decision (p)).
     - A set a module offers for an installation to tailor (its notification channels, its root-cause categories, for
       example) is a module catalog the installation edits, and it counts as one of the module's settings (PLAN-15's terms).
     - The inventory marks each module row *fixed by the module* or *tailored by the installation*.
     - **A document category** declares its `enum`s and its catalog references in its own files. It cannot change a
       module's catalog, only read it.
   - **Declared catalogs.** The catalog list comes from the server (the library's application catalogs,
     `directory.catalogs[n]` of git-directory, plus the catalogs categories deliver), not from `CATALOGS`; a catalog
     carries its descriptor, whether it is read-only, and its `tag` block when it is a tag catalog.
   - **The display descriptor** of a catalog entry, and of the catalog itself: `name` and `description` per language
     (en, de; `description` is the tooltip), `icon` (a name from the app's closed icon set, `lib/icons/uiIcons.ts`;
     the library's `icon` attribute is "a name the application maps to its icon set", libraries-iteration-2 PLAN-18
     D9), `color` (decided by the owner on 2026-12-08: a colour maps onto the app's existing colour
     tokens, so it stays readable in both themes; the concept names the closed set of colour names a catalog may use
     and the token each maps to, and what happens to a library `#rrggbb` value that maps to none), and the declared order of the entries. Retired entries are not offered and
     are shown when held (as today). What the library offers and what it does not yet (localised names, declared
     order) is named with the requirement sent to `libraries-iteration-2` on 2026-12-08; the concept marks those parts
     as depending on it.
   - **Tags.** A tag is an entry of a tag catalog (a catalog with a `tag` block: `applies-to` persons and/or documents,
     `cardinality` one or many — libraries-iteration-2 PLAN-18, D1 to D9); tags on persons are set by the user and by
     administrators like memberships, and dropped by an erasure; tags on documents are schema fields of format
     `gdr-tag`; lists filter by tags (all of, any of, none of); a tag on a person is personal data and never appears in
     a log line or an address the server logs. **Vocabulary:** "tag" in the UI means these tags only; where the UI says
     "tag" for a Git version today (the risk register's as-of field, the `Chip` description in the design skill) the
     concept names the rename to "version", following the library's naming ADR (libraries-iteration-2 PLAN-18/PLAN-22).
   - **Where the catalogs live** (owner, 2026-12-09, decisions (o) and (y)): only personal data goes with `persons`
     (the person entries with their memberships and the tags set on a person); the organisation catalogs — teams,
     roles, services, systems, external parties, tag catalogs, declaration and entries — sit where PLAN-18's placement
     map puts them (by default the repository beside `persons`), and a module catalog goes with its module's
     configuration. PLAN-18 (merged before this plan) states the map; the concept follows it, writes "the repository
     the map assigns" instead of naming one, and takes AUN-DIR-4 as PLAN-18 rewrote it (the `catalogs` entry of the placement
     map, `directory.adoc:96-106`; re-grounded 2026-12-13 at `e44322c`: the rewrite is already done, so what this plan adds
     is the declared and delivered catalogs, the descriptor and the tag catalogs). Structure or
     content decides who writes a catalog and how it is checked: a module catalog is structure (part of the module's
     complete configuration, PLAN-15); the entries of an organisation catalog are organisation data, edited with
     *administer catalogs*.
   - **Where a tailorable module catalog is edited** (owner, 2026-12-09, decision (ac)): only in its module's
     configuration view (PLAN-17), saved as a configuration change; the Catalogs lens lists it read-only with
     "tailored in ‹module›'s configuration" and a link there.
   - **The form of a reference** (owner, 2026-12-09, decision (z)): the target form is the REST-style path of PLAN-18's
     ADR, `catalogs/<catalog>/<id>` (for example `catalogs/team/platform`, today `team:platform`). The concept writes
     the target form and marks `<catalog>:<id>` as the stored form until the later topology epic builds the new one
     (it depends on library requirement R7). Re-grounded 2026-12-13: PLAN-18 already wrote the target form and the interim
     marking in AUN-DP-2 (`data-protection.adoc:65-87`, ADR-0008:309-341); the concept states it and re-decides nothing.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-narrative-styles, pm-documents:ref-asciidoc, pm-documents:ref-svg-diagrams
   - Persona: documenter
2. **Requirements.** "Must" statements in `doc/specification/web-app.adoc` (AUN-WEB-4: the component rules for a
   choice by its source; a new requirement for the tag field and the tag filter), `doc/specification/directory.adoc`
   (AUN-DIR-4 amended: declared catalogs, delivered catalogs, read-only catalogs, the descriptor, tag catalogs; a new
   AUN-DIR requirement for tags on persons: where they live is already stated, `persons` holds the tags set on a person
   (`directory.adoc:23-26`, `data-protection.adoc:23-24`), so the requirement states the behaviour only: who sets them,
   that an erasure drops them, personal data in logs), `doc/specification/data-protection.adoc` (AUN-DP-2: the catalog a
   reference must belong to is checked on save — by the library once the requirement sent on 2026-12-08 lands, until
   then by the application — and a person's tags in AUN-DP-5's sense), and the category specifications whose fields
   change (`category-threat-models.adoc`, `category-samm.adoc`, `category-incident-reports.adoc`,
   `category-isms.adoc`): each names the catalog a former enum becomes. New ids at the next free number.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. **REST rows**, each `PROVISIONAL`, in `doc/specification/rest-api.adoc` (_Directory and Catalog Requests_, _Form Kit
   Requests_ and the list requests of the lenses): the list of declared catalogs with their descriptors (for example
   `GET /api/v1/catalogs`); the descriptor and order fields on `GET /api/v1/catalogs/{catalog}`; the `tags` of a person
   in the person rows, `GET/PUT /api/v1/directory/me` and the persons request with a tag filter; the tag filter of the
   document lists and of `GET /api/v1/search`; the states of a document type with their display (where the generic
   documents lens reads them instead of `WORKFLOW_STATES`). Each row names the plan that first uses it (PLAN-05 to
   PLAN-08) and the library plan it waits for.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
4. **Use cases.** `doc/use-cases/03-catalogs.adoc` (maintain a tag catalog; tag a person) and the documents module
   (`doc/use-cases/02-documents.adoc`: tag a document; filter by tags), with ids at the next free number and their
   rows in `doc/UseCases.adoc`.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
5. Erasure, history and the placement pages say one thing (residue of PLAN-18's landing, layer 3 major and false claims, re-read at c0cf02f): AUN-DP-3 says an erasure must not rewrite history and that the history keeps the earlier versions (doc/specification/data-protection.adoc:101-111; doc/concepts/data-protection-and-repository-layout.adoc:167 and :179), while the AUN-DP-1 table (data-protection.adoc:33-34), terms.adoc:136-138 and ADR-0008:150-153 rotate persons on erasure so that erased entries leave the history; doc/concepts/service-catalog.adoc:20 says the catalogs lie in the directory repository, against AUN-DIR-4 (directory.adoc:95-105); the register row of POST /api/v1/repositories/{alias}/deletion (rest-api.adoc:1211-1212) omits the outcome 409 STILL_PLACED that AUN-DP-4 and the text below the row define; ADR-0008 :200 says erasures.yaml holds the memberships the person held where AUN-DP-3 says pseudonym and date only, and the header of its reading-path table (:251) says 'The requirement that states the filter' where no requirement states it (:273 admits it). What an erasure promises while rotation is a manual task of the operator (ADR-0008:66-67) is a design question: asked at the plan's outline, not settled here
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- **Documents only.** No code, no mock, no test. No test verifies a document.
- Load the documentation skills first (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles`, the persona `plan-marshall:persona-documenter`): the rule of `AGENTS.md`.
  Functional pages say what the application does; the technology goes to
  `doc/concepts/application-architecture.adoc`, _Technology at a Glance_.
- **Owner decisions are applied, not re-asked** (`epic.md` § Decisions, 2026-12-08): delivered catalogs for fixed
  sets; the descriptor on the definition; and of the spec review of 2026-12-09: (o) only personal data outside the
  shared repository, (p) a changed default label merged three ways; and of the third review of 2026-12-09: (y) the
  placement map, (z) the form of references, (ac) where a tailorable module catalog is edited. A question no decision settles goes to the owner through the question tool
  and is recorded in the concept with the owner's answer.
- Every statement about an external product cites the page it was read at (OTM, the libraries' concepts — linked by
  absolute address into `cuioss/git-document-repository`'s concepts and specifications, per `AGENTS.md`). The library
  links that point at `doc/specification/git-forms.adoc` are broken (the file is `doc/requirements/git-forms.adoc`):
  a link this plan writes or touches uses the right address.
- Every `/api/v1` request is a row of `rest-api.adoc` marked `SPECIFIED` or `PROVISIONAL` (the rule of `AGENTS.md`).
- At most 100 files in the pull request (the plan changes about 10). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on; the plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- Sonar: an open finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION (the question tool
  names each key; the progress record records `operator-selected: {issue-key}: {reason}`; transmitted through
  `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`);
  the gate reads the open-finding count at the head, `unknown` for a failed read and never `0`.

## Done when

- The concept states the rule with the enum-or-catalog criterion, the full inventory (every row with its source, its
  target and the reason by the criterion; every module row marked fixed by the module or tailored by the installation),
  delivered and declared catalogs, the descriptor with the colour mapping,
  tags and the vocabulary, and where the catalogs live as decision (o) and PLAN-18 state it (the concept and AUN-DIR-4 agree
  on where the catalogs live, the `catalogs` entry of the map); every owner question it raised is answered in it.
- The requirements and use cases carry new or amended ids; every REST row the implementation plans need exists and is
  marked `PROVISIONAL`.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed files.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; AUN-DP-3, the AUN-DP-1 table, the concept page and ADR-0008 state one rule for what an erasure does to the history of persons, and name the rotation as the operator's duty; service-catalog.adoc names no directory repository for the catalogs; the deletion row of the register lists 409 STILL_PLACED; the erasures.yaml row of ADR-0008 agrees with AUN-DP-3 and the header of its reading-path table claims no requirement that does not exist; the AsciiDoc validation and link check report no new finding on the changed files

## Claim Labels

- OBSERVED: `CATALOGS = ['team','role','service','system','external']` (`api/types.ts:155`), `WORKFLOW_STATES`
  (`:434`), `THREAT_TREATMENTS` (`:1189`), `STRIDE_CATEGORIES` (`:1195`), `MITIGATION_STATUSES` (`:1205`) are
  constants — read at `9a4ceb5`.
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands
- OBSERVED: AUN-DP-2 says a catalog reference field carries `"x-catalog"` "naming the catalog its target must belong
  to" (`doc/specification/data-protection.adoc:53-56`); the library's GDR-FORMS-8 checks only that a link target exists
  (`git-document-repository` `doc/requirements/git-forms.adoc:118-128` at `7a24435`) and knows no `x-catalog`.
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: data-protection.adoc:89-92 x-catalog still names the catalog the target must belong to; :83-85 keeps <catalog>:<id> until R7
- OBSERVED: the threat status (`open`, `mitigated`, `accepted`) is stated in AUN-TM-4
  (`doc/specification/category-threat-models.adoc:102`) and stored in the OTM file (`:99`).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands
- OBSERVED: the service catalog's `lifecycle` is an enum (`planned`, `active`, `deprecated`) —
  `doc/specification/directory.adoc:107`.
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: directory.adoc:125 lifecycle is planned, active, deprecated; AUN-DIR-5 table unchanged
- OBSERVED: the library's catalog entry has `id`, `name`, `description`, `retired`; PLAN-19 of libraries-iteration-2
  adds `color` and `icon` and lists a catalog in id order; no localised name exists
  (`git-document-repository` `doc/concepts/directory-and-catalogs.adoc:48-93` at `7a24435`).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands (the library lies outside the repository)
- OBSERVED: the category schemas exist only as the mock's data today (no `schema.json` outside
  `web-mock/src/main/resources/scenarios/data/` at `9a4ceb5`), and they hold string `enum`s beyond the constants:
  `categories-incident-reports-schema.json` — `triage.categories` (security-incident, personal-data-breach),
  `triage.severity` (low … critical), `privacy-assessment.risk`, `response.actions[].kind`, the `channel` of every
  notification (reporting-portal, email, phone, post, other), `review.root-causes[].category`;
  `categories-isms-schema.json` — `findings[].severity` (major, minor, observation), `rating` (low … critical),
  `treatment` (mitigate, accept, transfer, avoid); `categories-threat-models-schema.json` — `components[].type`, the
  STRIDE `categories`, threat `attributes.status`, mitigation `attributes.status`; `catalog-schema-service.json` —
  `lifecycle` and the three `protection-needs` levels (normal, high, very-high). Read by a JSON walk of those files.
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: cited files unchanged since fb315d6; earlier verdict stands
- HYPOTHESIS: the specifications state the same value sets (`doc/specification/category-*.adoc`,
  `doc/specification/directory.adoc`); a value set the mock and the specification disagree on is reported, not
  guessed (verify-at-outline).
  - verdict: corroborated | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: value-set text unchanged: rest-api.adoc:2836-2837, :3145, :2886-2887, directory.adoc:125; no disagreement
- Verify-first clause: the inventory is re-derived at the plan's base; a row listed here that no longer exists is
  dropped and named, a new one is added.
  - verdict: unverifiable | checked_at: e44322c | by: ui-extensibility/cleanup | rescoped: n/a | evidence: instruction to the plan

## Expected Surface

- HYPOTHESIS: `doc/concepts/choices-and-catalogs.adoc` (verify-at-outline: new page, or a section of `doc/concepts/service-catalog.adoc`)
- OBSERVED: `doc/concepts/service-catalog.adoc`
- OBSERVED: `doc/concepts/web-app.adoc` [append]
- OBSERVED: `doc/specification/web-app.adoc`
- OBSERVED: `doc/specification/directory.adoc`
- OBSERVED: `doc/specification/data-protection.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `doc/specification/category-threat-models.adoc`
- OBSERVED: `doc/specification/category-samm.adoc`
- OBSERVED: `doc/specification/category-incident-reports.adoc`
- OBSERVED: `doc/specification/category-isms.adoc`
- OBSERVED: `doc/use-cases/03-catalogs.adoc`
- OBSERVED: `doc/use-cases/02-documents.adoc` [append]
- OBSERVED: `doc/UseCases.adoc` [append]
- OBSERVED: `doc/README.adoc` [append]
- OBSERVED: `doc/concepts/data-protection-and-repository-layout.adoc` [append]
- OBSERVED: `doc/adr/0008-Audit_Notary_places_its_data_by_a_map_the_administrator_controls.adoc` [append]

## Dependencies and Sequencing

- Depends on: PLAN-15, PLAN-18
- Overlaps with: PLAN-15 (its names and its line between code and structure; this plan runs after it and uses
  both) and PLAN-18 (the repository topology: where the catalogs live; this plan runs after it).
- Overlaps with: PLAN-03 (shares `doc/concepts/web-app.adoc`, `doc/specification/web-app.adoc`,
  `doc/specification/rest-api.adoc`; PLAN-03 runs after this plan).
- Adjacent to: the library requirements sent to `libraries-iteration-2` on 2026-12-08 (cite them; do not wait for
  them); the two-repository topology of the libraries (decided for Audit Notary by PLAN-18; built by a later epic).

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-02-choices-and-tags-concept.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
