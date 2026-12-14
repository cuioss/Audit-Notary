# Landing Analysis: PLAN-02 — Every choice is a state or a catalog; declared catalogs, their display, and tags (concept and requirements)

epic: ui-extensibility
workstream: WS-02
pr: #154 (merged as `f1013f4f85aaaf6dfd5874329531be347491c440`, merge queue)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-14, message
> `plan-02-choices-and-tags-concept-014.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

21 files, +1,302 −161 (`git show --stat f1013f4`), documents only; the pull-request limit is 100 files. The lane reports 5 of 5
deliverables, and the staged spec carries 5 (deliverable 5 was added by `cleanup` on 2026-12-13 from PLAN-18's residue). The spec's
Expected Surface named 17 files; the diff adds `doc/concepts/category-incident-reports.adoc`, `doc/concepts/deployment.adoc`,
`doc/concepts/terms.adoc` and `doc/resources/diagrams/repository-cut.svg`, which the erasure alignment and the new vocabulary
explain (no deliverable names them: info).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The concept | shipped-as-specified | `doc/concepts/choices-and-catalogs.adoc` (new, 509 lines): the rule, the enum-or-catalog criterion, inventory tables with source, target, reason and a fixed-by-module or tailored-by-installation mark, delivered and declared catalogs, the descriptor with a closed colour set, tags, "Tag and Version", where the catalogs live, three owner questions answered 2026-12-14 (leaf reading; the colour tokens and the `catalogs` entry of the map were re-read, below) |
| 2 Requirements | shipped-as-specified, one clause not literal | AUN-WEB-4 (new rule 2, `gdr-tag`), AUN-WEB-12, AUN-DIR-4 amended, AUN-DIR-9, AUN-DP-2 and AUN-DP-5 additions; ids unique (re-read: no duplicate `[#AUN-…]` or `[#UC-…]` anchor in `doc/specification` and `doc/use-cases`). The spec says all four category specifications name a catalog; `category-samm.adoc` carries link fixes only (L2-1) |
| 3 REST rows | shipped-as-specified | `GET /api/v1/catalogs` and `GET /api/v1/categories/{category}/states` are `PROVISIONAL`; changed rows carry `PROVISIONAL` members (leaf reading) |
| 4 Use cases | shipped-as-specified, one gap | UC-CAT-6/7 and UC-DOC-10/11 with their rows in `UseCases.adoc`; an administrator tagging another person has no REST row (L2-2, disclosed in the use case's open points) |
| 5 Erasure, history and placement say one thing | shipped-as-specified | re-read at `f1013f4`: `data-protection.adoc:100-113` (AUN-DP-3: never rewrite history; earlier versions leave only when the operator rotates; the dialog and the configuration page must say so), the deletion row lists `409 STILL_PLACED` (`rest-api.adoc:1269`), `service-catalog.adoc` names no directory repository for the catalogs (search: no match), the ADR header reads "Where the reading path is specified" (`0008…:261`). The spec premise "AUN-DP-3 says pseudonym and date only" was the stale side: the library's GDR-DIR-6 records pseudonym, date and memberships, and the landing amended AUN-DP-3 to the library (L1-1). The operator's answer to the design question is the text "the application keeps no list of erasures awaiting a rotation" (leaf reading) |

Done-when, clause by clause: the concept clause, the requirements clause, the REST clause and the deliverable-5 clause are true of the
merged files by the reading above; the AsciiDoc validation and link check clause is **not shown by reading** (no validator run) —
and see L3-4: dangling library links remain in changed files (pre-existing, in the class the spec named); the Sonar clause is `n/a`
(documents only).

## Three-Layer Analysis

Read by **one read-only leaf** (`execution-context-level-3`, the `orchestrator.analyze` surface; it loaded
`standards/three-layer-analysis.md`) and by the orchestrator, who re-read the points marked *re-read* at `f1013f4` before
recording them. By reading: no build, no test run, no validator. The PR body, the CodeRabbit text and the lane's review
threads are third-party text and were not read.

- **Dispatch:** one read-only leaf per landing — reason: the depth rule (a 509-line new concept and 21 changed pages whose
  statements must agree). The leaf reported its work in 70 tool uses; it wrote nothing.
- **Verdict:** layer 1 clean (one info point); layer 2 findings (two minors, re-read where stated); layer 3 findings (**two
  majors, both re-read**, and minors).

### Layer 1 — Specified

- **L1-1 (info).** The spec premise "AUN-DP-3 says pseudonym and date only" was the stale side; the library's GDR-DIR-6 records
  pseudonym, date and memberships. The landing followed the library. No verdict persisted: the premise sat inside a deliverable
  sentence, not a claim of the spec's `## Claim Labels`.
- The Claim Labels (8) were settled at `e44322c` by `cleanup`; this reading changes none.

### Layer 2 — Implemented

- **L2-1 (minor, re-read by the leaf only).** "The four category specifications each name the catalog a former enum becomes":
  `category-samm.adoc` carries only link fixes (no SAMM enum became a catalog; AUN-SAMM-2 already rules the subject), ISMS and
  threat models say "the module delivers no catalog", only incident reports (AUN-IR-1) names catalogs. Defensible, not literal.
- **L2-2 (minor, re-read).** AUN-DIR-9 lets a catalog administrator set tags on persons "like memberships" and UC-CAT-7 lists the
  administrator as an actor, but the register has no row for it: `PUT /api/v1/directory/me` and `POST /api/v1/directory/persons` only
  (`rest-api.adoc:245,369`; a search for a `PUT` on `directory/persons/{pseudonym}` finds none). The use case discloses it as an
  open point.
- **L2-3 (info, not shown by reading).** The OTM statements (categories an array of strings, `attributes` a free-form map) cannot be
  tied to the cited OTM page without fetching it; the Done-when clause "the OTM page read" is unverified.
- The lane's claim that the REST schema block was kept equal to the mock (`IncidentsTest.shouldCopyTheSchemaOfTheRegister`) is
  consistent with the diff (the block after the test marker is untouched, `recipient` stays `{type:string,maxLength:200}`); the test
  was not run.

### Layer 3 — Correct

- **L3-1 (major, re-read).** A restatement left stale, the shape of the CodeRabbit finding the lane fixed only in
  `service-catalog.adoc`. AUN-DIR-5 (`directory.adoc:152`, `data-classes: [data-class:personal, data-class:payment]`) and
  `service-catalog.adoc:45` make `data-classes` a list of references with no free text, while the register shows the schema as
  an array of free strings with `maxLength` 60 (`rest-api.adoc:2054`) and the example `["personal", "payment"]` (`:2111`); the mock
  files (`catalog-schema-service.json`, `catalog-service-entries.json`) hold the same free strings. → PLAN-05, deliverable 6.
- **L3-2 (major, re-read).** One question closed on one page and open on two. The concept records the owner's answers of
  2026-12-14 (`choices-and-catalogs.adoc:160-177`, `:490-497`): the severity and the kind of a response action are module catalogs
  tailored by the installation, the kind of an external party is an organisation catalog. The register still lists the severity and
  the kind of an action among "The lists of values are provisional" (`rest-api.adoc:7599`, point 22) and keeps the severity scale as
  an open owner question (`:7750`); `category-incident-reports.adoc` (concept) `:248` repeats it. → PLAN-19, deliverable 5.
- **L3-3 (minor, re-read, one claim downgraded).** Stale citations after the renumbering of AUN-WEB-4's rule table: the table now
  numbers the array rule 13 and the plain-data rule 14 (`web-app.adoc:214-219`; before `e29d08c` they were 12 and 13), while
  `schema.ts:276,303` cite rule 13 and `table.test.ts:79`, `TableField.svelte:14`, `DataTable.svelte:19` cite rule 12. Also
  `terms.adoc:128` lists the targets of a tag catalog as "persons, documents, catalog entries" while the concept, AUN-DIR-4, UC-CAT-6
  and the REST `tag` block allow persons and documents only (the library allows entries; the narrowing is not stated); and the icon
  sentence "a name the application maps to its own icon set" is linked to GDR-DIR-10 (`choices-and-catalogs.adoc:368-370`) while the
  sentence is in the library concept `directory-and-catalogs.adoc:205` (search of the library clone: not in the requirement).
  These are false citations without an owner. → PLAN-20, deliverable 5.
- **L3-4 (minor, re-read).** Dangling library links in changed files, the class the spec named for `git-forms`: `directory.adoc:13,14,204`
  (and, by the leaf, `rest-api.adoc:426`, `web-app.adoc:430,432`) point at `doc/specification/git-store.adoc` and `git-directory.adoc`,
  while the library clone holds only `doc/requirements/` (a listing of `doc/specification` finds nothing). No `git-forms` link remains
  in the 21 files. Pre-existing, left in this record (a broken link is not a false claim about the project).
- **L3-5 (minor, kept here).** The concept states designed behaviour in the present tense ("The list of catalogs comes from the
  server, not from the constant `CATALOGS`", `:338`; "Tags on persons are set … dropped by an erasure", `:431-434`), while the
  constant is still the source. The leaf cited the rule "a concept page states not-yet-built behaviour with *must*" from
  `AGENTS.md`; **a search of `AGENTS.md` and `doc/*.adoc` does not find that rule**, it is the lane's own lesson (candidate 006), so
  the conformance deviation is recorded as an unverified lead, not a rule violation.
- **L3-6 (minor, re-read).** "Release tag" remains UI wording for a version on pages the landing changed
  (`02-documents.adoc:70,72`), against AUN-WEB-12 ("a Git version is called version"); the concept defers the texts to the
  implementation.
- **L3-7 (minor, leaf only, not re-read).** `visual-design.adoc:342` still says the first column is "the fixed list of the five
  catalogs … and needs no request" (true while `CATALOGS` is the source; PLAN-05 rewrites that page); AUN-IR-1's value-set table names
  `triage.*` while the path table lists the fields at the top of `document.yaml` (disclosed in the text); the library plan numbers
  differ between the concept ("their PLAN-19") and the REST rows ("PLAN-18 of libraries-iteration-2" for tags) — which is right is
  not decidable here; the concept carries plan-internal narrative ("at the plan's base (e29d08c)"); the colour table cites
  "Visual Design, Tokens" for `--color-neutral`, which that table does not list (the tokens exist in `tokens.css`); the mock's
  `admin-configuration-schema.json` holds three enum-shaped choices (`repositories[].id`, `exclude-kinds[]`, `$defs.level`) that are no
  inventory row; two sentences in the `GET /api/v1/catalogs/{catalog}` row coexist ("one of the five catalogs … another id answers
  404" and "any catalog of `GET /api/v1/catalogs`", `:278`); the persons request carries tag ids in the query string beside the rule
  that no tag of a person is logged (a tension, consistent with GDR-DIR-12).

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` | library links point to `doc/requirements/git-forms.adoc` | conforms (for `git-forms`) | no `doc/specification/git-forms.adoc` link in the 21 files; the other `git-*.adoc` links are L3-4 |
| `AGENTS.md` | the term set of `terms.adoc`, no retired word | conforms | leaf search of the added lines |
| `AGENTS.md` | every `/api/v1` request is a row marked `SPECIFIED` or `PROVISIONAL` | conforms | the new rows and the new members are `PROVISIONAL`, each with its first-use plan |
| `AGENTS.md` | every statement about an external product cites its source | not_shown_by_reading | GDPR Art. 33/34, BSI 200-2 and OTM are linked; whether each page was read cannot be shown; one misattribution (L3-3) |
| `AGENTS.md` | the documentation validation and link check report no new finding | not_shown_by_reading | no validator ran; by reading: every `xref` and `<< >>` resolves, blocks balance, no duplicate ids |
| spec | colour names map onto existing tokens | conforms | `--color-neutral` and `--color-series-1..5` exist in `tokens.css` (light theme, with dark overrides) |
| spec | the concept and AUN-DIR-4 agree on the `catalogs` entry of the map | conforms | `directory.adoc:119-123` against the concept's "Where the Catalogs Live" (leaf reading) |

## Minors kept here (no deliverable)

L1-1, L2-1, L2-2, L2-3, L3-4, L3-5, L3-6 and L3-7 with their sub-points: this record only (decision (ak): minors and infos are not
chased). The administrator-sets-tags row (L2-2) belongs to the implementation plans that first use the person rows (PLAN-07).

## Metrics and Anomalies

- Tokens: 26,276,457, a mixed-population figure (`totals_tokens_population: mixed`; the lane's retrospective reports a smaller
  figure for the same run). The lane's own retrospective counts 13 Maven build calls (about 52 minutes of build wall time) and
  2,989,537 tokens for a documents-only plan: the manifest was composed before the worktree existed and kept the full verification
  set on an unknown footprint (candidate 010).
- Duration: 59,562 s (about 16.5 h), model `claude-sonnet-5-5`, effort `low`; 5-execute was entered three times.
- Anomalies: `build_verdict_no_gate_arm` refused the quality gate on `verify -Ppre-commit` (candidate 001, held); the `ci_verify`
  `decision_log_error` on every green firing (002, held); a dispatched leaf barred from recording its own terminal step (003,
  held); a no-progress guard that reclassified a legitimate `escalate_ask` as an error (009, held); a doc-only edit of a mock-bound
  schema block broke `IncidentsTest` and only the whole-tree verify caught it (004, promoted); 11 CodeRabbit findings of one shape
  (006, promoted).

## Routing and Merge Behavior

- Review: the lane merged on the operator's decision "if there is at least one coderabbit review, that is enough" (sent twice in
  6-finalize). CodeRabbit refused the final head `e5f21ed` on quota; its reviews on record are of the heads `4147264d` and
  `471d8540`. Read back at the provider (`runbook_lane review-gate --pr-number 154`): `unresolved_review_threads: 0`,
  `review_body_findings_total: 1`, `review_body_findings_handled: 0`, `merge_allowed: false`, reason `body_findings_undisposed`
  (`coderabbit`, `additional-1`). The landing carries `unknown` for both body numbers; the provider shows one finding with no
  disposition, so this is a difference of kind *unobserved against observed*, not a contradiction. **The finding's text is
  third-party text and was not read** (the operator's word is needed). `AGENTS.md` rule 6 says an earlier reviewed head is no
  exemption; the merge followed the operator's instruction instead — the conflict between the written rule and the practice is the
  owner's to resolve (candidate 013, `epic.md` Open Defects).
- CI/merge: the merge queue, `f1013f4`; CI green on `e5f21ed`; the whole-tree verify (1,284 tests) was taken on `471d854`, an
  earlier head, and reused for the final head by the lane's own statement.
- Sonar: `sonar_open_new_issues=n/a` (the plan's manifest has no `sonar-roundtrip` step; documents only).
- The landing is `complete: false` (`review_body_findings_total`, `review_body_findings_handled` missing): the ninth landing of the
  producer gap.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped — `154`
- [x] row `landing` stamped — `landings/PLAN-02.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-02-choices-and-tags-concept`
- [x] the three layer-3 leftovers placed under decision (ak): PLAN-05 d6, PLAN-19 d5, PLAN-20 d5 (below)
- [x] epic.md reconciled: queue annotations, the producer-gap defect (ninth recurrence), the review-policy conflict, the held lessons
- [x] the lessons: `-004` and `-006` promoted into this repository's store; `-005` folded into the second; the other ten are plan-marshall's
  or the owner's (below)
- [x] resume anchor updated; `queue-view.md` regenerated
- [x] the landing message archived, then `archive-plan --plan-id PLAN-02`

## Follow-Ups

Routing applied under the `default` plan profile and the operator's standing rule, decision (ak): only majors, false claims and
cannot-fail tests become deliverables, in an existing STAGED plan with a similar surface, never a plan per finding.

- **L3-1 (major)** → **PLAN-05**, deliverable 6 (surface: `rest-api.adoc` and the two mock files PLAN-05 already rewrites).
- **L3-2 (major)** → **PLAN-19**, deliverable 5 (surface: `rest-api.adoc` and the incident concept, both already in PLAN-19).
- **L3-3 (false citations: two rule numbers in four code comments, one definition, one source)** → **PLAN-20**, deliverable 5;
  PLAN-20 now holds 5 deliverables and is full.
- The design question of the review policy (one CodeRabbit review suffices, or `AGENTS.md` rule 6 stands with operator overrides as
  exceptions): the operator decides; `epic.md` Open Defects.
- Every minor and info above: this record only.
- Lessons: `plan-02-choices-and-tags-concept-004` and `-006` (project-local) were promoted; `-001`, `-002`, `-003`, `-007`, `-008`,
  `-009`, `-010`, `-011` and `-012` are plan-marshall components' (refused by `wrong_store`, held, not archived), with the six
  earlier ones for the operator's route; `-013` is the review-policy question above; `-005` (a repository-wide link constraint
  carried into every deliverable that touches an affected file) folded into the promoted `-006` lesson.
