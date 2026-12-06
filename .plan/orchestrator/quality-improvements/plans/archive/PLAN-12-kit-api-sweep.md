# PLAN-12: The kit-API sweep — the `:global` reach-ins, the list joins and the scope pickers the views still carry

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-12-kit-api-sweep.md` and is queued as one row file, `queue/PLAN-12.json`,
> in the epic ledger. Once the landing is reconciled the pair is relocated to
> `plans/archive/` and `queue/archive/`, so a pointer to this spec names a LIVE
> `plans/PLAN-12-kit-api-sweep.md` path; the archived file stays in the tracked tree
> as the audit record and is readable there, and `orchestrator archive-plan
> --restore` is what brings it back to the live path.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.
> It was split off PLAN-11 on 2026-12-05 (PLAN-11's finding `inbox/plan-11-residue-collector-001.md`, item 1): with it
> PLAN-11 would have been about 105 files, over the owner's limit of 100 files for one pull request; without it, 77.
> Staged, NOT emitted: it overlaps PLAN-11's surface in about 20 views and waits for PLAN-11 to ship.

## Objective

Finish the idiom and kit-use work that PLAN-03 and PLAN-04 left: 58 rules `:global(.btn|.chip|.link…)` that reach into the
kit from 18 views (UA-052), because the kit has no way to say what those rules say. Give the kit the few capabilities the rules
stand for, one capability per rule shape, then delete the rules. Along the way send the list joins of the views through
`formatList`, confirm four breakpoint rules as layout, and make three scope pickers keep the focus the way SvelteKit 3.4.0 supports.
The outline groups the work into pull requests of at most 100 files: the kit capabilities first, the views after. Deliverable 5
is a different theme, folded in on the operator's word (2026-12-05): a local end-to-end run takes its own ports in a linked
worktree. It touches four files of `web-e2e/` that no other plan of this epic holds, and goes in a pull request of its own.

## Deliverables

1. **The kit says what the `:global` rules say.**
   - `components/Button.svelte` — a prop for the full-width status act (the 16 status rules that `reasonAlign` and `inline`
     do not cover); `reasonAlign="start"` already exists (`:40`), so the 8 `.btn__reason { text-align: start }` rules need no
     new prop, only the pass-through and a check that the kit rule beats the reach-in `align-items: stretch`.
   - `components/Link.svelte` — wrapping at full width and a minimum inline size, for the 3 `ThreatTable` rules.
   - `components/Notice.svelte` — the one capability `StageActBar.svelte:206` needs.
   - One capability per rule SHAPE, not one list: the outline reads the 58 rules, groups them by what they set, and names each
     capability and the rules it serves before it writes any code. Each capability gets a test of the kit that can fail
     (the prop changes the rendered class or style; the default is unchanged) and a line in the kit's specification
     (`doc/specification/web-app.adoc` or the design skill's kit table, whichever names the kit's props).
   - Done when: every capability has a kit test; no capability is unused by a view of deliverable 2; the default rendering of
     `Button`, `Link` and `Notice` is unchanged (the existing kit tests stay as they are).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
2. **The views use the capabilities and carry no reach-in.**
   - Delete the `:global(.btn|.chip|.link…)` rules of the 18 views named in Expected Surface (32 in PLAN-03's 9 views, 26 to 27
     in PLAN-04's 9 to 10) and pass the new props instead; the 8 `.btn__reason` rules go through `reasonAlign="start"`.
   - A rule whose effect the kit cannot express without a behaviour change stays, with a comment naming the missing capability
     and a line in the plan's pull request; it is never rewritten to pass the check.
   - Done when: `git grep -c ":global(\.\(btn\|chip\|link\)" -- web-app/src/lib/views` lists no view, or lists each remaining rule
     with its comment; the e2e specs and unit tests that cover the 18 views pass unchanged in their assertions (a test that had
     to change names the reason in the pull request, and no assertion is weakened).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:css
   - Persona: implementer
3. **List joins go through `formatList`, and four breakpoint rules are confirmed.**
   - The 13 `join(', ')` sites of the plan views go through `formatList` of `format.ts` (it takes the locale and a type:
     `conjunction`, `disjunction`, `unit`; the German "und" and the Oxford comma differ from the join): `IncidentSheet:393`,
     `StageActBar:86`, `IncidentReleaseView:256`, `SammTrendView:144,146,337`, `AssessmentSheet:253`, `PracticeSheet:192`,
     `ThreatModelSheet:436`, `ThreatTable:256,394`, `CountermeasureEditor:253`, `ThreatDiffValue:40`. The orchestrator's read of
     `main` finds FIVE MORE `join(', ')` sites in the views of PLAN-03 (`EntrySheet:287`, `ActivationView:364`,
     `CategoryEditorView:308`, `CategoryOverview:54`, `ImportView:437`) and sites in `categories/diff.ts`,
     `configuration/diff.ts`, `documents/display.ts` and `threats/model.ts`: the outline decides which are user-visible lists
     (convert) and which are keys or file names (leave), and records the decision per site.
   - The rules at `PracticeSheet:899`, `EvidenceEditor:355`, `RecipeWizardSheet:567` and `RiskListColumn:71` are confirmed as
     layout against UA-032 (the width the content needs, not a device); each is kept with the reason, or replaced by a
     container query.
   - Done when: each converted site has a test that names the German and the English output; every remaining `join(', ')` in
     the views is on a recorded line as not a list for the person.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
4. **The scope pickers keep the focus the way the installed SvelteKit supports.**
   - `reports/SammCompareView.svelte:266`, `reports/SammTrendView.svelte:193` and `reports/RiskRegisterView.svelte:132` navigate
     on change without keeping the focus (in no earlier spec). `data-sveltekit-keepfocus` is DEAD in the installed SvelteKit
     3.4.0 (PLAN-03's finding, UA-012); the working form is the `reset: false` option of `goto` or `data-sveltekit-reset="false"`.
     Use the form that `routes/[...path]/+page.svelte` and `AppRouter.svelte` already forward (`reset: false`), and do NOT add the
     dead attribute.
   - Done when: each picker has a test that the navigation passes `reset: false` AND an e2e assertion on `document.activeElement`
     after the change (a unit test of the attribute alone cannot fail on behaviour; that is the defect of UA-012).
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript, pm-dev-frontend:jest-testing
   - Persona: implementer
5. A local end-to-end run takes its own ports in a linked worktree, so it does not collide with another run or the operator's dev server. In `web-e2e/tests/helpers/ports.js` (the one place that names the ports; `scripts/guard-ports.js` keeps it so) and `web-e2e/playwright.config.js`: when neither base port is set explicitly and the run is not in CI and not in the main checkout (the git directory is a linked worktree), derive an offset from the worktree path and add it to both default bases (5173 and 7420), so that the shards (base plus index) of one worktree stay apart from those of another and every port stays at or below 65535. An explicit `AUDIT_NOTARY_WEB_PORT`, `AUDIT_NOTARY_MOCK_PORT` or `-Daudit-notary.e2e.webPort` / `-Daudit-notary.e2e.mockPort` always wins, and the main checkout and CI keep 5173 and 7420. A derived offset counts as an assigned port for `PORTS_ASSIGNED`, so a server found on the port is not reused. `web-e2e/README.adoc` (§ ports, the lines that say to give every concurrent run its own bases) states the rule and how to read the ports a run took. Origin: the Watch 'Local e2e ports' (lesson 2026-12-03-07-010), read again on 2026-12-05: the base ports were already settable per run since #78, the automatic choice was what was missing; folded in on the operator's word 'add it to #12'.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer
6. The threat wizard holds its answers as `$state.raw`, because every write replaces them whole. `web-app/src/lib/threats/wizard.svelte.ts:69,71` declares `values` and `data` as deep `$state`; all six writes (`:244,245,296,300,317,327`) assign a new object and nothing binds onto either field (read at `b8ab9f1`, by the three-layer read of PLAN-11 and again by the orchestrator), so `$state.raw` changes no behaviour and delivers UA-121 for the two answers PLAN-02 left. A test pins that the answer the wizard holds is the very object it was given (`toBe`, which a deep proxy fails, the way `configuration/editor.test.ts:91` already does for the editors; verify-at-outline), and the existing wizard tests stay as they are. Origin: PLAN-11's Collected Issues cleanup (a), neither fixed nor declined in code; its spec declined it on a false premise ('edited in place'); folded on the operator's word at handle-open item 8, proposal 1. Sixth deliverable, over the scope-bloat guard on purpose: one file and its test, no overlap with the other five, and it saves a plan lifecycle.
   - Skills: plan-marshall:ref-code-quality, pm-dev-frontend:javascript
   - Persona: implementer

Done when: a test of `ports.js` (or of the helper it calls) shows the three cases: an explicit base port wins over any derived offset; in CI and in the main checkout the ports stay 5173 and 7420; in two worktree paths the derived ports differ, shard 1 to 4 of one worktree do not overlap those of the other, and a port above 65535 is refused with the message that names it; `scripts/guard-ports.js` passes; the sharded runner still starts every shard on its own pair of ports (`scripts/run-shards.js` unchanged in behaviour); `web-e2e/README.adoc` states the rule; the plan's pull request says which of the cases it ran and which it only argued; `values` and `data` of `wizard.svelte.ts` are `$state.raw`; a test in `wizard.test.ts` shows that `setData` and `setValue` keep the very object they were given (identity, `toBe`), and the plan's pull request says whether it was seen red against the deep `$state` of the base or argued; the existing wizard and `RecipeWizardSheet` tests pass unchanged

## Standing Constraints

- Every change to the look or interaction of the web app goes through `/audit-notary-design`: its rules, its checklist and its
  screenshot critique. The critique needs a browser and was not run for any landed plan of this epic: the pull request says so,
  and does not claim visual equivalence it did not see.
- The visual equivalence of the `Link touchTarget` / `--link-min-block-size` replacement in about 15 files, of the `GridTable`,
  `Dumbbell` and `CheckboxGroup` swaps, of `GridTable`'s stacked heads (Firefox and Safari) and of the `inert` form during a
  create in `NewDocumentSheet.svelte:243` need a browser and the design skill's critique. They are NOT in this plan's Done-when;
  the plan records each as "not seen" in its pull request, and the orchestrator carries them to the critique.
- The kit is changed in a view-free pull request first; the views follow in later pull requests of at most 100 files each. A
  capability that no view uses is not added.
- The file count is not the binding size: PLAN-11 (#101) had 82 files and about 2,630 changed lines, drew three CodeRabbit rounds
  (one per push, the whole loop-back ceiling) and was refused by Sourcery (150,000-character cap); #94 (3,130 lines) and #98
  (2,999 lines) were refused too (read 2026-12-05). The outline states the expected changed lines of each pull request, groups
  them by area (the kit, then the views by lens) so that a review fix in one area does not reopen the others, and keeps each
  below the smallest size known to be refused (2,630 changed lines; the real cap is in characters and was not measured); where it
  cannot, it says why in the plan.
- No dependency, no `.github/project.yml`, no login or session code (ADR-0004), no new catalogue key without both languages.
- Do not weaken an assertion to make a test pass; do not add a `class:` directive, a live region or a 599 px target rule.
- Where the project analyses its pull requests with Sonar: an open finding is fixed in a pushed commit, or dismissed ONLY ON THE
  OPERATOR'S SELECTION (the question tool names each key; the progress record carries `operator-selected: {issue-key}: {reason}`;
  the key is transmitted through `sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`). The merge gate
  reads the open-finding count at the head: `0` confirmed, or every remaining key selected by the operator; `undecidable` blocks.
- Observe the red run for each new test, or argue why it cannot be and say so in the pull request.

## Claim Labels

- OBSERVED: the 32 `:global(.btn|.chip|.link…)` rules of PLAN-03's 9 views are still on `main` (`743346d`): `DueView` 2,
  `EntrySheet` 3, `ActivationView` 4, `CategoryEditorView` 5, `ConfigurationView` 6, `ImportView` 2, `DocumentSheet` 3,
  `NewDocumentSheet` 3, `ReleaseFlow` 4 — read by `git grep -c` at `743346d` by the orchestrator.
- OBSERVED: PLAN-04's views carry 26 matching lines in 9 views (`IncidentSheet` 3, `NewIncidentSheet` 3, `NewAssessmentSheet` 3,
  `NewScopeSheet` 3, `PracticeSheet` 3, `ScopeSheet` 3, `RecipeWizardSheet` 2, `ThreatModelSheet` 3, `ThreatTable` 3), 58 with
  PLAN-03's 32 in 18 views; PLAN-04's landing and PLAN-11's message count 27 in 10 views (59 in 19) — the same grep at `743346d`.
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/analyze | rescoped: n/a | evidence: git grep -c over web-app/src/lib/views at 8c9e8d2^: btn|chip|link lists 18 views and 58 lines; with .notice 19 views and 60 lines, which explains the 27/59 of PLAN-04's landing (the pattern, not a miscount); re-read at the landing of #112
- Verify-first clause: reconcile the 26 against the 27 (a rule split over lines, or a view whose rules use another selector)
  before the capability list is fixed; the count is `git grep -c` over `web-app/src/lib/views` at the commit the outline starts from.
- OBSERVED: `reasonAlign?: 'start' | 'end'` exists on `Button` (`components/Button.svelte:40`).
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/analyze | rescoped: n/a | evidence: Button.svelte:40 at 8c9e8d2^ declares reasonAlign?: 'start' | 'end'; re-read at the landing of #112
- OBSERVED: `formatList` exists (`web-app/src/lib/format.ts`, tests in `format.test.ts:64-70`) and takes a locale and a type.
- HYPOTHESIS: 8 of the rules are `.btn__reason { text-align: start }` and are removed by `reasonAlign="start"` — confirm at the 8
  sites (`rg "btn__reason" web-app/src/lib/views`) that the kit's rule beats the reach-in `align-items: stretch` (verify-at-outline).
  - verdict: contradicted | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/analyze | rescoped: no | evidence: git grep -c btn__reason over web-app/src/lib/views at 8c9e8d2^ lists 15 views and 15 lines, not 8; re-read by the orchestrator at the landing of #112 (the leaf's finding L1-2)
- HYPOTHESIS: the 16 other status rules share one full-width capability, and the 3 `ThreatTable` rules and the `StageActBar:206`
  rule need one capability each (PLAN-11's finding; not re-read rule by rule by the orchestrator) (verify-at-outline).
  - verdict: contradicted | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/analyze | rescoped: no | evidence: the status rules needed five Button capabilities, not one full-width capability: fill (also 'reason'), wrap, reasonSize and row (Button.svelte:49-72 at 8c9e8d2) plus a frame rule (:220-225); re-read at the landing of #112
- HYPOTHESIS: the logic modules `categories/diff.ts:189,194,197`, `configuration/diff.ts:88`, `documents/display.ts:78` and
  `threats/model.ts:206` join user-visible lists (confirm at each site; some may be keys) (verify-at-outline).
- OBSERVED: the base ports of a local e2e run are settable per run (`-Daudit-notary.e2e.webPort`, `-Daudit-notary.e2e.mockPort`,
  `AUDIT_NOTARY_WEB_PORT`, `AUDIT_NOTARY_MOCK_PORT`) and each shard takes the base plus its index minus one
  (`web-e2e/tests/helpers/ports.js:25-47`, `web-e2e/playwright.config.js:74,75`, `web-e2e/pom.xml:27,28,61,62`); with nothing set
  the defaults are 5173 and 7420 and `PORTS_ASSIGNED` is false, so `reuseExistingServer` is true outside CI — read at `743346d`.
- HYPOTHESIS: a derived offset is safe for `scripts/guard-ports.js`, `scripts/run-shards.js` and `web-mock/stop.sh -p <port>` (its
  PID file is per port); none of the three was read for this (verify-at-outline against each file).
- OBSERVED: `data-sveltekit-keepfocus` is dead in SvelteKit 3.4.0 (`landings/PLAN-03.md`, layer 3, read at
  `runtime/client/utils.js:179-188`); not re-read in this staging.
  - verdict: corroborated | checked_at: 8c9e8d27363bc5ea1593080d1e5a8d61004b4a1c | by: quality-improvements/analyze | rescoped: n/a | evidence: web-app/node_modules/@sveltejs/kit (3.4.0) runtime/client/utils.js:179-188 only reads keepfocus and noscroll to warn in DEV; only reset is read as a link option (:192); re-read at the landing of #112

## Expected Surface

- OBSERVED: `web-app/src/lib/components/Button.svelte`, `web-app/src/lib/components/Link.svelte`,
  `web-app/src/lib/components/Notice.svelte`
- HYPOTHESIS: `web-app/src/lib/components/` (the kit tests of the three components; the names are read at outline)
- OBSERVED: `web-app/src/lib/views/DueView.svelte`, `web-app/src/lib/views/catalogs/EntrySheet.svelte`,
  `web-app/src/lib/views/categories/ActivationView.svelte`, `web-app/src/lib/views/categories/CategoryEditorView.svelte`,
  `web-app/src/lib/views/configuration/ConfigurationView.svelte`, `web-app/src/lib/views/directory/ImportView.svelte`,
  `web-app/src/lib/views/documents/DocumentSheet.svelte`, `web-app/src/lib/views/documents/NewDocumentSheet.svelte`,
  `web-app/src/lib/views/documents/ReleaseFlow.svelte`
- OBSERVED: `web-app/src/lib/views/incidents/IncidentSheet.svelte`, `web-app/src/lib/views/incidents/NewIncidentSheet.svelte`,
  `web-app/src/lib/views/incidents/StageActBar.svelte`, `web-app/src/lib/views/incidents/IncidentReleaseView.svelte`,
  `web-app/src/lib/views/samm/NewAssessmentSheet.svelte`, `web-app/src/lib/views/samm/NewScopeSheet.svelte`,
  `web-app/src/lib/views/samm/PracticeSheet.svelte`, `web-app/src/lib/views/samm/ScopeSheet.svelte`,
  `web-app/src/lib/views/samm/AssessmentSheet.svelte`, `web-app/src/lib/views/samm/EvidenceEditor.svelte`,
  `web-app/src/lib/views/threats/RecipeWizardSheet.svelte`, `web-app/src/lib/views/threats/ThreatModelSheet.svelte`,
  `web-app/src/lib/views/threats/ThreatTable.svelte`, `web-app/src/lib/views/threats/CountermeasureEditor.svelte`,
  `web-app/src/lib/views/threats/ThreatDiffValue.svelte`, `web-app/src/lib/views/isms/RiskListColumn.svelte`
- OBSERVED: `web-app/src/lib/views/reports/SammCompareView.svelte`, `web-app/src/lib/views/reports/SammTrendView.svelte`,
  `web-app/src/lib/views/reports/RiskRegisterView.svelte`, `web-app/src/lib/views/configuration/CategoryOverview.svelte`
- HYPOTHESIS: `web-app/src/lib/categories/diff.ts`, `web-app/src/lib/configuration/diff.ts`,
  `web-app/src/lib/documents/display.ts`, `web-app/src/lib/threats/model.ts` (only the sites the outline finds to be lists)
- HYPOTHESIS: the unit tests and the e2e specs that cover the views above (`web-app/src/lib/views/`, `web-e2e/tests/`): their
  names are read at outline and added to the surface then

- OBSERVED: `web-e2e/tests/helpers/ports.js`
- OBSERVED: `web-e2e/playwright.config.js`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `web-e2e/scripts/guard-ports.js`
- OBSERVED: `web-app/src/lib/threats/wizard.svelte.ts`
- OBSERVED: `web-app/src/lib/threats/wizard.test.ts`

## Dependencies and Sequencing

- Depends on: PLAN-11
- Overlaps with: PLAN-11 (about 20 of the views above; PLAN-11 edits `views/` widely), hence the dependency
- Adjacent to: the `E2E Sweeps` on `main`, red from 2026-12-03 on the a11y keyboard tests of `/categories` and `/catalogs` and
  green again on `713ba5a` (PR #104, run 47580915560, read 2026-12-06) — not part of this plan; a new red run goes through
  `/e2e-sweep-findings`

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-12-kit-api-sweep.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
