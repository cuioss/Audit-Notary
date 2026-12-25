# Landing Analysis: PLAN-17 — The administration views

epic: ui-extensibility
workstream: WS-03
pr: #179 (https://github.com/cuioss/Audit-Notary/pull/179), merged through the merge queue as `b84b0570`

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commit, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The views (overview, module view with SAMM, category view, boundary, four SVG wireframes) | shipped-as-specified | `configurable-content.adoc:803-925` ("The Administration Views"), `doc/resources/diagrams/admin-*.svg` (four files, no script or external reference) — leaf reading |
| 2. Requirements and use cases | shipped-as-specified | AUN-WEB-13 (`web-app.adoc:897`), the address in the AUN-WEB-3 list, UC-OPS-6, UC-KND-5, UC-SAMM-8, `UseCases.adoc` rows — leaf reading |
| 3. The provisional requests | shipped-as-specified | four `PROVISIONAL` rows (`GET`/`PUT` `/content` and `/content/{element}`) and `element` on history and diff (`rest-api.adoc:1354-1403`) — leaf reading |
| 4. The implementation order | shipped-modified: the three plans are named, but item 4 bundles the frame and three kinds of module view in one line, so "grouped by size" is not drawn | `configurable-content.adoc:960-972` (re-read: item 3 "The overview of content", item 4 "The frame and the module views, staged by size") |
| 5. The use-case pages (interim writer rule, per-year question) | shipped-as-specified, and beyond (see L2-2) | interim text replaced (`09-categories.adoc:23-27`, `10-operations.adoc:293-299`); the per-year point is gone from `06-incidents.adoc`, `10-operations.adoc`, `UseCases.adoc` — leaf reading |
| 6. The label of the category switch and the label-coverage test | shipped-as-specified, plus nine `rail.*` keys the new test forces | `SchemaForm.test.ts:673-690`, `messages_en.properties` and `messages_de.properties` (same ten keys) — leaf reading; the test result is not shown by reading |
| 7. What PLAN-03 left standing (eight items) | shipped-modified: items (1), (2), (3), (5) trace; item (7) and (8) are partly met (L2-3, L2-4); (4) is not shown by reading | `configuration.adoc:388-399`; `rest-api.adoc` editor shape; `cc:230,235`; `adr/0009…:43` |
| 8. One rule for `content-language` | shipped-as-specified | static list `en`/`de`, same with SAMM on and off; `configuration.adoc:141-150`; Implementation Order item 1 carries the refusal and the migration; the two "not built yet" sentences name that plan — leaf reading |

Surface delta (`inbox landing-check`): `unmeasured` (the landing supplied neither a declared nor a realized surface). The leaf counted
62 files in the merge diff against 25 declared entries.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (by reading, no build, no test run, no write), and the
orchestrator re-read the points recorded here as re-read at the merge commit `b84b0570`: the Validation paragraph and the
switch rule (`configuration.adoc:160-166`, `:388-399`), the help text and lede (`messages_en.properties:2234` and `:2344`,
`messages_de.properties:2343`), `rest-api.adoc:5906-5909`, the schema enum and the applied value of the mock
(`admin-configuration.json:200-222` and `:388-404`), the incident additions (`rest-api.adoc:4443`, `:4793`, `:8125`, `:8218`, `:8265`), the
two attribution cells (`configurable-content.adoc:230,235`), `adr/0009…:43`, `rest-api.adoc:4001-4005`, the assertion at
`ConfigurationAdminTest.java:314`, and the Implementation Order items at `configurable-content.adoc:960-972`. The leaf's
other points (the xref resolution, the SVG scan, the German/English key parity, the AUN-WEB-13 uniqueness, the content of
`web-app.adoc`) are its reading and were **not re-read** here. Build, test, AsciiDoc validation, Sonar and the CodeRabbit
history are not shown by reading.

- **Dispatch:** one read-only leaf per landing — reason: the landing reaches 62 files over pages, four SVGs, the mock and web-app tests, and the depth is reading merged code.
- **Verdict:** layer 1 findings (1 major, 1 minor, 1 info); layer 2 findings (1 major, eight minors); layer 3 findings (1 major, five minors); build, test and validation not shown by reading.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 (minor) | The plan is "documents only", yet deliverable 6 is code and a test, and "add no other text" collides with the all-properties test, which forces labels for `rail.*` (needed once deliverable 7(2) puts `rail` in the editor shape) | checked | refutes | spec `## Standing Constraints`, deliverables 6 and 7(2); the operator widened the scope during the run |
| L1-2 (major) | Premise of deliverable 7(1): other pages already promise the refusal of a missing `categories` entry. On main the opposite is stated: "a category that is not listed is off" in the help text and lede, and `enabled: false` "when the configuration does not list it" | checked | refutes | `messages_en.properties:2234,2344`, `messages_de.properties:2343`, `rest-api.adoc:5908` (all re-read at the merge commit) |
| L1-3 (info) | Deliverable 8 is consistent with deliverable 1 and with main (static `en`/`de`; a missing variant falls back to the official original) | checked | confirms | `configuration.adoc:141`; leaf reading, not re-read |

**Layer 1 verdict:** findings — 3 (1 major, 1 minor, 1 info). Both premise defects are named in the leaf's reading of the spec; the spec is archived with the row, so no `## Expected Surface` correction is made. The layer-1 claims name no claim of a corpus spec's `## Claim Labels`, so no `corpus set-verdict` call is made.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `configurable-content.adoc:803-925`, four SVGs | none (documentation) | none | checked |
| 2 | `web-app.adoc:897`, `10-operations.adoc`, `09-categories.adoc`, `04-samm.adoc`, `UseCases.adoc` | none (documentation) | none | checked |
| 3 | `rest-api.adoc:1354-1403` | the mock answers history, diff and two PUT states; `GET /content` and `GET /content/{element}` are not served | the landing's own known gaps are borne out | checked |
| 4 | `configurable-content.adoc:960-972` | none | item 4 bundles four plans in one line (L2-5, minor) | checked |
| 5 | see Fidelity | none | the incident request contract was rewritten beyond the deliverable (L2-2, major) | checked |
| 6 | `SchemaForm.test.ts:673-690`, both message files | `SchemaForm.test.ts` (fails on a missing key) | it reads the mock's copy of the schema and checks key presence only (L2-6, minor); nine `rail.*` keys and the `content-language.help` rewrite are beyond "no other text" (L2-7, minor) | checked |
| 7 | `configuration.adoc:380-399` and others | none (documentation) | two attribution cells remain (L2-3, minor); ADR-0009:43 keeps "has since" (L2-4, minor) | checked (items 1, 2, 3, 5) / not_shown_by_reading (item 4's judgement record in the PR) |
| 8 | `configurable-content.adoc:956`, `configuration.adoc:412-415`, `category-samm.adoc:214-217` | none (documentation) | none | checked |

- **L2-2 (major)** — The incident contract of `rest-api.adoc` was rewritten far beyond deliverable 5 ("say how the rollover answers it or stop listing it"): a `year` member on `POST /documents/{repository}` and a `READ_ONLY` `year` in the part `data` (`rest-api.adoc:4443` names decision point 51, `:8125`, `:8218`, `:8265`), a reworked `OUT_OF_YEAR` rule (`:4793`) and `repository`/`retentionEnd` per year, with related edits in `category-incident-reports.adoc` (specification and concept). No deliverable explains it and the landing narrative does not list it among its widenings; the narrative's own known gaps (the web app and the mock do not follow the incident-list `repository` member or the year row values) show the contract moved without the mock. Re-read: the additions exist at the lines named; whether each is explained by an operator decision during the run is not shown by reading.
- **L2-3 (minor)** — Deliverable 7(8) is partly met: the sentence and the SVG claim are dropped, but two table cells of `configurable-content.adoc` still record the answer and its date: `:230` ("AUN-IR-1, the table of value sets (the owner, 2026-12-14)") and `:235` ("AUN-IR-1 (the owner, 2026-12-14)"). Re-read.
- **L2-4 (minor)** — Deliverable 7(7) leaves one change-history phrase in a living record: `adr/0009-Content_elements_are_modules_or_document_categories.adoc:43` ("ADR-0007 has since drawn the line"). Re-read.
- **L2-5 (minor)** — Item 4 of the Implementation Order bundles the frame, the generic module view and SAMM's view in one list item (leaf reading; the item's first words re-read at `:970-972`).
- **L2-6 (minor)** — The label-coverage test walks the mock's schema (`config-admin`), not a schema of the specification, and checks key presence, not that the generated row shows the label (leaf reading).
- **L2-7 (minor)** — Beyond the `off` key, the diff adds nine `rail.*` keys and rewrites the `content-language.help` text in both languages (the latter is deliverable 8) (leaf reading).
- **L2-8 (minor)** — Files no deliverable names: the mock routes `history?element=` and `diff?…&element=`, two PUT states, 16 `admin-configuration*.json` data files and four Java tests, `configuration.test.ts`, `web-e2e` `configuration.spec.js`, `helpers/configuration.js`, `theme-readability.spec.js` and a comment in `SchemaForm.svelte`. They are the mock-first answers for the `PROVISIONAL` rows, and the operator's widening is their warrant (leaf reading).
- **L2-9 (minor)** — `ConfigurationAdminTest.TheSaveOfAView` reads `rest-api.adoc` and asserts on literal prose between two headings; any rewording of that register breaks it, and it guards documentation prose rather than the mock (leaf reading).
- **L2-10 (minor)** — `rest-api.adoc:4001-4005` still says "the member goes (open, xref …#_open_questions)"; the leaf reports that the named page lists no per-year question (the sentence re-read; the page's Open Questions not re-read).

**Layer 2 verdict:** findings — 1 major, 8 minors.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `configuration.adoc:162-165,391` against `messages_en.properties:2234,2344`, `messages_de.properties:2343`, `rest-api.adoc:5908` | the new Validation rule: a document category under `categories/` with no entry in `categories` is refused | the generated editor's help text and lede still say "A category that is not listed is off", and the list request says `enabled: false` for an unlisted category; the mock's own applied value lists five categories while its schema enum offers seven (`meeting-minutes`, `supplier-assessment` unlisted), so its configuration would fail the rule the page specifies | **major** — re-read at the merge commit |
| L3-2 | `ConfigurationAdminTest.java:314` | the schema's `content-language` enum | asserts equality with `SammModelVariantsTest.modelLanguages()`, which contradicts the static list of deliverable 8; it passes only while the variants happen to be `en` and `de` | minor (the line re-read; the contradiction with `rest-api.adoc:6228` is the leaf's reading) |
| L3-3 | `rest-api.adoc:6228` against `web-app.adoc:932` | `GET`/`PUT /api/v1/admin/configuration` | both still carry `categories` and `rail` in `value` and `schema`, while the page says `/settings/configuration` "must no longer hold the switches or the rail"; neither says whether the request still accepts changes to those sections, so a second writer of the switches stays possible | minor (leaf reading) |
| L3-4 | `configuration.adoc:814-830`, `web-app.adoc:913-927`, `configurable-content.adoc` "The Same Save", `rest-api.adoc:6734-6780` | the head-and-status overtaken rule (`baseStatus`, `SUPERSEDED`, `HEAD_NOT_APPLIED`) | restated at length in five places; the functional pages carry the request protocol against the rule that technology stays out of functional pages; the copies will drift | minor (leaf reading) |
| L3-5 | `rest-api.adoc:6781` | the anchor `[#_empty_installation]` was deleted | the heading still reads "The Empty Installation"; no xref targets the old id, but the new Java test keys on the heading text | minor (leaf reading) |
| L3-6 | `category-admin.json:889` | the rights path `administer-categories` alone | the scoped `history?element=` and `diff` reads that `rest-api.adoc:1331-1336` allows for that right are served only in `config-admin`, where `requires` is `administer-configuration`; the mock cannot exercise the category administrator's reads | minor (leaf reading) |
| L3-7 | `configuration.adoc:146` | the link text "Category SAMM, Language Variants" targets `#_language_variants`, whose heading is "Language of the Model" | the anchor resolves, the visible text does not match | info (leaf reading) |

**Layer 3 not shown by reading:** the AsciiDoc validation and link check, the web-app, mock and end-to-end test results, and the Sonar open-finding read at the head (`3ec3ea5b`) are runs.

**Layer 3 verdict:** findings — 1 major, 5 minors, 1 info; not shown by reading — 3.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | Every statement about an external product, standard or law cites its source | conforms | the SVG claim was dropped; the added statements are about the application (leaf reading) |
| AGENTS.md | Documentation is AsciiDoc; xrefs resolve | conforms | every added xref and `<<>>` resolves by the leaf's anchor check; the validator run is not shown |
| `terms.adoc` | No retired word | conforms | none in the added lines; ADR-0009 now says "modules" (leaf reading) |
| AGENTS.md | Every `/api/v1` request is a `rest-api.adoc` row marked `SPECIFIED` or `PROVISIONAL`, added before the screen or mock | conforms | the four rows and the incident members are `PROVISIONAL`; the mock serves history, diff and two PUT states; no screen yet |
| AGENTS.md | ADRs are living documents with no change history | **deviates** | `adr/0009…:43` "has since drawn" (re-read); the "Corrected" paragraph of ADR-0007 is removed and the Done-when grep is clean |
| AGENTS.md | Functional pages say what the application does; technology goes to `application-architecture.adoc` | **deviates** | AUN-WEB-13 and `configuration.adoc:814` carry the `baseStatus`/`SUPERSEDED`/`HEAD_NOT_APPLIED` protocol, duplicated from `rest-api.adoc:6734` (leaf reading) |
| AGENTS.md | Naming and AUN identifiers | conforms | AUN-WEB-13 is new and defined once |
| CLAUDE.md | An SVG carries no script | conforms | the four files carry no script, href, image or foreignObject (leaf reading) |
| AGENTS.md | Javadoc on public types and methods; license header on every source file | not_shown_by_reading | the changed Java is test code with Javadoc; new SVG and JSON files carry no header and the requirement for them was not shown |
| AGENTS.md | Build and test only through Maven and JUnit; tests can fail | conforms (reading) | `SchemaForm.test.ts` fails on a missing key; no run in this analysis |
| AGENTS.md | At most 100 files per PR; mock and requests first, then screens | conforms | 62 files; no screen was added |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 (not "documents only"; label test vs "no other text") | minor | spec `## Standing Constraints` |
| L2-3 (two attribution cells remain) | minor | `configurable-content.adoc:230,235` |
| L2-4 (ADR-0009 "has since") | minor | `adr/0009…:43` |
| L2-5 (item 4 bundles four plans) | minor | `configurable-content.adoc:970-972` |
| L2-6, L2-7, L2-8, L2-9, L2-10 | minor | see Layer 2 |
| L3-2 (stale mock assertion on `content-language`) | minor | `ConfigurationAdminTest.java:314` |
| L3-3 (`categories`/`rail` boundary in the PUT request) | minor | `rest-api.adoc:6228` |
| L3-4 (the overtaken-save rule in five places) | minor | `configuration.adoc:814-830` |
| L3-5 (a deleted anchor) | minor | `rest-api.adoc:6781` |
| L3-6 (no mock for the category administrator's reads) | minor | `category-admin.json:889` |
| L1-3, L3-7 | info | see above |

## Metrics and Anomalies

- Tokens: 54,280,070 (a plan-wide figure; the dispatch-boundary total of the retrospective, 679,799, is a floor).
- Duration: 136,597 s of wall time (about 37.9 h); the finalize triage loop-back budget was spent five of five, with two operator grants.
- Runtime: `claude`, model `claude-sonnet-5-5`, effort `medium`, plugin and executor version `0.1.2266`.
- Anomalies: `sonar_open_new_issues` is `unknown` (the roundtrip step confirmed 0 new-code issues at the head and counts no hotspots), so `landing-check` reads `complete: false` with `missing_keys: sonar_open_new_issues`; CodeRabbit had paused and did not review the final head `3ec3ea5b`, so the merged head was not reviewed (its participation rests on earlier heads); the PR body was not refreshed for TASK-14 to TASK-25; the realized footprint is 62 files against 25 declared (operator decision).
- The twelve candidate lessons of the plan record: an API weekly rate limit ended one dispatch with no `harness_cancellation` row, two leaves closed a task before resolving the gate tier, and one leaf left a build-server wait in the background (see Follow-Ups).

## Routing and Merge Behavior

- Review: `runbook_lane review-gate --pr-number 179` re-read in this analysis: `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0` (complete), `merge_allowed: true` — equal to the landing's three numbers, no difference to classify.
- CI/merge: merged through the merge queue as `b84b0570` (`ci pr queue-state`: `pr_state: merged`, merge-group run `50606021588` completed `success`).
- Halt-answer provenance: none recorded.
- Sonar: the landing reports `sonar_open_new_issues=unknown`; the Sonar MCP server failed to connect in this session, so no figure is re-verified here.
- Collisions: none observed; no rebase conflict is reported.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-17 --status shipped`
- [x] row `pr` stamped — `#179`
- [x] row `landing` stamped — `landings/PLAN-17.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-17-administration-views`
- [x] epic.md narrative reconciled (the watches PLAN-17 closed or moved, one Open Defect, two Watches, one Decision)
- [x] resume anchor updated in `resume_anchor.md`
- [x] `queue-view.md` regenerated

## Follow-Ups

Routing applied: the `default` plan profile (`standards/plan-profiles/default.md`, **Handling leftovers**): the layer-3 defect is reported
to the operator in the turn it is recorded and is not fixed inline; minors and infos stay here; no follow-up becomes a spec without the operator's word.

- **L3-1 (major), the missing-entry rule contradicts the editor's help text, the list request and the mock** — recorded as an Open Defect in `epic.md` and reported to the operator. Its natural owners, when the operator wants a spec: the implementation plan of the configuration format (the Validation paragraph is its contract) or a small documents-and-labels fix plan; not staged.
- **L2-2 (major), the incident contract rewrite beyond deliverable 5** — recorded as a Watch; the mock and the web app follow it with the incident implementation plans, and the landing's own known gaps (`baseStatus`, the incident list's `repository`, the year row values, `HEAD_NOT_APPLIED`, `OVERTAKEN`) are the same family.
- **L2-3 and L2-4, the residual change-history phrases** — recorded in the Watch "Owner checks owed from PLAN-03" (updated); the natural neighbour is PLAN-22 (no change history in any document), folding waits for the operator's word.
- **The twelve candidate lessons of the plan** (inbox `plan-17-administration-views-001` to `-012`) — held for the operator's word, as PLAN-24's were before they were routed: `-001` to `-004` are specification-work lessons that may be project or plan-marshall lessons, `-005` to `-012` are plan-marshall's (`wrong_store` for `manage-lessons add` here; `-008` is an unexamined script-failure list).
