# Landing Analysis: PLAN-14 — The SAMM model in German as well as English, shown in the installation's content language; no other mixed texts

epic: ui-extensibility
workstream: WS-08
pr: #155 (merged as `474f628ac6fed8b04cce25588688a104621865f9`, merge queue)

> Landing record for one shipped plan. Written by the `analyze` verb (inbox scan of 2026-12-14, message
> `plan-14-samm-model-in-german-018.md`). The lane's landing message is a lead, not a fact.

## Deliverable Fidelity vs Spec

85 files, +3,826 −119 (`git show --stat 474f628`; the pull-request limit is 100 files). The lane reports 6 of 6 deliverables and
the spec carries five numbered deliverables plus a sixth added by `cleanup`; the 85-file figure matches the diff. No Java main code
changed (`web-mock` test and fixture code, the web app, and documents only).

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1 The content language and the model request | shipped-modified: the key, its schema, the REST row (`PROVISIONAL`, a `language` member), the mock fixtures and the app's read exist; **the refusal of a language with no variant is not built** | `configuration.adoc:277-278` says so itself ("The rule on `content-language` is not built yet"); the Done-when clause "a language without a model variant is refused" is therefore not met (L2-1) |
| 2 The German model | shipped-as-specified | `samm-model-v2.2.0.de.json` (2,039 lines) and its `NOTICE` (CC BY-SA 4.0); the leaf counted 110 ids, 450 texts, 90 questions and 15 practices equal in structure to the English file (leaf reading, not re-read) |
| 3 A structural check of the variants | shipped-as-specified | `SammModelVariantsTest.java` (435 lines): same ids and order, non-empty texts, no untranslated text except a named term list; the leaf read refusal tests for each case |
| 4 The sweep for other mixed texts | shipped-as-specified, carried by the pull-request body | the Due list (`due-workshop-lifecycle-de.json`) and the `lang` marking in the SAMM views; the sweep table and the screenshots live in the PR body and were not read (not shown by reading) |
| 5 Documentation | shipped-as-specified | `category-samm.adoc` (language variants, structural rule, marking), `configuration.adoc`, `rest-api.adoc`; no concept page changed (see L2-6) |
| 6 (added by cleanup) | not read as a separate row | the lane's six of six |

Done-when, clause by clause: the German-and-English lens clause, the structural-check clause and the key clause are true of the merged
files by the reading above, **except** the refusal (L2-1); the "app's content-language tests fail at the base" clause holds only for the
tests that use the new APIs (L2-5); the browser sweep's table and the four-combination screenshots are **not shown by reading**; the
Sonar clause is `n/a` (the lane's value).

## Three-Layer Analysis

Read by **one read-only leaf** (`execution-context-level-3`, the `orchestrator.analyze` surface; it loaded
`standards/three-layer-analysis.md`) and by the orchestrator, who re-read the points marked *re-read* at `474f628` before
recording them; the other points are the leaf's and stand as leads. By reading: no build, no test run, no validator. The pull-request
body, the CodeRabbit text and the lane's review threads are third-party text and were not read.

- **Dispatch:** one read-only leaf per landing — reason: the depth rule (85 files, a 2,039-line new data file, a cache and a
  generation mechanism across six views). The leaf reported 54 tool uses and wrote nothing.
- **Verdict:** layer 1 findings (two majors, re-read); layer 2 findings (one major, re-read, and minors); layer 3 findings (minors only;
  no blocker).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L1-1 (major, *re-read*) | The spec contradicts itself: deliverable 1 says the migration and "the configuration-format plan cut from PLAN-03" build the validation, and the same deliverable and the Done-when demand "checked by the validation (a language no pinned model version has a variant in is refused)" | checked | confirms | `PLAN-14` spec lines 56-61 and 153-154 |
| L1-2 (major, *re-read*) | The premise "no longer re-reads it when the user changes the interface language" was vacuous: at the base `loadModel` kept a map keyed by the version alone and never read the locale | checked | refutes | `474f628^1:web-app/src/lib/samm/store.ts:14-21` |
| L1-3 (minor) | "shown and edited on the configuration page": the form is generated from the schema, so neither `ConfigurationView.svelte` nor `model.ts` needed an edit | checked | refutes | leaf, `ConfigurationView.svelte:337-347` |
| L1-4 (minor) | Deliverable 2 lists "maturity levels" among the texts to translate; the model has no maturity-level text member | checked | refutes | leaf, model fixture keys |
| L1-5 (minor, *re-read*) | `ADR-0007` still lists PLAN-14 twice in its inventory table of what the code holds, one row stating "the request names no language" | checked | confirms | `doc/adr/0007-…adoc:300-311` |
| L1-6 (minor) | "no hidden default": `configuration.adoc:129` marks the key not required and says nothing about a configuration without it; the behaviour rests on the unbuilt migration | checked | confirms | leaf |

**Layer 1 verdict:** findings — 6 (two majors).

### Layer 2 — Implemented

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L2-1 (major, *re-read*) | The Done-when clause "a language without a model variant is refused" is not delivered: no code refuses it; the only guard is a static enum in the mock's schema fixtures, kept in line with the model files by a test. The documents say so honestly | checked | refutes | `configuration.adoc:277-278`; leaf, `SammModelVariantsTest.java:265-274` |
| L2-2 (minor) | "editable on the configuration page": no test renders the form with the key; `model.test.ts:195-213` covers pure functions only | not_shown_by_reading | none | leaf |
| L2-3 (minor) | The German model is served only by the workshop state `content-language-de`; the empty, degraded, local, read-only and release scenarios answer the English file; the state's own configuration read still says `en` | checked / not_shown | confirms / none | leaf, `workshop.json:15429-15440` |
| L2-4 (minor) | English practice names remain in gap-to-risk drafts (`isms-draft-gap-sm.json:5-10`, `risk-r-043-gap.json:6-21`, …); whether they are reference data is in the PR body | not_shown_by_reading | none | leaf |
| L2-5 (minor, *re-read*) | Two new tests, "reads no model again when the interface language changes" and "keeps the language the server answered", describe behaviour the base already had; they fail at the base only through a missing import or API, so the Done-when "fail at the base" holds for the tests that use the new APIs only. They are regression guards and can fail (a locale in the key breaks the first) | checked | confirms | `web-app/src/lib/samm/store.test.ts:50-67`; leaf, `client.test.ts:1114` |
| L2-6 (minor, *re-read*) | `GridCell.svelte` is a new component and `GridHead` a new exported type, and `visual-design.adoc` names neither (0 hits for `GridCell`), while its closed-vocabulary section documents each earlier addition | checked | confirms | `visual-design.adoc` at `474f628`; leaf, `GridCell.svelte:1-31` |
| L2-7 (minor, *re-read*) | `DueView.svelte` renders `titleOf(item)` with no `lang`, though a title may carry a model name in the content language; `category-samm.adoc:182-186` says every element that shows a model text carries `lang` | checked | confirms | `DueView.svelte:187-195, 282-284` |
| L2-8 (minor) | The `lang` marking of about a dozen views has no test pinning the attribute; only `PracticeSheet` and the new components are pinned | checked | confirms | leaf |
| L2-9 (info) | Scope with no deliverable text: `forgetModelsOnReconnect`, the `modelGeneration` store and its effects in six views, `breadcrumb.ts`, `TopBar.svelte` (about 40 percent of the web-app diff) | checked | confirms | leaf, `app.ts:128-137` |

**Layer 2 verdict:** findings — 9 (one major).

### Layer 3 — Correct

| Finding | Claim | Verdict | Polarity | Evidence |
|---------|-------|---------|----------|----------|
| L3-1 (minor) | After a content-language change a failed model read shows a danger notice in `SammView` only; `ScopeSheet`, `NewScopeSheet`, `SammCompareView` and `SammTrendView` keep the old model silently | checked | confirms | leaf, `SammView.svelte:206-213, 346-350` |
| L3-2 (minor) | `forgetModelsOnReconnect` clears the cache on every return to `connected`, so a flaky network re-reads every held model | checked | confirms | leaf, `app.ts:128-137` |
| L3-3 (minor) | `SammCompareView.rowOf` sets the model language on a function id the model does not know (the label falls back to the raw id) | checked | confirms | leaf, `SammCompareView.svelte:271-276` |
| L3-4 (minor) | `lang` on `<option>` is not shown to reach assistive technology; the `category-samm.adoc:190-196` reading of SC 3.1.2 is attributed to a W3C page the leaf could not fetch | not_shown_by_reading | none | leaf, `Select.svelte:119-124` |
| L3-5 (minor) | The normative rules sit in unnumbered sections of `category-samm.adoc` with no `AUN-SAMM` id; `configuration.adoc:136` names an internal plan in a specification | checked | confirms | leaf |
| L3-6 (minor) | The schema fixes `content-language` as the enum `[en, de]` while the text says a further language needs no change of the key | checked | confirms | leaf, `rest-api.adoc:6122-6126` |
| L3-7 (info) | The cache and generation logic holds on reading: a failed read evicts only its own entry; an in-flight read at a configuration event is dropped by the generation guard | checked | confirms | leaf, `samm/store.ts:36-52` |

**Layer 3 verdict:** findings — 7 (no major, no blocker).

### Conformance to the Project's Own Rules

Conforms: no new dependency (no `pom.xml` or `package.json` touched); the REST row precedes its users; 85 files within the limit;
comments cite sources; the vocabulary of `terms.adoc`; the licence rule for the German model (a NOTICE, no model text in the message
files); documentation anchors. **Deviates:** `visual-design.adoc` does not describe the new `GridCell` (L2-6); the design skill's rule to
extend a component before adding one (`GridTable` could have taken a head prop); the `lang` rule at `DueView` (L2-7). Not shown by
reading: the screenshot critique (the lane says TASK-21 was not done), the SC 3.1.2 reading, and every run fact.

## Minors kept here (no deliverable)

L1-3 to L1-6, L2-2 to L2-9 and L3-1 to L3-7: this record only (decision (ak): minors and infos are not chased). Two have a natural
owner and are named for it, not staged: L2-6 (the closed-vocabulary section of `visual-design.adoc`) belongs to the next plan that
touches that page, and L2-1 (below) to the plan cut from PLAN-03.

## Metrics and Anomalies

- Tokens: 36,524,397; wall time 71,400 s (about 19.8 h); model `claude-sonnet-5-5`; effort `unknown` (no stamp).
- Anomalies: the landing is `complete: false` (`effort`, `review_body_findings_total` and `review_body_findings_handled` missing): the
  tenth landing of the producer gap, recorded on the existing Open Defect. The `steps` list names only the steps with an outcome when
  the message was written (`emit-landing` and `archive-plan` follow it). The lane filed 17 candidate lessons; nine are project-local and
  were promoted here, eight are plan-marshall components' and are held.

## Routing and Merge Behavior

- Review: the operator accepted the merge in chat although CodeRabbit had refused head `876f1b2` on its quota; its last real review is
  of `701218b`, and three fix commits followed without one (the operator's waiver; `AGENTS.md` rule 6 as written asks for the merged
  head, and the operator's policy decision of 2026-12-14 relaxes it to one review). Read back at the provider (`runbook_lane
  review-gate --pr-number 155`): `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`,
  `merge_allowed: true`, reason `all_handled`; the landing carries `unknown` for both body numbers, a difference of kind *unobserved
  against observed*, not a contradiction. `ci pr reviews` lists five coderabbit reviews, the last at 14:07:25Z.
- CI/merge: the merge queue, `474f628`; Sonar `n/a` (the lane's value; the manifest has no `sonar-roundtrip` step).
- Not done, by the lane's own residue: the design-skill screenshot critique for the stacked trend table and the evidence editor select;
  the eight sweep screenshots (not committed); the reversal check and the "fails at base" proof. The accessibility and theming sweeps run
  on CI after the merge.
- Open owner decisions the lane lists: the `content-language` key and its default `en`, the rule that a model version with no variant in
  the content language shows its official original, and the doubtful German translations (the Watch on the German SAMM translation).

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` stamped — `155`
- [x] row `landing` stamped — `landings/PLAN-14.md`
- [x] row `plan_marshall_plan_id` stamped — `plan-14-samm-model-in-german`
- [x] leftovers under decision (ak): none placed (no new defect or false claim without an owner); L2-1 is a Watch owned by the plan cut from PLAN-03
- [x] epic.md reconciled: queue annotations, the producer-gap defect (tenth recurrence), the Watch for the unbuilt validation and the owner decisions
- [x] the lessons: nine promoted into this repository's store (`2026-12-14-19-001` to `-009`), eight held for the plan-marshall route
- [x] resume anchor updated; `queue-view.md` regenerated
- [x] the landing message archived, then `archive-plan --plan-id PLAN-14`

## Follow-Ups

Routing applied under the `default` plan profile and the operator's standing rule, decision (ak).

- **L2-1 (major)** → no deliverable: the refusal belongs to the configuration-format implementation plan cut from PLAN-03 (not staged);
  a Watch in `epic.md` keeps it visible, and PLAN-21's deliverable 1 (the contract per kind of configuration file) is its natural
  neighbour.
- **L1-1, L1-2 (spec majors)**: this record only; the spec has shipped.
- **L2-6, L2-7**: this record; the closed-vocabulary note waits for the next plan that touches `visual-design.adoc`.
- Lessons: `plan-14-samm-model-in-german-004` to `-012` promoted (`2026-12-14-19-001` to `-009`); `-001`, `-002`, `-003` and `-013`
  to `-017` are plan-marshall components' (held, not archived, for the operator's route).
