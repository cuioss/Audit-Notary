# Landing Analysis: PLAN-24 — Incident report leftovers

epic: ui-extensibility
workstream: WS-08
pr: #178 (https://github.com/cuioss/Audit-Notary/pull/178), merged through the merge queue as `87378267`

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commit, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The rule is complete in the specification and the concept | shipped-modified: the act, the open points, the concept and the WCAG limit are in; the raw-value list lacks the names of recipients | `category-incident-reports.adoc:24-40` (act named, three questions to the owner, list); `rest-api.adoc:7996` (anchor `_incident_report_language`); concept `:189` and `visual-design.adoc:528-531` cite WCAG 2.2 SC 3.1.2 |
| 2. The design skill says what the preview does | shipped-as-specified | `SKILL.md` sections 2 and 4; a search for `English` at `87378267` leaves only unrelated hits (`:425`, `:515`) |
| 3. The mock and its test follow the rule | shipped-as-specified, plus the web-app twin the spec text names | `RiskDraft.java:166-176` reads the language of the model answer; `RiskDraftTest` states both languages; `IncidentReportLanguagesTest` derives the count and compares `status` and `requires`, with two negative controls; `scenarioFetch.ts` and its test mirror the Java handler |
| 4. The verification PLAN-19 left open | shipped (verification); no artifact in the diff | the lane reports 18 captures, 8 sheet tests failing at `c39b7c6d` and 96 of 96 passing at the head; none of that is in the merge diff, so it is not shown by reading |

Surface delta (`inbox landing-check`, state `expansion_detected`): added, never declared — `web-app/src/lib/test/scenarioFetch.ts`
and `scenarioFetch.test.ts`; declared and untouched — `AsciiDocView.svelte`, `ReportPreview.svelte` and `sheet.test.ts`.

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (by reading, no build, no test run, no write), and the
orchestrator re-read the points recorded here as `checked` at the merge commit: the raw-value list
(`category-incident-reports.adoc:33-40`), the recipient names in the fixtures (`Supervisory authority` in
`incident-card-data-report.json`, `incident-lost-laptop-report.json` and `admin-category-incident-reports.json`), `RiskDraft.java:166-176`, the keyed route
(`workshop.json:4369`, `isms-draft-gap-sm.json`) and the README row (`web-mock/README.adoc:2229`). The two Java and
TypeScript compile and test results are not shown by reading.

- **Dispatch:** one read-only leaf per landing — reason: the landing reaches the mock, the web-app twin and four pages, and the depth is reading merged code.
- **Verdict:** layer 1 findings (3 info); layer 2 findings (1 minor); layer 3 findings (1 minor); the build, the test run and the documentation validation are not shown by reading.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | "With state `content-language-de` the risk prefill is German" holds for handler-built drafts only; three keyed routes answer fixed English files in every state | checked | refutes | `workshop.json:4369` (payments `#sm`), threat origins `T-02`, `T-09` |
| L1-2 | The Expected Surface omits `scenarioFetch.ts` and `scenarioFetch.test.ts`, which deliverable 3's body names | checked | refutes | spec `## Expected Surface` against `## Deliverables` 3 |
| L1-3 | The Expected Surface lists `ReportPreview.svelte`, `AsciiDocView.svelte` and `sheet.test.ts`, which already carried the report language at `0c100d1f` | checked | refutes | `ReportPreview.svelte:81-88`, `sheet.test.ts:1059-1165` |
| — | The fixtures show more raw values than the list (protection levels, `service:<id>`, `isms-register:risk/R-004`) | checked | confirms | `web-mock/.../scenarios/data/incident-*-report.json` |
| — | The sanitizer strips an inner `lang` | checked | confirms | `web-app/src/lib/forms/sanitize.ts:134,173-191` |

**Layer 1 verdict:** findings — 3 (info). The spec contradicts itself on the surface of deliverable 3 and states a Done-when its keyed routes cannot meet.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `category-incident-reports.adoc:24-40`, concept `:189` | none (documentation) | the list leaves out the names of recipients (L2-1, minor) | checked |
| 2 | `SKILL.md` sections 2 and 4 | none (documentation) | none | checked |
| 3 | `RiskDraft.java:166-176`, `scenarioFetch.ts` | `RiskDraftTest`, `scenarioFetch.test.ts`, `IncidentReportLanguagesTest` (`shouldFindAChangedBaseRequires`, `shouldFindABaseReportWithoutATwin`) | the base-to-German check covers only reports named by top-level routes of `workshop` | checked |
| 4 | — | `sheet.test.ts` run, not changed | the lane's figures are not in the diff | not_shown_by_reading |

L2-1 (minor): deliverable 1 asks the list to include the names of recipients, and the Done-when says the list matches the
fixtures. The merged list (`category-incident-reports.adoc:33-40`) names state, severity, risk to persons, kinds, channels,
root-cause categories, protection levels and references; the fixtures show recipient names untranslated
(`Supervisory authority`, `Affected subscribers`, `Joint reporting office BSI and BBK`).

**Layer 2 verdict:** findings — 1 (minor).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `workshop.json:4369` | `GET /api/v1/isms/risks/draft?origin=samm-assessments:assessment/payments-2026-q2#sm` (and `T-02`, `T-09`) in state `content-language-de` | answers the fixed English prefill; the best-known drafts of the mock stay English in the German state | minor — documented by the README row (`:2229`: a keyed route answers its fixed file whatever the language), so a documented limit |

**Layer 3 not shown by reading:** L3-2 — `RiskDraft.java:166` compiles, the German `für` is encoded correctly in the Java source and `RiskDraftTest` passes; the null handling (`orElseGet(missingNode)`, `number(value, german)`) reads sound.

**Layer 3 verdict:** findings — 1 (minor); not shown by reading — 1.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | Every statement about an external standard cites its source | conforms | WCAG 2.2 SC 3.1.2 with `https://www.w3.org/TR/WCAG22/#language-of-parts` (that the page was read is not shown) |
| AGENTS.md | Documentation states the current design, no change history | conforms | the added text states present behaviour |
| AGENTS.md | Naming and the terms of `terms.adoc` | conforms | no retired word in the added text |
| AGENTS.md | Every `/api/v1` request is a row of `rest-api.adoc` | conforms | the rows exist; the diff amends prose and appends the open points |
| AGENTS.md | License header; `inceptionYear` | conforms | `IncidentReportLanguagesTest.java:1-9`; no new file |
| AGENTS.md | Javadoc on public types and methods; tests that can fail | conforms | negative controls in `IncidentReportLanguagesTest` |
| CLAUDE.md | No dependency, no `.github/project.yml` | conforms | the diff touches no pom and no `.github` file |
| AGENTS.md | Documentation skills load; AsciiDoc validation reports no new finding | not_shown_by_reading | anchors and xrefs are consistent; the validation run is not in the diff |
| AGENTS.md | Build and test only through Maven and JUnit | not_shown_by_reading | no run is made in this analysis |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 (the Done-when reaches handler-built drafts only) | info | `workshop.json:4369` |
| L1-2 (surface omits the twin) | info | spec `## Expected Surface` |
| L1-3 (three declared files untouched) | info | `ReportPreview.svelte:81-88` |
| L2-1 (recipient names missing from the raw-value list) | minor | `category-incident-reports.adoc:33-40` |
| L3-1 (keyed routes stay English; documented) | minor | `workshop.json:4369` |
| M-1 (`rest-api.adoc:7975` still says "decided: the content language recorded with the incident" next to the new open points; not contradicted) | info | `rest-api.adoc:7975` |

## Metrics and Anomalies

- Tokens: 22,328,655 over two measured sessions (`mixed`, a plan-wide figure).
- Duration: 61,264 s of wall time (about 17 h), including one Sonar loop-back to 5-execute (loop-back 1/3).
- Anomalies: `effort` is `unknown` (the runtime stamp carries none; `refresh-runtime-stamp` answered `model_unknown`), so `landing-check` reads `complete: false` with `missing_keys: effort`; `pre_merge_gate merge` rejected `--conflict-merge-route` (one retry); `verdict_currency` rejected a trailing `--plan-id`; the retrospective's session capture inside a leaf stored the leaf's own session as a second root; three of eight finalize dispatches of the second pass wrote no dispatch-boundary row; deliverable 4 was graded `partial` by the retrospective because two files declared write-replace were conditional.

## Routing and Merge Behavior

- Review: `runbook_lane review-gate --pr-number 178` re-read in this analysis: `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0` (complete), `merge_allowed: true` — equal to the landing's three numbers, no difference to classify.
- CI/merge: merged through the merge queue as `87378267` (`ci pr queue-state`: `pr_state: merged`, merge-group run `50495386556` completed `success`).
- Halt-answer provenance: none recorded.
- Sonar: the landing reports `sonar_open_new_issues=0`; the Sonar MCP server failed to connect in this session, so the figure is **not re-verified** here.
- Collisions: none observed; no rebase conflict is reported.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-24 --status shipped`
- [x] row `pr` stamped — `#178`
- [x] row `landing` stamped — `landings/PLAN-24.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-24-incident-report-leftovers`
- [x] epic.md narrative reconciled (PLAN-19's open verification closed, two Watches added)
- [x] resume anchor updated in `resume_anchor.md`
- [x] `queue-view.md` regenerated

## Follow-Ups

Routing applied: the `default` plan profile (`standards/plan-profiles/default.md`, **Handling leftovers**): no layer-3 defect of
severity above minor, minors and infos stay here, no follow-up becomes a spec without the operator's word.

- **L2-1, the names of recipients** — recorded as a Watch in `epic.md`; the natural neighbour is PLAN-06 (it changes the same raw-value list when the module's value labels land). Folding it into PLAN-06 waits for the operator's word.
- **Critique findings F1 and F2 of deliverable 4** — named open for the owner in the pull request; recorded as a Watch (their text is in the PR body, not in the merge diff).
- **The 10 candidate lessons of the plan** (inbox `plan-24-incident-report-leftovers-001` to `-010`) — held for the operator's word, as the PLAN-19 six are: eight are plan-marshall's (`wrong_store` for `manage-lessons add` here); `-001` and `-002` may be project facts (the twins `RiskDraft` / `scenarioFetch`; the architecture inventory omits `.svelte` files and the message catalogue).
