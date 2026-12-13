# Landing: PLAN-01 — Shared kit: focus, announcements, dialogs, forced colours, tokens and idiom

epic: quality-improvements
plan: PLAN-01 (plan-marshall plan `quality-improvements-plan-01-shared-kit`)
pr: four stacked pull requests, each merged by the merge queue: #82 `52ead66` (78 files), #84 `b8c3e30` (72), #86 `bb31b9f` (39),
#87 `2a8f132` (18) — 207 file-changes by slice, 156 unique files in `git diff 460f4b9 2a8f132`, each slice under the 100-file limit
landing message: `inbox/quality-improvements-plan-01-shared-kit-010.md` (kind `landing`; `landing-check`: `complete: false`,
missing `effort`, `review_body_findings_total`, `review_body_findings_handled`, `sonar_open_new_issues`)

> Read from the message, `git diff 460f4b9 2a8f132` (460f4b9 is the commit before the first slice), `gh pr view` of the four PRs,
> the provider (`runbook_lane review-gate`, `sonar_rest search` and `gate-status` per PR), and a read-only three-layer leaf
> (one per landing, level 3, 33 findings, 13 conformance rows). Not re-run by the orchestrator: any test, build or
> screenshot critique. The orchestrator re-read at `2a8f132` the points marked "re-read"; the others are leads.

## Deliverable fidelity

| Staged spec | Shipped | Verdict |
|---|---|---|
| 1 Focus and announcement infrastructure | `focusAfter`, the shell announcer (polite and assertive regions, scopes for modal dialogs), `Notice` writes through it, `SaveState` speaks `draft`/`saved`/`failed` only, `aria-describedby` after-slots, PersonPicker count, Button `aria-disabled` while busy | Done; two residuals in the announcer and one gap in `SaveState` (layer 3) |
| 2 Dialog contract | `initialFocus`, single close path, `overscroll-behavior`, `aria-labelledby`, one confirmation layout | Done; UA-026 has no test |
| 3 Forced colours | one block per component plus the transparent-outline fallback | Done |
| 4 Tokens, geometry, assets, lint | bar-height and target-size tokens, one phone trigger, opaque TopBar, `100dvh`, `@container` on the Sheet, WebP mascot, fallback faces, stylelint bans | Done; most stylelint bans have no self-test, the disable-reason rule is convention only |
| 5 Component states, charts, semantics | every listed UA finding, `CheckboxGroup`, the Disclosure heading variant, UA-123 removed | Done (leaf: each has a code change; none untouched) |
| 6 Svelte idiom and styling API | props and custom properties, writable `$derived`, `<svelte:head>`, `class={[...]}`, plain `let` refs, breadcrumb keyed by href | Done; UA-119 and UA-120 have no test |
| 7 Documentation | `visual-design.adoc`, READMEs, the design skill | Done (PR #87), plus an unplanned hardening of eleven e2e sign-in helpers |

## Three-layer analysis

Dispatched to one read-only leaf (`execution-context-level-3`, `orchestrator.analyze`); it wrote nothing.

**Layer 1 — specified: minor.** "Each finding has a test that fails without its change" cannot hold for the no-behaviour-change refactors
(UA-116 to 120, 122) except through static source scans, supplied only for UA-052 (lead). The spec is silent on the `conflict` save
state, and lists SheetHead under both the phone trigger (UA-032) and the container query (UA-037/038). The three design decisions do not
contradict each other. The Done-when's screenshot critique and Sonar read were not met by the landing (below).

**Layer 2 — implemented: seven of seven deliverables trace; gaps are test and lint coverage.**
- UA-026 (`overscroll-behavior`), UA-119 and UA-120 have no test of any kind (lead, grep of `web-app/src` and `web-e2e`); the stylelint
  boundary self-test (`styles/stylelint.test.ts`) covers only `transition: all` and the outline guard, not `color-mix`, literal `z-index`,
  px font sizes or the disable-reason rule. `reportDescriptionlessDisables` is not set in `.stylelintrc.json` (re-read), so the "disable
  comment carries its reason" rule is convention.
- The lane's "142 files" is a count of the plan's own record: git shows 156 unique files across the four slices (re-read; 207 by slice).
- Confirmed by the leaf (leads): `CheckboxGroup` (five tests, documented), the Disclosure heading variant (three tests),
  `StepUpDialog` changed initial focus only, `ObjectPage.svelte` and its test case removed, `FULL_LOAD_TIMEOUT` on the first wait of the four
  helpers read in full (`loginToRelease`'s second wait keeps the default), about 25 view tests and several e2e specs rewritten because
  `Notice` lost its role and Button changed its busy state.
- Not shown by reading: the suite and gate results, the sharded e2e (1018 of 1020 passed before the helper hardening; the two failures were
  checked alone in repeats, not by a second full run), the CSS items that need a browser.

**Layer 3 — correct: no blocker or major; residuals reported to the operator at once, none fixed inline.**

| # | Where | Trigger | Effect | Basis |
|---|---|---|---|---|
| 1 | `shell/announcer.svelte.ts:99-110` | a save announced inside a dialog that closes within the screen reader's read window | `leaveAnnouncementScope` empties the regions the text was already written into and never re-queues it; no test | re-read |
| 2 | `shell/announcer.svelte.ts:65-74` | `announce('')` while an earlier text is pending | the call empties the current region but leaves the pending text, so it still arrives 50 ms later | re-read |
| 3 | `shell/announcer.svelte.ts:46` | — | open Sonar `typescript:S7755` (`scopes[scopes.length - 1]`); `.at(-1)` returns `T \| undefined`, so the fix needs a fallback | re-read |
| 4 | `components/SaveState.svelte:28` | a `conflict` save outcome | `ANNOUNCED_SAVE_STATES` omits it: the one outcome that needs the person to act is shown and never spoken | re-read |
| 5 | `focus.ts:21-27` | a first target that is connected but disabled, hidden or inert | `focusAfter` returns it, `focus()` does nothing, the fallback is never tried | re-read |
| 6 | `forms/RowEditor.svelte:131-136` | a disabled or hidden first control | `firstField` selects it, so the initial focus of UA-024 can stay on the close button | re-read |
| 7 | `styles/tokens.css:108-110` and `base.css:66` | desktop, no bottom bar | `--bottom-bar-height` falls back to `--bar-height`, so `scroll-padding-block` reserves 56 px at the bottom; the comment says `shell/barHeight.ts` replaces both values at run time, which was NOT re-read: a lead | lead |
| 8 | `components/TrendLine.svelte:161-162` | — | `font-size: 11px` behind a disable comment "scaled by the chart's viewBox", false since UA-091 draws at the measured width | re-read |
| 9 | `.stylelintrc.json` overrides | views, documents, stepup, routes | the kit bans cover only components, forms, shell, templates, brand and styles; `outline: initial/unset` passes | lead |

The Dialog.svelte:80 CodeRabbit thread: its mechanism is real (`write` puts pending text into whichever scope is current when the
timer fires), but the leaf reads the routing as deliberate and tested (`shell.test.ts:388-425`, not re-read by the orchestrator). The
thread was never answered (below). Four more points need a browser (a double forced-colours ring on `CheckboxGroup`, a gap under a
folded Disclosure, the Sheet's containment, `AsciiDocField`'s fixed heading offset).

Verdict line: layer 1 minor (3), layer 2 gaps (test and lint coverage, count), layer 3 residuals (9, none blocking).

## Targets

| Target | Result |
|---|---|
| Each finding has a test that fails without its change | **Not met for UA-026, UA-119, UA-120**; the red run was not observed |
| Quality gate and e2e build pass | Reported; 1018 of 1020 e2e before a helper fix, no second full run. Not re-run |
| Design checklist and screenshot critique over the changed components (en/de, light/dark, 1440/390) | **Not done**; disclosed in PR #87 |
| Open Sonar findings at the head: 0 or operator-selected | **Not met on #82**: one open MINOR (`AaI7Bt_H4ZwFvnaUeQS1`, `S7755`, `announcer.svelte.ts:46`), gate `OK`; #84, #86, #87 read 0 and gate `OK`; the lane reported `unknown` |
| No new dependency, `.github/project.yml` untouched | Met (leaf, from the diff stat) |
| PR ≤ 100 files | Met per slice (78, 72, 39, 18) |
| Every review comment answered and resolved | **Not met**: #82 merged with one unresolved CodeRabbit thread (`Dialog.svelte:80`); #87's `review-gate` now reads `merge_allowed: false`, `body_findings_undisposed` (`coderabbit/additional-1`) |

## Conformance

- **Scope.** The plan spec named about 108 files; 156 changed. Three slices were shipped by hand outside the finalize pipeline, each
  with its own review rounds (message 001); the footprint resolvers graded the plan against #87 alone (18 files), so their recall
  figures of 5 percent are wrong (lesson `2026-12-03-15-005`).
- **Review.** Re-read now: #82 1 unresolved thread, #84 0, #86 0, #87 0 threads and 1 undisposed review-body finding. The landing's
  `unresolved_review_threads=0` describes #87 only.
- **Incomplete landing.** The fourth in this epic (PLAN-06, PLAN-08, PLAN-02, PLAN-01): folded into the Open Defect.

## Metrics

29,413,968 tokens, 317,717 s wall (88.3 h), 7 of 7 deliverables, `claude-sonnet-5-5`, effort `unknown`; 6-finalize tokens are
`unmeasured` (message 008), so the total is a floor. Not re-derived by the orchestrator.

## Routing

- 9 candidate-lesson messages, all `live`: 8 local lessons (`2026-12-03-15-001..008`): messages 001+005 → `…15-001` phase-6-finalize
  (an over-limit plan has no path through finalize); 002 → `…15-002` audit-notary-design (check a documented lint guarantee against the
  config); 003 → `…15-003` web-e2e (first wait of a helper takes the load timeout); 004 → `…15-004` automatic-review
  (`--finished-review-bots` takes bare kinds, plus the re-fire friction); 006 → `…15-005` plan-retrospective (footprint across every PR);
  007 → `…15-006` phase-6-finalize (retrospective dispatch notation); 008 → `…15-007` phase-6-finalize (boundaries for finalize
  dispatches); 009 → `…15-008` build-maven (npm and Vite warnings filed as build errors).
- Folded into staged specs: PLAN-03 and PLAN-04 state the PR grouping at outline and carry the hand-shipped slice's review and Sonar
  duties; PLAN-03, 04 and 05 already carry the numeric Sonar read and the observed red run (PLAN-02 landing).

## Follow-ups (the operator's)

1. Answer and resolve the CodeRabbit thread on #82 (`Dialog.svelte:80`) and dispose #87's review-body finding on the provider: the
   orchestrator does not post to a pull request.
2. The Sonar MINOR on #82, the announcer residuals (1 to 4), `focusAfter`/`firstField` (5, 6), the stylelint and test gaps, and the
   PLAN-02 residue: one small fix-plan on the operator's word. None is staged.
3. The design skill's screenshot critique over the kit; a browser-support target (owner, in `visual-design.adoc`); the three
   `:global` reach-ins that stay; the margin column that can still overflow; six local branches left for the owner to delete.
4. PLAN-03, PLAN-04 and PLAN-05 are unblocked by this landing (they depend on PLAN-01 and PLAN-02).
