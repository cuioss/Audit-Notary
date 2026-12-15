# Landing Analysis: PLAN-16 — SAMM tailoring concept: an installation leaves out business functions and security practices

epic: ui-extensibility
workstream: WS-03
pr: #171 (merged as `8a5e014e225dd02bc2d7b81b14cfddfcbdd345ba`, merge queue, 2026-12-15 12:06:08Z)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-15, message
> `plan-16-samm-tailoring-concept-014.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

6 files, +673 −38 (`git show --stat 8a5e014e`), all under `doc/`; the lane says 4 of 4 deliverables (the spec numbers five; the
fifth, the implementation order, is a list inside deliverable 1's concept section). The spec declared four files; the diff touches
two more (`doc/UseCases.adoc`, `doc/concepts/configurable-content.adoc`): `inbox landing-check` reports `expansion_detected`,
`added` 2, `missing` 0, base `origin/main` at `8a5e014e` (not stale). Both are explained: a new use case is indexed in
`UseCases.adoc` (UC-SAMM-8, milestone M4, the open points), and `configurable-content.adoc` had deferred the SAMM rules to "PLAN-16's"
in four places, each now an xref to `category-samm.adoc#_tailoring`.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The concept of tailoring | shipped-modified | `doc/concepts/category-samm.adoc` § Tailoring (`:98-263`): what can be left out, what leaving out means and does not mean, one tailoring per installation, per scope deferred, the view's content, per model version, the implementation order. **"Removing or marking off, the next write lists it again marked off" is not delivered**: the page says leaving a part out marks it off (`off: true`) and a file that lacks an entry is refused (`:181-186`), which is what Configurable Content already says (L1-1) |
| 2 The scoring rule and the assessment's record | shipped-as-specified | `doc/specification/category-samm.adoc` AUN-SAMM-5 (`:100-111`, rule (k), sources, maximum achievable), new AUN-SAMM-8 (`:169-187`, next free number), comparison and trend notice (`:110-111`, `:148-152`), provisional decisions (`:382-402`) |
| 3 The use cases | shipped-as-specified | `doc/use-cases/04-samm.adoc` UC-SAMM-8 (`:309-370`, actor, flow via UC-OPS-6, AUN-SAMM-5/8, AUN-CONF-5), effects as Variations, "No not-applicable answer" names tailoring (`:129-130`) |
| 4 The provisional requests | shipped-modified | `doc/specification/rest-api.adoc` rows for the tailoring read (`:654`) and save (`:666`), scope read, trend, compare, gaps, assessment header, `reports/samm-trend`; register points 172 to 178 (`:8838-8880`). The PUT row opens `SPECIFIED` "as far as AUN-CONF-5 fixes the duties" with method, path and body `PROVISIONAL` (`:676-678`): the register's mixed-status convention, not the all-`PROVISIONAL` reading of the spec |
| 5 The implementation order | shipped-as-specified | `doc/concepts/category-samm.adoc:248-263` |

Done-when: the AsciiDoc validation and link check are not shown by reading (the commit messages say the format check ran); the Sonar
clause cannot be measured for a documents-only change (CI skipped `build` and `sonar-build`): `unknown`, accepted by the operator twice.

## Three-Layer Analysis

- **Dispatch:** one read-only leaf per landing (`execution-context-level-3`, resolved on `orchestrator.analyze` from `plan.effort`) — reason: a documents-only landing of 673 added lines across six pages whose consistency with each other is the whole claim; the leaf read the merged tree by reading only, no build, no write. The orchestrator re-read at their `file:line`: the stale cross-reference (`category-samm.adoc` spec `:100-111`, `:303-306`), the removal rule (`category-samm.adoc` concept `:181-186`), the un-extended trend example (`rest-api.adoc:3037-3064`, no `maximum`, `tailoring` or `tailoringDiffers`), the "gains" prose (`rest-api.adoc:2638`, `:3077`), and the UC-SAMM-8 flow wording (`04-samm.adoc:335-337`). Not re-read, kept as unverified leads: the leaf's per-requirement and register line numbers, the arithmetic (2.00 and 2.80), the xref anchors, and every external-source particular.
- **Verdict:** layer 1 findings (2 minors, 1 info); layer 2 findings (1 major, 3 minors); layer 3 findings (5 minors, 4 not shown by reading).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The spec's premise that an administrator removes a part and "the next write lists it again, marked off" conflicts with `main`: removing an entry is refused, never read as off | checked | refutes | `doc/concepts/category-samm.adoc:181-186` (re-read); the landing sides with `main` |
| L1-2 | The spec's file list (four files) omits `UseCases.adoc` and `configurable-content.adoc`, which deliverables 1 and 3 need | checked | refutes | `inbox landing-check` surface delta: `added` 2 |
| L1-3 | The SAMM claims hold: the concept's "no not-applicable answer" (now `:82-87`), AUN-SAMM-5's formula (`specification:96-98`), rule (k) and the "low or even zero target score" quote against ADR-0007 `:240-248` | checked | confirms | the leaf's reading, not re-read |
| L1-4 | The counts (5 business functions, 15 practices, 2 streams, 90 questions) are in the concept (`:81-82`, table `:112-130`) and in `terms.adoc:229-237`; the 125 KB model file was not read by the leaf | not_shown_by_reading | none | — (the claim carries `corroborated`, set by `cleanup` from the model file) |

**Layer 1 verdict:** findings — 2 (L1-1, L1-2), 1 confirmed, 1 not shown by reading. No claim is re-persisted: the labelled claims already carry a settled verdict at `2bcc778` and the row is terminal.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `category-samm.adoc` (concept) § Tailoring | none (documents) | none; `UseCases.adoc`, `configurable-content.adoc` explained above | findings: the configuration example (L2-3) |
| 2 | `category-samm.adoc` (spec) | none | the stale cross-reference (L2-1) | findings |
| 3 | `04-samm.adoc` UC-SAMM-8 | none | none | clean |
| 4 | `rest-api.adoc` | none | the un-extended trend example (L2-2) | findings |
| 5 | concept `:248-263` | none | none | clean |

| Defect | File:line | Severity |
|--------|-----------|----------|
| L2-1 | `doc/specification/category-samm.adoc:305`: the configuration-table row `Part comparison of two released assessments` cites `<<AUN-SAMM-5>>, second point`; the landing inserted three bullets, the second point (`:100-102`) is now the left-out rule and the comparison is the fourth (`:107-108`) | **major** |
| L2-2 | `doc/specification/rest-api.adoc:3037-3064`: the example body of `GET /api/v1/reports/samm-trend` lacks `maximum`, `tailoring` and `tailoringDiffers`, which the row and the bullet at `:3077-3079` name | minor |
| L2-3 | `doc/concepts/configurable-content.adoc:401-431`: the SAMM example shows one flat `tailoring` list with no version key and no off marker, and pins one model version where the table at `:188` names two (the leaf's reading; not re-read) | minor |

**Layer 2 verdict:** findings — 3 (1 major, 2 minors).

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/use-cases/04-samm.adoc:335-337` | a reader of the flow step `[S] tailoring.apply open assessments ask and count only the parts in use` | reads as if a left-out part does not count; the rule (concept `:155`, AUN-SAMM-5 `:100-102`) is that it counts as not performed (0.0) | minor |
| L3-2 | `doc/specification/rest-api.adoc:8845-8880` and `:765-766` | a practice in use at release and left out later | point 176 judges a target by the current tailoring, the gaps row by the recorded one; the released gap list is unspecified for that case. Disclosed: the owner question 176/177 is open | minor |
| L3-3 | `doc/specification/rest-api.adoc:2893-2902` | a save that lists only a function id | the practices of a function that is off lose any own marker; the same point as owner question 172, disclosed | minor |
| L3-4 | `doc/specification/rest-api.adoc:2638`, `:3077`; `doc/specification/category-samm.adoc:152` | "gains", ", unchanged" | change-narrating prose against the operator's no-history rule of 2026-12-15; it follows the file's own idiom | minor |
| L3-5 | `doc/specification/category-samm.adoc:100-102`; `doc/concepts/category-samm.adoc:155-156` | "with a target of 0, in the business function and overall averages" | AUN-SAMM-5 averages scores, not targets; the intent is at `:133` | minor |

**Layer 3 not shown by reading:** the three external particulars — the 2023 post's 2.50-of-3.00 example, the benchmark data set excluding customised computations, the quotation "couldn't foresee a practical scenario" (concept `:165-171`, `:243`); the meaning of the owner decision letters (n), (r), (s), (ab) cited by the concept, which live in this ledger; that the AsciiDoc validation and the link check are clean. Each is an unverified lead (a Watch), not a finding.

**Layer 3 verdict:** findings — 5 minors; 4 points not shown by reading.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | every statement about an external product cites its source | deviates (a verify-point) | the SAMM statements cite their posts; three particulars are not confirmed from here |
| AGENTS.md | *Audit Notary* in prose, `audit-notary` in identifiers | conforms | no new `Audit-Notary` prose |
| `doc/concepts/terms.adoc` | the names of the kinds of content; none of the retired words | conforms | the added text uses tailoring, business function, security practice, stream, module setting |
| `doc/concepts/terms.adoc` | SAMM's own parts keep SAMM's names; *module* names only Audit Notary's modules | conforms | `modules/samm.yaml` is the only "module" |
| `rest-api.adoc` | every `/api/v1` request is a row marked `SPECIFIED` or `PROVISIONAL` | conforms | rows `:654`, `:666` and the amended rows; the example body gap is L2-2 |
| operator rule 2026-12-15 | documents carry no change history | deviates (mild) | L3-4 |
| AGENTS.md | functional pages say what the application does | conforms | the Tailoring section and UC-SAMM-8 state behaviour and defer the drawing to PLAN-17 |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| L1-1 (the spec's stale premise; the landing is right, the spec is archived) | minor | `doc/concepts/category-samm.adoc:181-186` |
| L1-2 (undeclared files, explained) | minor | `doc/UseCases.adoc:170-172` |
| L3-2 (recorded against current tailoring; the owner question 176/177 is open) | minor | `doc/specification/rest-api.adoc:765-766`, `:8845-8880` |
| L3-3 (off state of the practices of a function that is off; the owner question 172 is open) | minor | `doc/specification/rest-api.adoc:2893-2902` |
| L3-4's "gains" wording is a PLAN-22 instance (see Follow-Ups), not kept | minor | `doc/specification/rest-api.adoc:2638`, `:3077` |
| the table at `doc/concepts/category-samm.adoc:248-251` opens the Implementation Order with process prose ("The orchestrator cuts the implementation plans") on a page that says what the application does | info | `doc/concepts/category-samm.adoc:248-251` |
| a cosmetic uneven blank line in the list at `doc/specification/category-samm.adoc:280-286` | info | `doc/specification/category-samm.adoc:283-284` |

## Metrics and Anomalies

- Tokens: 14,280,896 (the lane's fact; no per-phase figure supplied).
- Duration: 13,448 s (3 h 44 min) of wall time.
- Anomalies: the quality gate ran the **whole tree** twice for a documents-only plan (about 33 and 40 minutes: the learned build timeout of 370 s killed the first typecheck; a vitest timeout under a host load of about 56 failed the second pass, green on rerun); the build-verdict tie refused a green `verify -Ppre-commit` gate row (`build_verdict_no_gate_arm`) and an extra whole-tree `verify` was run to record a readable row; the ci-verify executor's decision-log write returned `decision_log_error` on both heads; one long-poll logged the same wait-result line dozens of times (660 work-log entries). All of it is plan-marshall tooling and is held in the lessons below. `effort` is `unknown` and `landing-check` reads `complete: false` (`effort`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`): the lane's own contract, folded into the incomplete-landing record.

## Routing and Merge Behavior

- Review: CodeRabbit gave four inline findings (three of them the same defect — design text written in the present tense for behaviour that is not built — and one rights gap), all fixed in `f5bac70`; Sourcery approved. Re-read at the provider at 12:2x: `unresolved_review_threads` 0 (the landing says 0: **agrees**); `review-gate` reports `review_body_findings_total` 1 and `handled` 0 (the landing says `unknown` for both: the lane read neither, so there is no difference to classify; a "Triage dispositions" reply to the CodeRabbit review body is on the pull request, so the gate's single undisposed row (`unclassified-1`) may be that review body itself — **not re-verified**, because the disposition record is the run's progress file, which is not read here). CodeRabbit reviewed the merge head (review of 12:01:45Z), which is what rule 6 asked for on the day.
- CI/merge: 14 checks green (`ci checks status`, success); merge queue, no conflicts. The first push of the plan's two heads was accepted by the operator twice for the Sonar `undecidable` result.
- Sonar: the lane's `sonar_open_new_issues` is `unknown`; CI skipped `build` and `sonar-build` for the documents-only diff, so there is no analysis revision to read. The orchestrator did not measure Sonar at the pull request: `unknown`, not `0`.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped (171)
- [x] row `landing` stamped (`landings/PLAN-16.md`)
- [x] row `plan_marshall_plan_id` stamped (`plan-16-samm-tailoring-concept`)
- [x] epic.md narrative reconciled (queue annotations, Decisions, Watches)
- [x] the incomplete landing facts (`effort`, the review-body numbers, `sonar_open_new_issues`) recorded in the Decisions entry as the known case of plan-marshall lesson `2026-12-11-12-001`; no new defect
- [x] 13 candidate-lesson messages dispositioned and archived (1 promoted, 11 held for plan-marshall, 1 discarded)
- [x] PLAN-23 staged for L2-1 to L2-3, L3-1 and L3-5; PLAN-22 folded for L3-4
- [x] resume anchor updated, `queue-view.md` regenerated

## Follow-Ups

Routing applied under the epic's `default` plan profile (`standards/plan-profiles/default.md`) and decision (ak): a layer-1 or layer-2 finding names the page to correct; every follow-up is folded into a staged spec, staged, or recorded as a watch; minors and infos not placed stay here.

- L2-1 (major), L2-2, L2-3, L3-1, L3-5 → **PLAN-23** `samm-tailoring-leftovers`, STAGED (documents only, five files, two deliverables; every staged plan with room was FULL: PLAN-07, PLAN-17 and PLAN-21 are 8 of 8, PLAN-22 is the epic's final sweep). PLAN-22 now depends on PLAN-23.
- L3-4 (the "gains" and ", unchanged" prose) → **PLAN-22 deliverable 3**, folded: the three instances are named in its spec; expected surface unchanged (`doc/specification/` is already declared).
- L3-2 and L3-3 → the owner questions 172, 176 and 177 of the register (`rest-api.adoc:8838-8880`), already open and named in the landing message; no new item.
- The three external-source particulars and the decision-letter reading → a Watch (unverified leads).
- The lesson of the four review findings (design text about unbuilt behaviour says so; the right of a write request admits the reads it depends on) → promoted as `2026-12-15-12-001` and a check for PLAN-17, PLAN-21 and PLAN-22.
- Eleven plan-marshall tooling lessons (the whole-tree gate for documents, `parse_row_scope` and `-Ppre-commit` (a recurrence of `ui-extensibility-027`), `git-workflow commit`, `halt answer`, `ci_verify`'s decision-log write, the 180 s backgrounding, the Sonar prompt per head, the learned timeout, `architecture search --module`, `manage-findings list --limit`, the duplicated wait-result line) → held for the operator's route to plan-marshall's lessons-routing inbox.
