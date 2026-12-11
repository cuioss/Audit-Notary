# Landing Analysis: PLAN-09 — Every "add risk" link answers with a risk form, test first

epic: ui-extensibility
workstream: WS-06
pr: #141 (https://github.com/cuioss/Audit-Notary/pull/141), merge commit `dd2c0b307c8c17fb75bb6a862e79d1aa421183ed`

> The landing message (`plan-09-risk-draft-for-every-origin-010.md`) records `pr=#139`. That is the create-pr step's
> own record of the PR the operator closed so that a fresh one could be opened on the same branch. The merged pull
> request is #141, read at the provider (`pr queue-state`: `pr_state: merged`, `merge_commit_sha` `dd2c0b3`, merge-group
> run 48829459381 `completed` / `success`). The row is stamped `141`.

## Deliverable Fidelity vs Spec

Read at `dd2c0b3` by one read-only leaf; the orchestrator re-read the points marked below (git `show` at the named
line) before recording them. The merge is ONE squash commit, so the order of the red and green commits is not
visible from git (see Layer 2).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 Red: consistency test | shipped-as-specified | `RiskOriginsTest.java` walks every scenario and state, collects gap and threat origins, asks the draft request, fails on 404, 422 or no route (`:93-97`, `:146-154`, `:430-437`). That it fails at `9a4ceb5` is not shown by reading. |
| 2 Red: the path in a browser | shipped-as-specified | `isms-risks.spec.js` gap test (`:1161`, `organisation` `sm`) and threat test (`:1346`, identity-provider login-flow `T-01`) follow the add-risk link and expect the form. The prefill is checked only as a non-empty title. |
| 3 Green: the mock prepares the draft | shipped-as-specified | `Handler.RISK_DRAFT` (`Handler.java:56`), dispatch in `MockEngine.java:377`, keyless draft rows in workshop `:4322`, read-only `:4297`, degraded `:3519`, local `:2147`; keyed rows stay as overrides; read-only keeps its 403. New `RiskDraftTest`, `ProfilesTest:1435`, `ScenarioLoaderTest`. |
| 4 The same defect class elsewhere | shipped-as-specified | Six link classes are followed (`RiskOriginsTest:216-251`, `:303-356`, Javadoc `:70-88`); the Due links to incidents, ISMS documents and categories are counted and not followed. What the PR lists is not readable from here. |
| 5 Documentation | shipped-modified | `web-mock/README.adoc` and `testing.adoc` carry the handler and the consistency row. `rest-api.adoc` was rightly left alone (the row at `:1018` already states the outcomes). `testing.adoc:237` says "the plan that builds the request on the server" without naming a plan, and cites an internal "decision (ag) of PLAN-09". |
| 6 AsciiDoc renderer leftovers | shipped-as-specified | `AsciiDocPreviewTest:59,67` (ordered list, hostile escape), `RenderedFixturesTest:235,253` (n9 notes), `AsciiDocPreview.java:105` still escapes the whole source first, `list()` at `:178`; TS twin `renderList` at `scenarioFetch.ts:326`, tests at `scenarioFetch.test.ts:751`. The phone width: see Layer 1 and Layer 3. |

Declared surface against the realized footprint (23 files): **added, never declared** — `web-e2e/tests/mobile.spec.js`,
`degraded.json`, `local.json`, `first-login.json`, `RiskDraftTest.java`, `ScenarioLoaderTest.java`; every one is
explained by deliverables 3, 4 and 6 (the survey of deliverable 4 found the broken links in `degraded`, `local` and
`first-login`, which stopped execute for an operator scope decision). **Declared, untouched** — `empty.json` (it offers
no gaps or threats), `IsmsStatesTest.java`, `rest-api.adoc` (`[append]`, not needed). The spec is terminal and is
archived with this landing, so its declaration is not corrected; the one spec in the epic whose surface this widens is
PLAN-06's neighbourhood (the mock's scenario data), and no collision was observed (see Routing).

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, the `orchestrator.analyze`
surface), by reading, no build, no test run, no write. The orchestrator re-read the points recorded below at their
`file:line` at `dd2c0b3`: `RiskDraft.java:137-160`, `:238-262`, `:284-296`; `scenarioFetch.ts:555-566`, `:592-598`,
`:612-620`; `RenderedHtml.svelte:112-172`; `mobile.spec.js:2876-2920`; `testing.adoc:235-239`;
`RiskOriginsTest.java:93-97`, `:146-154`, `:196-214`, `:430-437`; `README.adoc:2290-2295`, `:2656-2663`. The remaining
`checked` rows the leaf returned (the confirming traces of Layer 2) are recorded as the leaf's reading and not
re-read one by one; the three-layer verdicts below rest on the re-read points.

- **Dispatch:** one read-only leaf per landing — reason: reading merged code is the depth the dispatch rule exists for, and this landing is 23 files and 2,308 added lines.
- **Verdict:** layer 1 findings (2 minor, both refuting a premise); layer 2 findings (3 minor); layer 3 findings (5 minor, no blocker, no major); a few points `not shown by reading`.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | The Objective "never 404 for an origin that exists" is stronger than the build: a practice of a released assessment that reaches its target, or of a draft assessment, has no gap row, so the handler answers `404`, not `409 ORIGIN_NOT_A_GAP` / `ORIGIN_NOT_RELEASED`; only keyed rows give those. The Done-when narrows it to offered origins, and the Javadoc and the README state the limit | checked | refutes | `RiskDraft.java:137-160` (re-read) |
| L1-2 | "A table keeps every column at least seven characters wide" cannot hold for five columns in a record narrower than 20 rem: the CSS lowers the floor to five characters there, and its own comment computes 299 px needed against 262 px available at 320 px | checked | refutes | `RenderedHtml.svelte:112-172` (re-read) |
| L1-3 | Premises hold: the origin pattern of `canonical-addresses.json:21`; 12 keyed rows and a static `422` in `workshop.json`; `ProfilesTest:1418-1419`; no draft request in `integration-tests/`; the HYPOTHESIS (14 transferable threats over the six models, not six) | checked | confirms | see the persisted verdicts below |

Persisted through `corpus set-verdict` (producer `ui-extensibility/analyze`, checked at `dd2c0b3`): claim 0
`corroborated`, claim 1 `unverifiable` (the 12 keyed rows are read; the "about 85" count was not re-measured), claim 2
`corroborated`, claim 3 `corroborated`, claim 4 `corroborated`. The two refutations above are premises of the Done-when,
not claim labels, so no verdict row exists for them.

**Layer 1 verdict:** findings — 2 (minor).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 to 4, 6 | as in the table above | the consistency test fails on a `404` or `422`; the browser tests fail on the not-found view; the ordered-list tests fail on a paragraph rendering | none: every undeclared file is explained | checked |
| 5 | `testing.adoc:237` | n/a | the integration test is not "named for the plan that builds it" (no plan named; an internal decision cited) | checked, minor |
| 6 (c) phone width | `mobile.spec.js:2876-2920` | the test runs at 320 px and asserts the narrowest cell at least 1.5 times the font size (about three characters) | the Done-when asks 390 px and seven characters; neither the viewport nor the bound is tested | checked, minor |
| narrative | the landing message says `pr=#139`; the merged PR is #141 | n/a | one squash commit: "committed red first" and "354 unanswered origins in 13 scenarios" cannot be verified from git | checked, minor |

**Layer 2 verdict:** findings — 3 (minor).

### Layer 3 — Correct

No blocker and no major. The defects are minors; per the `default` plan profile they stay in this record and are
reported to the operator in the same turn, never fixed inline.

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `web-mock/README.adoc:2656-2663` | the paragraph says an origin "that has no key is drafted from the answers, not answered `422 REQUIRED`" | misleading: a blank origin (`?origin=`) has no key either and answers `422 REQUIRED` (`README.adoc:2294` says so). This is the one CodeRabbit comment the lane left unaddressed; verified by reading | minor |
| L3-2 | `RiskOriginsTest.java:146-154`, `:196-214` | a scenario that no longer logs in, a state without a session, or a route with a `{template}` | the asserts are population-wide totals and these cases are only reported, never failed, so a regression in one scenario passes while another still drafts a gap and a threat | minor |
| L3-3 | `RiskDraft.java:154,244` against `scenarioFetch.ts:561,616` | `transferred = 5` or `risk = []` in a scenario | the Java handler treats only an object or a non-empty string as a risk; the TS twin also accepts arrays and any non-empty scalar: `409` in TS, a draft in Java. No scenario holds such data | minor |
| L3-4 | `RiskDraft.java:290` against `scenarioFetch.ts:596` | a gap row without `score` or `target` | Java prints `0` (`decimalValue`), TS prints an empty string: "scores 0" against "scores  for". No gap row lacks them | minor |
| L3-5 | `RenderedHtml.svelte:132` | the header "Reference" (9 characters) in a five-column table at 320 and 390 px | breaks as "Referenc/e": the floor keeps a short word whole, not a long one; this is the residual visual defect the lane reported | minor |

**Layer 3 not shown by reading:** `min-inline-size` on table cells — CSS 2.1 10.4 leaves `min-width` on table cells
undefined, so that browsers honour it is shown only by the 320 px measurement in `mobile.spec.js`, which was not run
from here. The red failures at `9a4ceb5` and `e5c4f14` are likewise not shown by reading.

**Layer 3 verdict:** findings — 5 (minor); not shown by reading — 2.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | Every source file carries the license header | conforms | `RiskDraft.java:1-9`, the new tests |
| CLAUDE.md | Null safety via JSpecify | conforms | `RiskDraft.draft` takes `@Nullable String origin` |
| AGENTS.md | Results instead of exceptions | conforms | `RiskDraft.Answer` carries status and body |
| AGENTS.md | Javadoc on every public type and method | conforms | `RiskDraft`, `Handler.RISK_DRAFT` |
| AGENTS.md | A comment on external behaviour cites its source | conforms | `AsciiDocPreview.java` (docs.asciidoctor.org), `MockEngine` `BLANK_CLASS` |
| AGENTS.md | A statement about an external product cites what it was checked against | deviates | `RenderedHtml.svelte:116-170` states measured pixel sizes (14 px, 60, 299, 262 px) with no source; the 320 px record is 262 px there and 288 px in `mobile.spec.js:2880` |
| AGENTS.md | No dependency added | conforms | no `pom.xml` or `package.json` in the diff |
| AGENTS.md | Documentation work loads the documentation skills | not_shown_by_reading | the loaded skills are not in the diff |
| `testing.adoc` | Tests first and tests that can fail | not_shown_by_reading | one squash commit; the test shapes can fail |
| AGENTS.md | At most 100 files per PR | conforms | 23 files |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 (L1-1) the Objective is stronger than the build for a practice with no gap row | minor | `RiskDraft.java:137-160` |
| M-2 (L1-2) the seven-character floor cannot hold below 20 rem | minor | `RenderedHtml.svelte:112-172` |
| M-3 (L2) `testing.adoc` names no plan for the server-side integration test | minor | `testing.adoc:237` |
| M-4 (L2) the phone-width test is at 320 px and 1.5 characters, not 390 px and seven | minor | `mobile.spec.js:2888,2917` |
| M-5 (L3-1) README paragraph misleading for a blank origin | minor | `web-mock/README.adoc:2656-2663` |
| M-6 (L3-2) the consistency test's non-vacuity is population-wide | minor | `RiskOriginsTest.java:146-154` |
| M-7 (L3-3, L3-4) Java and TS twins disagree on odd data | minor | `RiskDraft.java:154,244,290` |
| M-8 (L3-5) "Referenc/e" header break at 320 and 390 px | minor | `RenderedHtml.svelte:132` |

## Metrics and Anomalies

- Tokens: 25,674,600 across populations ("spans populations"): 5-execute 7,674,765, 6-finalize 14,233,873 (the finalize share is a floor: dispatched finalize steps left no usage before lessons-capture), 3-outline 1,926,237, 4-plan 1,374,589. The plan's 2.85M figure in the lessons counts the dispatched population only.
- Duration: 38h59m reported wall-clock (5-execute 20h3m, 6-finalize 17h32m); 28m26s worked.
- Anomalies: 5-execute re-entered; 9 execute envelopes, 6 of them verification hand-backs after the host moved a build to the background at 180 s; one dispatch-boundary row recorded twice; 1 operator build-verdict override (a mistyped npm call, exit 254, whose row could not be superseded); 1 unrecorded `review_completeness` traceback. Each is a filed lesson (`2026-12-11-17-002` to `-006`, and recurrences into `2026-12-06-19-010`, `2026-12-06-19-008`, `2026-12-11-07-002`).

## Routing and Merge Behavior

- Review: Sourcery and CodeRabbit raised 14 findings, fixed in TASK-13 to TASK-15. **CodeRabbit reviewed head `0a56b7d` and never the merged head `32da711`** (its check read "Review rate limited"; the guarded re-review refused with `review_on_record_done`). AGENTS.md step 6 asks for a review of the merged head; the operator waived it for this merge ("land and finalize"). The pre-merge barrier logged "clean" for `32da711` regardless (lesson `2026-12-11-07-002`, second recurrence). Provider re-read at 2026-12-11T17:5xZ with `review-gate --pr-number 141`: `unresolved_review_threads` 0 (the landing says 0: equal), `review_body_findings_total` 0 and `review_body_findings_handled` 0 against `unknown` in the landing (the lane records none); the handled count is not re-verified. Seven review threads exist, all resolved.
- CI/merge: all checks green on the merged head, merge queue (`step.branch-cleanup.merge_mechanism=merge_queue`), merge-group run 48829459381 `success`. No rebase conflict.
- Sonar: the landing's `sonar_open_new_issues` is 0; the read at PR 141 gives 0 open issues and the quality gate `OK` (coverage on new code 98.0, duplications 0.0). Corroborated.
- Cleanup: `cleanup_owed=false`. The sweeps (`-Pe2e-sweeps`) were left to CI after the merge, as the spec said; the result on `main` is read by the sweeps Watch.
- Collisions: none observed with PLAN-11 or PLAN-15 (disjoint surfaces).

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped `141`
- [x] row `landing` stamped `landings/PLAN-09.md`
- [x] row `plan_marshall_plan_id` stamped `plan-09-risk-draft-for-every-origin`
- [x] epic.md narrative reconciled (Decisions entry; Open Defects entry folded; Watches)
- [x] layer-1 verdicts persisted (claims 0 to 4)
- [x] resume anchor updated, `queue-view.md` regenerated

## Follow-Ups

Routed under the `default` plan profile (`standards/plan-profiles/default.md`, Handling leftovers): no layer-3 defect
is above minor, so nothing is staged; every follow-up stays in this record, folded into an existing staged spec only on
the operator's word.

- **M-5 (README paragraph)** and **M-8 (header break)** are the two the operator may want chased: M-5 is a one-sentence documentation fix in `web-mock/README.adoc`, which the staged PLAN-14 and PLAN-19 already declare; M-8 is in `RenderedHtml.svelte`, the renderer PLAN-19 previews through. Recorded as a Watch.
- **The sweeps on `main` after #141** — added to the existing sweeps Watch.
- **The landing producer gap** (review counts `unknown`) — folded into the existing Open Defect as its fourth recurrence.
- **The merged head was not reviewed by the required reviewer** — added to the review-bot-rule Watch.
- The lessons are filed (see the Decisions entry).
