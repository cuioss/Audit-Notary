# Landing Analysis: PLAN-06 — Every hard-coded choice moves to a delivered catalog or to the document type's workflow states

epic: ui-extensibility
workstream: WS-02
pr: #189 (https://github.com/cuioss/Audit-Notary/pull/189), the top of three stacked pull requests, all merged through the merge queue: #187 `c7e284a7` (mock), #188 `631297f9` (web app), #189 `b2c73c84` (end-to-end specs and documentation)

> Landing record for one shipped plan. Written by the `analyze` verb after verifying claims against ground truth
> (the merge commits, the PR state read through `ci`, the staged spec). A claim of the lane's report is a lead, never
> a fact.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. Delivered catalogs and the schemas, in the mock | shipped, with a deviation the concept licenses (L1-1) and a gap in the labels' consumers (L2-1) | the incident module catalogs and the external-party catalog are catalogs; the threat, ISMS and service sets stay `enum`s with served labels (`module-*.json`); `GET /api/v1/labels/{element}` is a `PROVISIONAL` row (`rest-api.adoc:490`); `RiskDraft.java:72-80` reads the status enum from the served schema |
| 2. The views off the constants | shipped, with one gap (L2-1: generated forms) | the four constants are gone from `web-app/src` (only planted strings in `views/choices.test.ts` and a regex named `WORKFLOW_STATES` in `StatesTest.java:75` remain); views read `servedLabels` / `servedStates` (`choices/served.svelte.ts`) |
| 3. States from the workflow | shipped for the filter, not for the row words (L2-2) | `DocumentListColumn.svelte:49-58` offers the served states; the row label is still `$t('workflow.' + state)` (`:194`) |
| 4. The guard and the tests | shipped, with limits (L2-3, L2-4, L2-5) | `views/choices.test.ts:586-597` is not vacuous (non-empty file list, unmatched findings fail, unmatched exemptions fail); five named exemptions (`:32-60`) |
| 5. Documentation | shipped, plus a new requirement no deliverable names (L2-7) | `category-*.adoc`, `directory.adoc`, `rest-api.adoc`, ADR-0007 updated in place |

Surface delta (`inbox landing-check`): `unmeasured` (the landing supplied neither a declared nor a realized surface).
Files per pull request (re-read with `git diff --shortstat <merge>^1 <merge>`, `.plan` excluded): #187 99, #188 39, #189 22,
inside the 100-file limit (#187 at the limit); the union against `5d94cb17` is 153 files, 6950 insertions and 913
deletions. The Watch on the 136-file branch is therefore settled: the split into three kept every pull request in the
limit. The landing is `complete: false` (missing `effort` and `sonar_open_new_issues`, both written `unknown`).

## Three-Layer Analysis

One read-only `execution-context-level-3` leaf read the landing, one leaf for this landing, because reading merged code
is the depth the Dispatch Decision Rule exists for. It read by reading only (no build, no test run, no write) at
`b2c73c84` and returned 22 findings. The orchestrator re-read these points at `b2c73c84` before recording them:
`SchemaField.svelte:112-136`, `forms/texts.ts:60-70`, `documents/display.ts:98-116`, `MessagesTest.java:108-132`,
`DocumentListColumn.svelte:44-70` and `:188-198`, `catalogue.test.ts:45`, `views/choices.test.ts:28-62`, `:330-360`
and `:584-600`, `threats/model.ts:178-216`, `ReportsView.svelte:52-70`, `NewScopeSheet.svelte:50-68` and `:252-264`,
`LabelsTest.java:68-74`, `choices/served.svelte.ts:36-64`, `RiskDraft.java:70-82`, `category-incident-reports.adoc:36-48`,
`choices-and-catalogs.adoc:350-356`, the absence of the four constants (`git grep`), and the file lists of the merge diffs.
The leaf's other points (the incident fixtures, most vitest diffs, `DirectoryAndCatalogsTest`, the remaining scenario
route files, the German message diff, the end-to-end specs) were not re-read and stay the leaf's reading, which itself
says it only skimmed them. The leaf's `display_detail` says "3 majors"; its findings list two, and this record counts two.

**Verdict line.** Layer 1: holds, one minor spec deviation (L1-1), two infos. Layer 2: two majors (L2-1, L2-2), six
minors. Layer 3: four minors, three infos, no blocker. No blocker. What a run alone would show (the guard against the
base, Sonar, CI, the sweeps, the end-to-end subset) is `not shown by reading`.

### Layer 1 — Specified

- **L1-1 (minor, refutes).** Deliverable 1 lists threat treatment, mitigation status, STRIDE kinds, component type,
  triage categories, severity and risk rating as "one delivered catalog per value set the inventory makes a catalog".
  The concept makes only the four incident module catalogs and the external-party catalog, and says "the threat-model
  module delivers no catalog: each of its choices stays an `enum`" (`choices-and-catalogs.adoc:353-354`, re-read). The
  spec's own Standing Constraint says the concept wins, and the landing followed the concept. Settled; the spec text is
  the part to correct, and the plan is shipped.
- **L1-2 (info).** The concept dates its inventory at `e29d08c`, not at the plan's base; immaterial, the constants and
  rows it names all existed at `5d94cb17`.
- **L1-3 (info, confirms).** The cleanup's premise holds: the mock's one literal set sat at `RiskDraft.java:70` and is
  replaced by a read of the served schema (`RiskDraft.java:72-80`, re-read).
- **L1-4 (minor, not shown by reading).** "The guard fails at the base and passes at the head" is checkable and was not
  shown: the planted cases (`choices.test.ts:486-533`) mirror the base shapes, so it very likely fails on `5d94cb17`, but
  only a run of the new test against the base sources proves it.

### Layer 2 — Implemented

- **L2-1 (major, refutes).** Generated forms still label a kept `enum` by `optionOf(words, category, kind, path, member)`
  (`SchemaField.svelte:126`), which looks up a message key `…option.<member>` and falls back to the raw member
  (`forms/texts.ts:60-70`, re-read). `forms/*` and `documents/display.ts` are not in the diff, and `MessagesTest.java:114-130`
  forbids such keys for the modules. The kept enums of the incident triage categories, the privacy-assessment risk and the
  audit-report finding severity therefore show raw ids in generated forms, read views and conflict lines, and the labels
  the plan added for them (`module-incident-reports.json`, `module-isms.json`, `module-threat-models.json`) have no
  consumer there. The deliverable-2 wording "every other user" and the Done-when "every `enum` that stays has labels"
  are met in the data and not in this consumer.
- **L2-2 (major, refutes).** The state filter offers the served states with their served names
  (`DocumentListColumn.svelte:49-58`), but each row's state label is still `$t('workflow.' + entry.state)` from the
  release's messages (`:194`; `catalogue.test.ts:45` keeps the dynamic prefix `workflow.`). A document type whose
  workflow has another state shows a missing key beside a filter that offers it. Today every fixture serves
  `draft`/`in-review`/`released`, which is why nothing fails (L2-8).
- **L2-3 (minor, refutes).** The guard cannot see an option list built by a call of a plain function: the
  `CallExpression` case follows runes, `Object.*` and member calls only (`choices.test.ts:340-360`), so
  `options={someOptions()}` over a literal array in a `.ts` helper passes. It scans only `src/lib` and the five kit
  components (no wrapper component, no native `select`), and exempts five findings by exact string (`:32-60`).
- **L2-4 (info, confirms).** The guard is not vacuous: `files.length > 0`, any finding outside `EXEMPT` fails, an
  exemption that no longer matches fails (`:586-597`, re-read); each exemption carries a reason tied to "What Is Not a
  Choice".
- **L2-5 (minor, refutes).** "No module value label left in messages" is checked only for the mock's fixture messages
  and only for keys containing `.option.` or `.value.` under `category.<module>.` (`MessagesTest.java:115-130`,
  re-read); the release's `messages_en|de.properties` is not read by that test.
- **L2-6 (minor, refutes).** The label test walks the threat-model, incident, ISMS and service schemas only
  (`LabelsTest.java:71`, re-read), and only the incident schema has a "no `enum` where a catalog is declared" walk; the
  Done-when phrases a walk over every mock schema.
- **L2-7 (minor, refutes).** A new requirement is written with no deliverable, AUN id or test: a released report records
  the names of the catalog entries it shows (`category-incident-reports.adoc:44`, same in `rest-api.adoc` "Decided
  Incidents" point 7). Review-bot finding `4e20ee` produced it (fix task TASK-26).
- **L2-8 (minor, refutes).** Every states fixture serves the same `draft`/`in-review`/`released`; no fixture or test
  exercises a document type with a different state set, so only the guard fails if the filter went back to a fixed list.
- **L2-9 (minor, refutes).** `IncidentReportLanguagesTest.java` (602 lines) and `module-samm.json` (146 lines, model
  pins, checksums, tailoring) are in the diff and no deliverable explains them.
- **L2-10 (minor, refutes).** Failed-read notices exist only for the risk-register filters (`RiskListColumn.svelte:115-119`)
  and the new scope sheet (`NewScopeSheet.svelte:254-263`, re-read); `DocumentListColumn`, `ThreatTable`, `ReportsView`,
  `ServiceNeeds`, `YearColumn` and `NotificationsTable` fall back silently to ids or an empty filter. The lane's own
  report says the screenshot critique of the notices was not captured.

### Layer 3 — Correct

No blocker and no major defect. By reading:

- **L3-1 (minor).** `treatmentOf(status, known)` returns `open` for every status when `known` is empty (`threats/model.ts:213`,
  re-read): while the schema is unread, or a null `modelSchema` reaches `ThreatTable`, `RecipeWizardSheet` or
  `ThreatModelReleaseView`, a mitigated or accepted threat reads as open, `isTransferable` (`:181-196`) can offer a
  transfer, and an editor opened in that window preselects `open`. The code compares ids as intended but has no loading
  or failed state for the schema.
- **L3-2 (minor, not shown by reading).** `stateFilter` is local state that survives a change of `category.id`
  (`DocumentListColumn.svelte:67`), so a state id the new category does not offer leaves the list filtered with no
  matching option; whether the column is re-keyed per category was not read. A failed or empty states read shows a
  filter with only "All" and no notice (`:49-58`).
- **L3-3 (minor).** The risk-rating figures draw the schema's enum values (`ReportsView.svelte:61-66`, re-read) and look up
  `byRating[rating] ?? 0`, so a rating the summary counts and the served schema does not list disappears from the figures;
  the fallback to the summary's keys applies only while the schema is unread or has no enum.
- **L3-4 (minor).** While the SAMM labels are being read the subject `ChoiceGroup` renders with no choices and `kind`
  defaults to `team` (`NewScopeSheet.svelte:56-65`, re-read); if the served list lacks `team`, the held kind is offered by no
  option. There is a failed notice and no loading state.
- **L3-5 (info).** Each view that calls `servedLabels` / `servedStates` makes its own request with no shared cache
  (`choices/served.svelte.ts:36-64`, re-read; sixteen consumers), so one page can fetch the same labels several times;
  the stale-answer guard (`live` flag) is sound.
- **L3-6 (info, confirms).** `labelsAnswer` in the mock projects a module file only for a route under
  `/api/v1/labels/` and leaves the directory body alone; no `Set.of` or literal value set remains in the mock Java.
- **L3-7 (info, confirms).** The references of the outage fixture point at entries that exist; `IncidentsTest` walks the
  `incident-*.json` reads, but the `*-diff*.json` and `incident-archive-access.json` edits are covered only if they
  carry parts and stages.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| AGENTS.md | every `/api/v1` request is a row of `rest-api.adoc` before the mock or screen uses it | conforms | `GET /api/v1/labels/{element}` is a `PROVISIONAL` row (`:490`); `getLabels` and `getCategoryStates` match the rows |
| AGENTS.md | no dependency without approval | conforms | no `pom.xml`, `package.json` or lock file in the 153-file diff |
| AGENTS.md | documentation: an agreement read for any page that still lists a value set as plain values | deviates | `category-incident-reports.adoc:36-48` still names the stored values, with the sentence "until they are in the configuration"; the `rest-api.adoc` labels row says a switched-off module answers `404`, which the mock was not shown to do (the leaf did not read the Java for it) |
| project memory | ADRs are living, no change history | conforms | ADR-0007 updated in place |
| `choices-and-catalogs.adoc` | a choice is a state, a catalog reference or a schema `enum`, never a code list; labels from configuration, not messages | deviates | L2-1 and L2-2 |
| `choices-and-catalogs.adoc` | in a module the ids the logic turns on stay code and are compared | conforms | `types.ts` keeps the id unions; `RiskDraft` compares `accepted` and `open` |
| AGENTS.md | visible text is a catalogue key in both languages | conforms | new keys `isms.register.filter.failed` and `samm.new.scope.subject-failed`; `catalogue.test.ts` checks equal key sets (not run) |
| `audit-notary-design` | look and interaction changes go through the design skill with a screenshot critique | deviates | the lane's report: no critique of the failed-read notices, the English and light themes, 1024 px, several report views; the sweeps run in CI after the merge |
| memory `pr-size-and-split` | at most 100 files per PR; mock first, then UI, then docs | conforms | 99, 39, 22 files |
| `testing.adoc` | tests can fail; figure tests hold | conforms (not run) | the figure tests keep their checks and wait on served labels |

## Minors kept here (no deliverable)

Under the `default` plan profile the minors and infos stay in this record and are not separately chased: L1-1, L1-2,
L1-4, L2-3 to L2-10, L3-1 to L3-7. Two of them name a part to correct if the operator asks: L2-5 and L2-6 (the two
Done-when conditions are checked more narrowly than they read) and L2-7 (a requirement without an AUN id).

## Metrics and Anomalies

| Fact | Value |
|------|-------|
| Deliverables | 9 of 9 done (the lane counted nine; the spec lists five, the outline split them) |
| Tokens / wall clock | 48,282,237 tokens, 133,550 s (about 37 h), harness `claude`, model `claude-sonnet-5-5`, effort `unknown` |
| Steps | all thirteen `done` (`finalize-step-sync-baseline` to `emit-landing`) |
| Review at analysis | `review-gate` on #187, #188, #189: 0 unresolved threads, 0 review-body findings, `merge_allowed: true` (equal to the landing) |
| Sonar | `unknown` (the pull request had no head revision after the merge); the last confirmed read before the merge was 0 at `8e91fada` (hotspots not counted); #187 went to the queue with Sonar unknown on the operator's explicit yes |

Anomalies:

- The pre-push quality gate halted three times with `build_verdict_no_gate_arm` (the build-verdict classifier cannot read
  `verify -Ppre-commit` as the gate row); the operator recorded an override for each head. The same defect as
  `samm-tailoring-leftovers-004`, now on three heads of one plan (held lesson `plan-06-choices-from-catalogs-017`).
- The outline cut the stacked delivery by layer and put 116 files in the first pull request; the operator corrected the
  split twice before #187 to #189 were opened (held lesson `-018`). The footprint resolver of the retrospective counts
  only the top pull request of a stack (`-016`).
- `format:check` was already red on 56 files before the plan.
- 18 candidate lessons arrived; all are HELD.

## Routing and Merge Behavior

Three stacked pull requests, merged in order through the merge queue: #187 `c7e284a7`, #188 `631297f9`, #189
`b2c73c84`. The review bots were on and `review-gate` shows no open thread on any of them. No rebase conflict on
`category-samm.adoc`, `rest-api.adoc` or `directory.adoc` is recorded against PLAN-21 (still running); PLAN-21 appends
to the pages PLAN-06 rewrote, so the conflict, if any, will show when PLAN-21 rebases.

## Reconciliation Actions

- Row `queue/PLAN-06.json`: `running` to `shipped`; `pr=189`, `landing=landings/PLAN-06.md`,
  `plan_marshall_plan_id=plan-06-choices-from-catalogs`.
- `epic.md`: Queue annotation, the settled Watch on the 136-file branch, the follow-up Open Defect for L2-1 and L2-2.
- Staged specs re-grounded after the landing (cleanup): PLAN-08's claim on `DocumentListColumn` is contradicted and
  corrected in place; PLAN-08's verify-first clause now reads PLAN-06 as merged.
- `archive-plan` moves the pair and the charter `WS-02` after the message is archived.

## Follow-Ups

Recorded, none staged without the operator's word:

1. **Open Defect** (L2-1, L2-2): the served labels of the kept module enums reach the views that were rewritten but not
   the generated forms (`SchemaField.svelte:126`, `documents/display.ts`) and not the row state words
   (`DocumentListColumn.svelte:194`). A fix plan would touch `web-app/src/lib/forms/`, `documents/display.ts`,
   `views/documents/DocumentListColumn.svelte` and the mock's message fixtures, and needs the design skill.
2. The 18 held candidate lessons (see the inbox decision of 2026-12-21).
