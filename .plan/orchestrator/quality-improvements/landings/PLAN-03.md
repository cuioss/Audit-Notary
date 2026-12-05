# Landing: PLAN-03 — Views I: documents, directory, catalogs, categories, configuration, access and the start pages

epic: quality-improvements
plan: PLAN-03 (plan-marshall plan `plan-03-views-documents-directory`)
pr: #94 `dde328c` (merged through the merge queue), 60 files (+2,564, -566)
landing message: `inbox/plan-03-views-documents-directory-004.md` (kind `landing`; `landing-check`: `complete: false`, missing `effort`,
`review_body_findings_total`, `review_body_findings_handled`; `unresolved_review_threads=0`; `sonar_open_new_issues=n/a`)

> Read from the message, `git diff 81909e5 dde328c` (81909e5 is the PLAN-05 squash, the commit before), `gh pr view 94`, the provider
> (`runbook_lane review-gate --pr-number 94`, `sonar_rest gate-status`, and the SonarQube MCP for the issues of the pull request) and a read-only
> three-layer leaf (one per landing, level 3, 26 findings, 10 conformance rows, plus the scope sweeps the plan's own checks could not run, because the
> architecture inventory does not index `.svelte`). Not re-run by the orchestrator: any test, build, e2e run or screenshot critique. Re-read by the
> orchestrator at `dde328c`: the points marked "re-read"; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Focus after acts and refusals | `focusAfter` for UA-005, 006, 007, 008, 010, 011, 013, 081; `SchemaForm.focusField` and `focusAfter(aria-invalid)` for UA-016 and UA-017; stable row keys for UA-014; UA-002 through `goto` with `reset: false` (`routes/[...path]/+page.svelte`, `AppRouter.svelte`, `DocumentsView`, `RevisionPicker`) | Done except UA-012: the `reset: false` half is dead (layer 3) |
| 2 Announcements | the live regions of the named views are gone (0 `role="status"`/`aria-live` left in them, re-read by sweep); the announcer carries the texts | Done; tests assert absence |
| 3 Wording and vocabulary | 11 catalogue keys added and 2 repurposed in both languages, no orphan key | Done except UA-069, left open on purpose |
| 4 Idiom and kit use | 0 `class:` directives, no 599 px target rules left in the named views; `ServiceNeeds` rebuilt on `GridTable` | **Partly**: 32 `:global(.btn\|.chip\|.link…)` rules remain in 9 of the 17 views (UA-052; the lane reported four of four) |

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing.

**Layer 1 — specified: major (1), minor (4).**
- The Done-when "no `:global(.btn|.chip|.link…)` left in the 17 named views" cannot hold without a behaviour change: `Button` has no prop for the full-width status acts
  (`reasonAlign` and `inline` do not cover them) and the spec forbade building kit capability in a view. It was unsatisfiable as written; PLAN-04 carried the same sentence
  and is corrected (below).
- "web-app unchanged up to `b540cbe`" fails at the base: PLAN-05 (blur-then-live) changed `SchemaForm`/`SchemaField` and ran beside this plan; UA-016 and UA-017 still hold,
  because a 422 verdict shows whether or not the field was left (checked).
- UA-049 missed that the shared `GridTable` hid its column heads (pinned by the UA-096 test) while `web-e2e/catalogs.spec` asserts four column headers, which forced the widening of
  `GridTable.svelte` against the spec's use-the-kit-as-left constraint (owner's request).
- UA-069 sits in deliverable 3 but its code is shared by four lenses (`RevisionPicker.svelte:167`, `DocumentSheet.svelte:409`); the spec named only the ISMS adjacency.

**Layer 2 — implemented: most items trace; one is partial, one half-dead, one open.**
- Every UA item of the spec traces to a changed file and a test that can fail, except UA-069 (open), UA-052 (partial: 25 of 67 `:global` rules removed, 42 left; 8 of the 17 views clear), UA-012
  (the `reset: false` half is dead), and UA-081 (a retry in `CatalogsView` only, as the spec said "(part)"). The leaf's table lists each item with its file and test.
- Sweeps re-run by the leaf at `dde328c` and re-read here: 0 `role="status"`/`aria-live`, 0 `class:`, 0 599 px target rules in the named views; **32** `:global(.btn…/.chip/.link…)` in 9 named views
  (DueView 2, EntrySheet 3, ActivationView 4, CategoryEditorView 5, ConfigurationView 6, ImportView 2, DocumentSheet 3, NewDocumentSheet 3, ReleaseFlow 4; re-read, `git grep` at `dde328c`).
- The scope widening (`GridTable.svelte` TASK-24, `documents/controller.svelte.ts` `leaveSafe` TASK-25) is justified and tested (`display.test.ts`, `controller.test.ts`); the seven files outside the
  declared surface are the widening and the UA-002 plumbing.
- UA-002 ends correct: `+page.svelte:12-18` passes `reset: false` (the SvelteKit 3.4.0 option name), the router forwards it, `page.test.ts` pins it, and `documents.spec.js:206` checks `activeElement`
  through the real navigation. The first execute leaf had reverted the operator's approved edit; four fix tasks restored it (lesson `2026-12-04-13-002`).
- UA-069: the stated reason is incomplete. Five tests pin the link, not one: `isms/sheet.test.ts:231`, `documents/pieces.test.ts:387`, `documents.spec.js:186`, `incidents.spec.js:1707`, `threat-models.spec.js:996`.
- One assertion was weakened: `web-e2e/tests/mobile.spec.js:560-562` calls `scrollIntoViewIfNeeded` before `toBeInViewport`, so "the act is reachable without scrolling after Import" is trivially true (re-read).
  The other rewritten tests kept their accessible-name and visibility checks and added negative checks.
- `NotFoundView` copies the `EmptyState` look into the view instead of reporting the kit gap; its section `aria-label` repeats the `h1`.
- Not shown by reading: the Sonar count by the plan (the manifest dropped the step; the orchestrator read it), the red runs, the screenshot critique, the quality gate.

**Layer 3 — correct: one major defect, reported to the operator at once, not fixed here.**
- **`data-sveltekit-keepfocus` is dead in the installed SvelteKit 3.4.0** (`ConfigurationHistory.svelte:196`). `runtime/client/utils.js:179-188` only warns `link_option_replaced` in development; the replacement
  is `data-sveltekit-reset="false"` (re-read). "Show changes" therefore keeps neither focus nor scroll; the focus the person sees comes from the changes-heading effect after the diff read. The unit test
  (`configuration.test.ts:409`, re-read) asserts only that the attribute is present, so it cannot fail on behaviour, and the e2e passes through the heading focus. A development-console warning is emitted on
  every "Show changes" link.
- `ConfigurationHistory.svelte:197` arms `asked` on any click, including ctrl, meta and middle click that open another tab; arriving later at that commit by back button steals focus to the heading (minor).
- `RevisionPicker`'s module-level `chosen` is consumed before the `shown` check; only `DocumentsView` guards the stale draw. The incident, threat-model, ISMS and risk views re-key their sheet without that guard
  (not shown by reading), and a choice whose navigation never reaches its sheet stays armed for the next picker of the same document and ref (minor).
- Browser-only leads: `GridTable`'s stacked heads are clipped for every consumer (Firefox, Safari), and `inert` on the form of `NewDocumentSheet` during a create.
- Checked and fine: focus handling is safe by construction (every move through `focusAfter`, late completions guarded, one announcement per producer, stable keys); the interplay with PLAN-05 holds
  (`focusField` finds `[data-pointer]` holders independently of the left set, and a 422 verdict shows whether or not the field was left); the `ServiceNeeds` rewrite keeps the behaviour; the catalogue is complete in both
  languages with the German wording read.

Verdict line: layer 1 major (1), minor (4), layer 2 gaps (UA-052 partial, UA-012 half dead, UA-069 open, one weakened assertion), layer 3 one major defect and four minor.

## Targets

| Target | Result |
|---|---|
| Every focus UA item moves focus through `focusAfter`/`focusField` | Met except UA-012 (dead attribute) |
| No live region and no `class:` left; no `:global(.btn…)` left in the 17 views | `class:` and live regions met; **`:global` not met** (32 left in 9 views) |
| UA-069 | **Open** on purpose; the reason is incomplete |
| Open Sonar findings at the head: 0 or operator-selected | **0 on #94** (re-read: the SonarQube MCP finds no issue on the pull request; `gate-status` `OK`); the lane reported `n/a` (no Sonar step) |
| Every review comment answered | Met: `review-gate` reads 0 threads, 0 review-body findings, `merge_allowed: true`; GitHub shows 11 threads, none unresolved. CodeRabbit reviewed `4dd6aaf` and `18d9def` (three reviews) and, on the final head `6f8ef5c`, answered inside an existing thread at 13:37 (an analysis chain, no fresh review summary); the pull request merged at 13:43. Sourcery refused the pull request (size). [Corrected 2026-12-05: this row first said CodeRabbit never reviewed the final head; `gh api pulls/94/reviews` lists a review on `6f8ef5c`.] |
| Observed red run, or argued and said so | Not shown (the PR body was not read by the leaf) |
| Design checklist and screenshot critique (en/de, light/dark, 1440/390) | **Not run** (disclosed) |
| No pull request above 100 files | Met: 60 |

## Conformance

- **Scope.** 60 files; the documents, directory, catalogs, categories, configuration, access views and start pages, their tests, six e2e files, two catalogues; the widening of `GridTable` and the documents controller
  was at the owner's request. No dependency, `.github/project.yml` untouched, the login change is focus only (ADR-0004).
- **Review.** Two CodeRabbit rounds were fixed and answered (nine tasks, then two); the final head got CodeRabbit's reply inside an existing thread and no fresh review summary (corrected 2026-12-05). Nothing is open at the provider.
- **Incomplete landing.** The seventh in this epic: folded into the Open Defect.

## Metrics

32,230,034 tokens, 88,119 s wall (24.5 h), four of four deliverables by the lane's count, `claude-sonnet-5-5`, effort `unknown` (never stamped). Not re-derived by the orchestrator.

## Routing

- 3 candidate-lesson messages, all `live`: 001 → new local lesson `2026-12-04-13-002` phase-5-execute (hand back instead of reverting an operator-approved decision); 002 → recurrence note on `2026-12-03-07-012`
  (keyless dispatch rows, fifth plan, plus the worked duration that the dispatch returns do not accumulate); 003 → recurrence note on `2026-12-04-07-009` (index `.properties` beside `.svelte`).
- Residue → PLAN-11 (eight points a to h, among them the `Button` prop and the 32 rules, the dead attribute, the weakened assertion, UA-069) and PLAN-04 (the `:global` Done-when rewritten to what the kit can express,
  and a verify-at-outline note on the `RevisionPicker` hand-off in the lenses it owns).

## Follow-ups (the operator's)

1. UA-069: the "Back to the current state" wording is shared by four lenses and pinned by five tests; the owner decides the wording once (PLAN-11, point e).
2. The design skill's screenshot critique over the kit, the blur-then-live timing and now the views of PLAN-03 was not run for any of the three landings.
3. UA-012 is a defect on `main` today: "Show changes" keeps neither focus nor scroll and warns in the development console (PLAN-11, point b).
