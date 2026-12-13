# PLAN-04: Views II — SAMM, incidents, threats, ISMS and reports

epic: quality-improvements
workstream: WS-02

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-04-views-samm-incidents-threats.md` and is queued as one row file, `queue/PLAN-04.json`,
> in the epic ledger. The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.

## Objective

Fix the view-side findings of the web-app UI audit of 2026-11-29 (taken at `81b5694`; `web-app/` unchanged up to
`b540cbe`) in the SAMM, incidents, threats, ISMS and reports views. Use what PLAN-01 built — the `focusAfter` helper,
the shell announcer, the sheet size container, the target-size token and Link target prop, the TextField `url` type,
the component styling API — and keep focus, the closed vocabulary, the tag and primary-act rules, the wording, the
language of parts and the load-failure states right in every one of these views. Paths below are under
`web-app/src/lib/` unless stated. The full audit rows are in
`.plan/orchestrator/quality-improvements/sources/ui-audit-2026-11-29.md`.

## Deliverables

1. **Focus after acts, disclosure state and reduced motion.**
   - UA-001 `views/incidents/IncidentSheet.svelte:445` — choosing a stage tab by keyboard navigates with the SvelteKit
     focus reset (rendered: `activeElement` body after Enter): `goto` with `reset: false` for the in-page `?stage=`
     change, or refocus the chosen tab. (The tabs stay as they are: design question 8, decided 2026-11-29.)
   - Design question 7 (decided 2026-11-29): the sheets' own status lines move onto the shell announcer of PLAN-01 and
     speak end states only — `views/incidents/IncidentSheet.svelte:649`, `views/threats/ThreatModelSheet.svelte:751`,
     `views/threats/RecipeWizardSheet.svelte:414`, `views/samm/ScopeSheet.svelte:371`,
     `views/samm/PracticeSheet.svelte:536`.
   - UA-003 `views/samm/ScopeSheet.svelte:341` — "Keep mine" / "Take theirs" removes the block that holds the pressed
     button: reuse ConflictPanel's `decide()` shape — after `tick` focus the next conflict, else the save act.
   - UA-004 `views/samm/PracticeSheet.svelte:418` — the same for the answer, comment and evidence conflicts (also
     `:495`).
   - UA-009 `views/samm/NewAssessmentSheet.svelte:318` — removing the last assessor row removes the pressed button:
     focus the remove act now at that position, else "Add assessor".
   - UA-015 `views/samm/NewAssessmentSheet.svelte:306` — assessors keyed by index, so what a PersonPicker holds stays
     with the position: a stable id per row.
   - UA-045 `views/incidents/IncidentSheet.svelte:629` — the report toggle is a Button without `aria-expanded` and
     `aria-controls`: pass both.
   - UA-106 `views/samm/PracticeSheet.svelte:280` — J/K `scrollIntoView({ behavior: 'smooth' })` ignores reduced
     motion: choose the behaviour from `prefers-reduced-motion`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **Closed vocabulary, tags, primary acts and figures.**
   - UA-053 `views/threats/ThreatTable.svelte:507` — the STRIDE kinds are switches (`Toggle`, role=switch) for a
     multi-select: the `CheckboxGroup` of PLAN-01 (design question 9, decided 2026-11-29).
   - UA-046 `views/samm/SinceList.svelte:19` — a hand-built dumbbell draws the same change differently from Dumbbell
     (colour by direction vs series slot): draw SinceList with Dumbbell.
   - UA-047 `views/samm/SammOverview.svelte:64` — a raw table re-stacks below 767 px without `data-label`: GridTable.
   - UA-048 `views/samm/TargetsEditor.svelte:106` — built as `ul`/`li` with an `aria-hidden` head: GridTable, as
     audit-notary-design § 2 *Before you design* documents.
   - UA-054 `views/threats/ServiceColumn.svelte:91` — a model row draws two StatusLabels (workflow state `:74` and
     review status): the workflow state as meta text.
   - UA-055 `views/incidents/YearColumn.svelte:113` — a released incident with a missed deadline shows two dots (also
     `views/incidents/YearsColumn.svelte:67`): the missed deadline of a frozen row as meta text (only a missed and
     never-sent deadline is the box).
   - UA-056 (partial) `views/incidents/YearColumn.svelte:97` — stage state is glyph and colour with the word sr-only,
     as `doc/concepts/visual-design.adoc:334` decides; correct the CSS comment that claims the word is beside the
     mark. Do not show the word.
   - UA-059 `views/incidents/IncidentSheet.svelte:656` — with no transition the disabled Save is primary beside the
     primary "Complete stage" (`views/incidents/StageActBar.svelte:98`): Save is primary only when `saveWaits`.
   - UA-090 `views/samm/AssessmentListColumn.svelte:53` — "x of 90 answered" hard-codes the question count: the total
     from the model.
   - UA-097 `views/samm/EvidenceEditor.svelte:307` — the remove dialog names the link by position and removes the
     snapshot: after a live reorder it names one and removes another. Name it from the snapshot.
   - UA-104 (view part) `views/samm/EvidenceEditor.svelte:270` — the https address field is `type=text`: the TextField
     `url` type from PLAN-01.
   - UA-105 `views/samm/ScopeSheet.svelte:450` — styled lists lose their role in VoiceOver (also
     `views/threats/RecipeChoice.svelte:152`, `views/samm/AssessmentSheet.svelte:545`,
     `views/threats/ServiceColumn.svelte:137`): `role="list"`.
   - UA-037 (view part) — viewport queries inside sheets move to `@container` on the sheet record of PLAN-01:
     `views/samm/AssessmentSheet.svelte:623`, `views/samm/SammOverview.svelte:171`, `views/samm/SinceList.svelte:169`,
     `views/reports/ReportsView.svelte:330`.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **Wording, recipe titles and language of parts.**
   - UA-061 `views/incidents/IncidentSheet.svelte:403` — when a reopen is answered with STEP_UP_REQUIRED the dialog act
     reads "Complete stage": choose act and lede by `completing`.
   - UA-063 `views/threats/ServiceColumn.svelte:121` — "Continue the recipe" shows `humanizeKey(recipe id)`, English in
     German. Carry the recipe title in the drafts: first add `title` to `"drafts": [{"recipe", "step", "at"}]` in the
     row of `GET /api/v1/threat-models/{service}` in `doc/specification/rest-api.adoc` (about line 655), then the mock
     scenario data under `web-mock/src/main/resources/scenarios/data/` (and the mock code and tests if they build the
     drafts), then the view. Mock first, UI after (owner's rule).
   - UA-068 `views/samm/AssessmentSheet.svelte:328` — a bare "–" stands for no target / no day (also
     `views/samm/TargetsEditor.svelte:120`): a catalogue key.
   - UA-071 `views/reports/ReportsView.svelte:81` — each section heading is a link and the section ends with a second
     link to the same report: one link.
   - UA-072 `views/incidents/ReportPreview.svelte:70` — the always-English report is read with the German voice:
     `lang="en"` on the sections.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-documents:ref-asciidoc
   - Persona: implementer
4. **Load failures and their words.**
   - UA-080 `views/incidents/IncidentsView.svelte:256` — `schemaAttempt` is never incremented (read only as `void
     schemaAttempt` at `:260`) and the failure has no retry: danger notice plus Loading forever. A retry Button as
     IsmsView has.
   - UA-081 (part) `views/isms/IsmsView.svelte:287` — a document read failure has no retry (RisksView `:345` has
     one): add it.
   - UA-082 `views/samm/SammReleaseView.svelte:57` — no read counter, and an unknown assessment reads as unexpected
     instead of NotFound: a latest-read counter and a missing state, as `views/threats/ThreatModelReleaseView.svelte`
     does.
   - UA-084 `views/samm/ScopeSheet.svelte:107` — a failed trend read hides the section without a word: a `trendFailed`
     notice, as `views/samm/GapsSection.svelte` shows.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
5. **Phone targets, Svelte idiom and styling sweep in these views** (no behaviour change).
   - UA-032 / UA-033 (view part) — per-view 599 px target rules, `44px` literals and `:global(a.link)` overrides move
     to the target-size token and Link target prop: `views/isms/RisksView.svelte:544`,
     `views/isms/RiskListColumn.svelte`, `views/isms/CompareBlock.svelte`, `views/samm/PracticeSheet.svelte`,
     `views/samm/EvidenceEditor.svelte`, `views/threats/ServiceColumn.svelte`, `views/threats/ThreatTable.svelte`,
     `views/incidents/YearColumn.svelte`, `views/incidents/StageActBar.svelte`, `views/reports/SammCompareView.svelte`.
   - UA-052 (view part) — remove the `:global(.btn|.chip|.link…)` reach-ins of these views (`views/incidents/*`,
     `views/isms/*`, `views/reports/*`, `views/samm/*`, `views/threats/*` — 25 files at `b540cbe`, e.g.
     `views/threats/ThreatTable.svelte:630`) in favour of the props and custom properties of PLAN-01.
   - UA-117 (view part) — state synced from props in effects: `views/threats/ThreatTable.svelte:122`,
     `views/threats/CountermeasureEditor.svelte:107`, `views/samm/EvidenceEditor.svelte:73`,
     `views/threats/ThreatModelSheet.svelte:189`, `views/reports/SammCompareView.svelte:109`,
     `views/isms/DocumentCompareView.svelte:152`: writable `$derived`.
   - UA-118 (view part) `views/samm/TargetsEditor.svelte:78` — an effect that pushes state: a handler.
   - UA-119 (view part) — `class:` directives: `views/samm/PracticeSheet.svelte:369`, `views/samm/SinceList`,
     `views/threats/ThreatModelSheet`, `views/reports/ThreatEvaluationTable`, `views/isms/DocumentsColumn`,
     `views/isms/RiskListColumn`: `class={[...]}`.
   - UA-115 (view part) `views/reports/SammCompareView.svelte:178` — array copies: `toSorted` / `toReversed`.
   - UA-124 `views/isms/RiskCompareView.svelte:23` — literal `'isms-register'` where `REGISTER_REPOSITORY` exists:
     import the constant.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer

Declined from the same source, not part of this plan: UA-089 (a table under each practice Dumbbell,
`views/reports/SammCompareView.svelte:424`): design question 17, decided 2026-11-29 — every Dumbbell row already states
the name, both scores and the change as text (`components/Dumbbell.svelte:94`), and the rule accepts direct labels or a
table.

Done when:
- Each finding of deliverables 1–4 has a test that fails without its change: a Vitest test beside the view, a
  `web-mock` test for the drafts title of UA-063, or a `web-e2e` Playwright check of `document.activeElement` where
  only rendering shows it (UA-001 stage tabs by keyboard).
- Deliverable 5 changes no rendered result: the existing tests and the `audit-notary-design` screenshot critique
  (en/de, light/dark, 1440/390) show no difference except the phone targets of UA-032.
- No `class:` directive is left in `web-app/src/lib/views/`, and no `:global(.btn|.chip|.link…)` is left in the views of this plan that the kit's props and custom
  properties can express. PLAN-03 landed with 32 such rules left in 9 of its views, because `Button` has no prop for the full-width status acts
  (`reasonAlign` and `inline` are not enough) and the spec forbade building kit capability in a view: this plan does the same, lists each remaining rule
  with the capability it lacks in the pull request body, and leaves it for PLAN-11, which adds the prop and removes the rules in every view at once.
- The `rest-api.adoc` row of `GET /api/v1/threat-models/{service}` names the draft `title`.
- The quality gate and the e2e build pass (canonical commands of `CLAUDE.md`).
- The pull request's open Sonar findings are read at the head: `0`, or every remaining key selected by the operator
  (`unknown` for a failed read, never `0`).
- The Sonar read is a number taken at the head, not a green job: when the composed manifest drops the Sonar step, the
  plan reads it with `sonar_rest search --project cuioss_Audit-Notary --pr {N}` before the merge (PLAN-02 merged with
  one open CRITICAL because the step was dropped).
- The red run of each such test is observed once against the base commit's sources (a named mechanism, never a bare
  `git stash`), or the pull request body says it was argued and not run (PLAN-02 merged with it argued only).

## Standing Constraints

- Tests: assert a length with `toHaveLength(n)` (and `toHaveBeenCalledTimes(n)` for a mock), never `expect(x.length).toBe(n)`: Sonar `typescript:S5906`
  flags it, the local lint does not, and PLAN-05 paid a finalize loop-back for two such lines (lesson `2026-12-04-07-008`).
- Observed red run: a new test is run once against the base commit's sources (restore the changed production file from the base in the worktree,
  run the one test file, record the failing assertion, put the change back); "argued" is allowed only for a test that cannot run against the base, and
  the task and the pull request body name that reason (PLAN-02, PLAN-10 and PLAN-05 all took the argued path; lesson `2026-12-03-07-013`).
- `views/documents/RevisionPicker.svelte` hands the person's revision choice to the re-keyed sheet through a module-level `chosen`, consumed before the
  `shown` check; only `documents/DocumentsView.svelte:408` guards the stale draw (`docKey`) and passes `keepFocus`. The incident, threat-model, ISMS and risk
  views re-key their sheet without that guard (PLAN-03 landing, layer 3, not run): at outline say per lens whether a stale sheet's picker can consume the
  choice, and give the same guard where it can.
- Forms kit after PLAN-05: a browser error shows once its field was left, then follows every input, and a caller that counts the reported errors sees
  the SHOWN ones: `RecipeWizardSheet` gates *Next* and *Create* on that count (`threats/RecipeWizardSheet.svelte:200,206,362,403`). Re-read every view
  of this plan that gates on `onchange`'s `errors` at outline and say per consumer what the new timing shows (lesson `2026-12-04-07-007`).
- Every change to the look or the interaction goes through the project skill `/audit-notary-design` (rules,
  checklist, screenshot critique); read `doc/concepts/visual-design.adoc` before changing a view.
- Every `/api/v1` request is a row of `doc/specification/rest-api.adoc`; change the row before the mock and the
  screen (UA-063).
- No new dependency (npm or Maven) without the owner's approval.
- Every new or changed text is a catalogue key in both `messages_en.properties` and `messages_de.properties`.
- Use the kit as PLAN-01 left it; a missing kit capability is reported in the PR body and the inbox message, not built
  inside a view.
- No pull request changes more than 100 files (owner's rule): split as stacked PRs by layer — the mock and REST row of
  UA-063 first, then the UI; deliverable 5 may ship as its own PR. The outline states the PR grouping, because
  finalize ships ONE pull request from the plan's branch: every slice shipped by hand carries its own review round
  answered and resolved, its Sonar read and its checks (PLAN-01 merged its first slice, #82, with one unresolved review
  thread and one open Sonar issue).
- Build and test only through the canonical commands of `CLAUDE.md`.
- Where the project analyses its pull requests with Sonar (`resolve` reports `sonar: configured`): an
  open Sonar finding is fixed in a pushed commit, or DISMISSED ONLY ON THE OPERATOR'S SELECTION — the
  question tool names each finding key, the progress record records the selection as
  `operator-selected: {issue-key}: {reason}`, and the chosen key is transmitted through the plan-less
  transition verb, `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key}
  --transition {falsepositive|wontfix}`. The lane never records a dismissal of its own, and
  `sonar-gate --dismissed-keys` is refused. A dismissal the run cannot transmit is a blocker, never a
  silent pass. The merge gate reads the open-finding count at the head — `0` confirmed, or every
  remaining finding's key selected by the operator — and an `undecidable` read blocks.

## Claim Labels

- OBSERVED: every file:line cited in the Deliverables was read at `b540cbe` and shows the code the audit describes —
  read at `web-app/src/lib/views/incidents/IncidentsView.svelte` § `schemaAttempt`
- OBSERVED: the drafts of a service carry `recipe`, `step` and `at` and no title — read at
  `doc/specification/rest-api.adoc` § `GET /api/v1/threat-models/{service}`
- OBSERVED: `visual-design.adoc` keeps the stage word for screen readers only — read at
  `doc/concepts/visual-design.adoc` § line 334
- OBSERVED: 25 view files under `views/incidents|isms|reports|samm|threats` carry `:global(.btn|.chip|.link…)` at
  `b540cbe` — read at `web-app/src/lib/views/threats/ThreatTable.svelte` § `:global`
- HYPOTHESIS: the drafts are built from scenario data only — confirm/refute at
  `web-mock/src/main/resources/scenarios/data/threat-model-service-customer-db.json` § `drafts` (verify-at-outline)
- HYPOTHESIS: the question count is available from the model for UA-090 — confirm/refute at
  `web-app/src/lib/samm/scores.ts` § `questions` (verify-at-outline)
- HYPOTHESIS: PLAN-01 shipped `focusAfter`, the sheet size container, the target-size token, the Link target prop,
  the TextField `url` type and the styling API — confirm/refute at `web-app/src/lib/components/Sheet.svelte` §
  `container-type` (verify-at-outline)
- Verify-first clause: before scoping, re-read each cited line at the plan's base commit, which includes PLAN-01 and
  PLAN-02; a finding already fixed there is dropped and named in the PR body.

## Expected Surface

- OBSERVED: `web-app/src/lib/views/samm/`
- OBSERVED: `web-app/src/lib/views/incidents/`
- OBSERVED: `web-app/src/lib/views/threats/`
- OBSERVED: `web-app/src/lib/views/isms/`
- OBSERVED: `web-app/src/lib/views/reports/`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_en.properties`
- OBSERVED: `web-app/src/main/resources/META-INF/audit-notary/messages/messages_de.properties`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-mock/src/main/resources/scenarios/data/`
- HYPOTHESIS: `web-app/src/lib/api/` — the drafts type gains `title`; confirm/refute at
  `web-app/src/lib/api/client.ts` § drafts type (verify-at-outline)
- HYPOTHESIS: `web-e2e/` — Playwright focus check for UA-001; confirm/refute at `web-e2e/pom.xml` § `e2e` profile
  (verify-at-outline)

## Dependencies and Sequencing

- Depends on: PLAN-01, PLAN-02
- Overlaps with: PLAN-03 (both message catalogues only); PLAN-02 at `views/incidents/IncidentSheet.svelte`,
  `views/threats/ThreatModelSheet.svelte`, `views/threats/RecipeWizardSheet.svelte` (sequenced by the dependency)
- Adjacent to: `views/reports/SammCompareView.svelte:424` (UA-089) — declined, left as it is.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-04-views-samm-incidents-threats.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
