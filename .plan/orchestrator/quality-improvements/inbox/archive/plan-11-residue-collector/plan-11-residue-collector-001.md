envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=finding
created=2026-12-05T14:45:20Z

## Collected entries PLAN-11 does not implement

PLAN-11 (residue collector) fixes the open findings of PLAN-01 and PLAN-02 and the collected residue of PLAN-03, PLAN-04,
PLAN-05, PLAN-10 and the cleanup pass, as ONE pull request of 77 changed files. The entries below are NOT implemented in it.
The first needs the orchestrator to act; the rest are declined or routed elsewhere, with the reason. Operator decisions of
this run: the split (operator question 1, option A), the red sweep test (question 2, option A).

### 1. Needs a plan staged: the kit-API sweep (split off, 105 files with it, 77 without it)

Taking these in would put the collector at about 105 files, over the owner's 100-file limit for one pull request. They form
one unit of work and belong in one follow-up plan:

- PLAN-03 (a): give `Button` the prop for the full-width status acts, then remove the 32 `:global(.btn|.chip|.link…)` rules in
  `DueView`, `EntrySheet`, `ActivationView`, `CategoryEditorView`, `ConfigurationView`, `ImportView`, `DocumentSheet`,
  `NewDocumentSheet` and `ReleaseFlow` (UA-052 residue). Check: `git grep ":global(.btn"` over `views/`.
- PLAN-04 (a): the 27 `:global` rules in 10 views that PLAN-04 left (59 rules in 19 views with PLAN-03's). The 8
  `.btn__reason { text-align: start }` rules are what `Button`'s `reasonAlign="start"` already does (pass it, then check that the
  kit rule beats the reach-in `align-items: stretch`); the 16 other status rules need the full-width capability above; the 3
  `ThreatTable` rules need wrapping at full width and a `Link` minimum inline size; `StageActBar:206` needs a `Notice`
  capability. One capability per rule, not one list.
- PLAN-04 (i): the 13 `join(', ')` sites in the plan views (`IncidentSheet:393`, `StageActBar:86`, `IncidentReleaseView:256`,
  `SammTrendView:144,146,337`, `AssessmentSheet:253`, `PracticeSheet:192`, `ThreatModelSheet:436`, `ThreatTable:256,394`,
  `CountermeasureEditor:253`, `ThreatDiffValue:40`) go through `formatList`; the 599/767 px rules at `PracticeSheet:899`,
  `EvidenceEditor:355`, `RecipeWizardSheet:567`, `RiskListColumn:71` are to be confirmed as layout against UA-032.
- PLAN-04 (j): the scope pickers of `SammCompareView:266`, `SammTrendView:193` and `RiskRegisterView:132` navigate on change
  without `keepFocus` (in no spec).
- PLAN-03 (h) and PLAN-04 (k), need a browser and the design skill's screenshot critique: `GridTable` stacked heads (Firefox and
  Safari column-head exposure), the `inert` form during a create in `NewDocumentSheet.svelte:243`, and the visual equivalence of
  the `Link touchTarget` / `--link-min-block-size` replacement in about 15 files and of the `GridTable`, `Dumbbell` and
  `CheckboxGroup` swaps.

Ask: stage this as a plan of the `quality-improvements` epic. PLAN-11's pull request body names it.

### 2. Routed elsewhere on the operator's word

- Cleanup (c): the e2e sweep keyboard test on `/categories` and `/catalogs`, red on `main` since 2026-12-03. Not taken in; it goes
  through `/e2e-sweep-findings`. PLAN-11's pull request declines it with this reason.

### 3. Declined, with the reason

- PLAN-05 (h): the left set is not reset when a value is replaced from outside and keeps a removed row's index. Both only ever
  show MORE errors, never fewer. Declined unless a test shows a visible defect.
- Cleanup (a): the wizard's `values` and `data` as deep `$state` (`threats/wizard.svelte.ts:66,69`). The spec's own "Not
  collected, on purpose" entry holds: they are edited in place and are not whole API answers, so `$state.raw` there would be wrong.
- PLAN-10 decision: the form kit's open and save, 46 % of the rights test (`SchemaForm`, about 75 to 80 % of a warm open), is
  the part PLAN-10 could not remove. Declined unless the operator stages a plan for `forms/`; PLAN-05's Done-when reads the
  rights-test figure back after its own form-kit change.
- Not collected because they belong to the owner or the design skill: the browser-support target in
  `doc/concepts/visual-design.adoc`, the `DateTimeField` zone hint that repeats on every date-time field, the screenshot
  critique of the kit and of `DateTimeField`, the margin column that can still overflow, port isolation of the local end-to-end run.
