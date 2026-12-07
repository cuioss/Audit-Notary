# Landing Analysis: PLAN-17 — The 390 px pass of the accessibility sweep runs with touch emulation

epic: quality-improvements
workstream: WS-01
pr: #118 (https://github.com/cuioss/Audit-Notary/pull/118)

> Landing record for PLAN-17, shipped 2026-12-07 as #118 (`3850bb3560d658e1839a397cdccb1c3ff68f48a9`, squash through the merge queue, parent `05b3bd1`, 2 files, +9/-2: `web-e2e/tests/a11y-sweep.spec.js` +4/-1, `web-e2e/README.adoc` +5/-1 as git counts them). Written by the `analyze` inbox scan from `rb-17-sweep-phone-touch-003.md` (the reconciled message) and `-002.md` (a duplicate, see Anomalies). Lane: `runbook` (plan `rb-17-sweep-phone-touch`, plugin and executor `0.1.2248`; `model` is the session's own statement, `effort` and `total_tokens` are `unknown`). The messages' claims are leads; the facts below were read at `3850bb3` and at the provider. An earlier, mid-flight reading of the same plan (stopped at the merge, PR open) is the Watch 'PLAN-17 stopped before the merge', now retired into this record.

## Deliverable Fidelity vs Spec

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The describe 'the phone, 390 px' runs with touch emulation | shipped-as-specified | `web-e2e/tests/a11y-sweep.spec.js:236` is `test.use({ viewport: PHONE_VIEWPORT, hasTouch: true, isMobile: true })`, inside the one describe at `:232`. The rows, the titles and the three checks at `:238-250` are untouched and the diff adds no test, so the test count cannot change; no other describe is touched; `playwright.config.js` is untouched (`:106-107` still `phone` / Pixel 7 and `sweeps` / Desktop Chrome). The four-line comment above the options (`:233-235`) cites `class-testoptions` and `emulation#ismobile` and makes no claim about the media features. The plan's own runs (83 phone rows green under touch, shards 1-4 exit 0, at the content of `c4b4ffb`; a throwaway probe: both media features match with the options and not without) were NOT re-run; the probe is the plan's evidence for the spec's unverified hypothesis. |
| 2. The README says what the pass emulates | shipped-as-specified | One hunk at `web-e2e/README.adoc:605-610`, written against the lines PLAN-15 and PLAN-16 left (the spec's `:557` was stale; the plan found the sentence). It says the pass runs in the `sweeps` project, `Desktop Chrome`, at 390 x 844 with `hasTouch` and `isMobile`, and is not the `phone` project (`Pixel 7`, 412 px unless a describe of `mobile.spec.js` sets its own width: 390, 320 and 1024 px occur, which holds at `mobile.spec.js:171,2790,2829,2873,2903`). It keeps the `class-testoptions` citation (`:608`). It is a second parenthesis nested in the existing one, longer than the 'one or two sentences' the spec asked for (minor). |

## Three-Layer Analysis

One read-only leaf read the landing by reading only; the orchestrator re-read the points marked `re-read` at `3850bb3`. The leaf returned 16 findings (0 blocker, 0 major, 5 minor, 11 info; 5 not shown by reading) and 7 conformance rows.

- **Dispatch:** one read-only leaf per landing — reason: a two-line option change and one README hunk read against a spec whose objective (the media features) no Done-when tests.
- **Verdict:** layer 1 findings (2 minor); layer 2 clean on trace, with one stale contradiction left by design and two claims not shown by reading; layer 3: no defect shown by reading, one risk only a run can settle.

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | Deliverable 1's Done-when ('the phone describe has the two options and passes') does not test the objective ('(pointer: coarse) and (hover: none) match in the pass'): the pass stays green if the options had no effect, and nothing in the repository asserts the media features (no `matchMedia` in the helpers or the spec) | not_shown_by_reading | none | `a11y-sweep.spec.js:236`, `helpers/a11y.js` (grep re-read: no `matchMedia`, `hover` or `mouse`). The plan's probe settled it once and was not committed |
| L1-2 | The spec's scope missed a statement the change makes false: `doc/specification/rest-api.adoc:7891` says the sweep's 'phone pass sets a viewport of 390 px in the desktop project; the touch-emulated phone project (Pixel 7) runs `mobile.spec.js` only', and `:7893` offers 'its phone pass run in the phone project' as an open owner decision. The pass is in the `sweeps` project and is now touch-emulated; the two-file limit left the sentence stale and the spec never named it | checked | refutes | `doc/specification/rest-api.adoc:7889-7893` (re-read); `playwright.config.js:107` |
| L1-3 | The spec's premise 'the pointer-only rule is never seen by the sweep' holds for the sweep only: `mobile.spec.js:2872-2873` already runs 'a coarse pointer at 1024 px' with `hasTouch: true`; the gap is the per-row coverage | checked | confirms | `web-e2e/tests/mobile.spec.js:2872-2873` (re-read) |
| L1-4 | At 390 px `(max-width: 767px)` already triggers the phone block of `tokens.css`, so the sweep cannot see a loss of the coarse pointer for the tokens; only `AnswerScale.svelte:211` (`(hover: none) and (pointer: coarse)`, hiding `.scale__key` and zeroing `.scale__text` padding at `:212-218`) becomes visible to the sweep | checked | confirms | `web-app/src/styles/tokens.css:416`, `web-app/src/lib/components/AnswerScale.svelte:211-218` (re-read) |
| L1-5 | The spec's hypothesis that no helper moves the mouse | checked | confirms | `helpers/a11y.js` and `openRow` (`a11y-sweep.spec.js:76-88`: goto, expect, settle only); the only `.click(` in the helpers is `incidents.js:353`, which the sweep does not use (leaf; the grep over `helpers/a11y.js` was re-read) |
| L1-6 | The spec's hypothesis that the row count is unchanged | checked | confirms | the diff adds no test and leaves the loop at `a11y-sweep.spec.js:238-250` untouched (re-read) |
| L1-7 | The spec's hypothesis that `hasTouch` and `isMobile` make Chromium match `(pointer: coarse)` and `(hover: none)` under Desktop Chrome | not_shown_by_reading | none | the plan's probe (log lines `maven-2026-12-07-095013.log:1173-1174`) is the only evidence; neither Playwright page names the media features; verdict stays `unverifiable` |

**Layer 1 verdict:** findings — 2 minor (L1-1 the Done-when does not test the objective, L1-2 a statement the spec missed). Persisted: claim 4 (no helper moves the mouse) and claim 5 (row count) corroborated at `3850bb3`; claim 3 stays unverifiable; claims 0 to 2 keep their corroboration of the base at `05b3bd1` (they now read stale, `declared_surface_touched`, because this plan changed the surface they describe; the spec is archived with the row).

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 | `a11y-sweep.spec.js:232-236`; the loop `:238-250` unchanged | the phone rows themselves (the plan's run, not re-run); no test asserts the options took effect (L1-1) | none | checked |
| 2 | `README.adoc:605-610`; the config claims match `playwright.config.js:106-107`, the viewport `helpers/a11y.js:49` | AsciiDoc validate (4 errors, 6 warnings, identical to the base copy) and link check (0 broken) are the plan's runs, not re-run | none | checked; two points not shown |

- **A stale contradiction left by design:** `web-e2e/tests/helpers/a11y.js:48` still says `PHONE_VIEWPORT` is 'the Pixel 7 of the `phone` project'; the README now says the pass is not that project and that Pixel 7 is 412 px wide. The helper is outside the two-file limit; the plan reported it (follow-up 2). Re-read: the comment is at `:47-48`, the constant at `:49`. Minor.
- **The dialogs of the sweep run without touch** (`a11y-sweep.spec.js:257-295`; the 'More' dialog sets `PHONE_VIEWPORT` through `page.setViewportSize` at `:294`, outside the describe's `test.use`). The new README sentence does not say so. Info (`setViewportSize` at `:294` re-read).
- **Not shown by reading:** '412 px wide' for Pixel 7 (`web-e2e/node_modules` is not installed, the device descriptor could not be read); the wording quoted in the comment (`hasTouch` 'makes the viewport support touch events', `isMobile` 'takes the meta viewport into account and enables touch events') and the existence of the `#ismobile` anchor, because neither page could be fetched.
- **Line length:** `a11y-sweep.spec.js:233,235` are over 120 columns but at most 125; the file already has lines over 125 (`:186`, `:301`) and the page wraps near 120 to 130; no line limit is stated in the repository. No line is broken.

**Layer 2 verdict:** clean on trace; one stale contradiction (a comment), one minor over-length sentence, two claims not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| — | `web-e2e/tests/helpers/a11y.js:117-124` | a view that overflows sideways, run under `isMobile` | `expectNoSidewaysScroll` compares `scrollWidth` with `clientWidth`. The app has a meta viewport (`web-app/src/app.html:5`, `width=device-width, initial-scale=1.0`) and `isMobile` honors it; whether Chromium's mobile emulation then widens the layout viewport to overflowing content, so that an overflow reads as 0, is not shown by reading. The phone pass has no negative control (the other passes do, at `helpers/a11y.js:158,187,213`), so 'all rows pass' cannot show the check can still fail | minor (not shown by reading; one run with a known-overflowing page settles it) |
| — | `a11y-sweep.spec.js:236` | none | the options are valid Playwright fixture options, the project is Chromium only, so the Firefox restriction on `isMobile` does not apply; no unbalanced or shadowed `test.use` | info |

**Layer 3 not shown by reading:** the sensitivity of the sideways-scroll check under `isMobile`, the Pixel 7 width, the quoted Playwright wording.

**Layer 3 verdict:** no defect shown by reading; one risk only a run can settle.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| spec Standing Constraints | two files only; no view, component, style, other test, workflow, dependency, `project.yml`, `playwright.config.js` | conforms | `git show --stat 3850bb3` lists only the two files |
| `AGENTS.md` | never add a dependency | conforms | no package or POM file |
| `AGENTS.md` | every statement about an external product cites its source, code comments included | conforms (partly shown) | README cites `class-testoptions` (`:608`); the comment cites two pages (`a11y-sweep.spec.js:234-235`); that the pages say what is quoted could not be checked |
| `CLAUDE.md` | verify claims about external products against their documentation | not shown by reading | the media-feature effect was confirmed by a probe, not the documentation; the committed text avoids that claim |
| `AGENTS.md` | documentation skills loaded first; validation and link check clean | not shown by reading | the message lists the three skills and the validator figures |
| `AGENTS.md` Git Workflow step 6 and spec Standing Constraints | the plan hands over only when `coderabbit` has reviewed THE MERGING HEAD | **deviates, by the operator's decision** | CodeRabbit reviewed `c4b4ffb`; the merged head is `2697f8b`; see Routing |

## Minors kept here (no deliverable)

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 the Done-when does not test the media features | minor | `plans/PLAN-17-sweep-phone-touch.md`, Deliverable 1; `a11y-sweep.spec.js:236` |
| M-2 `doc/specification/rest-api.adoc:7891` and `:7893` describe the phone pass as running without touch emulation and offer the phone-project move as an open decision | minor | `doc/specification/rest-api.adoc:7891,7893` |
| M-3 `helpers/a11y.js:48` calls the 390 px viewport 'the Pixel 7 of the `phone` project' | minor | `web-e2e/tests/helpers/a11y.js:47-48` |
| M-4 the new README sentence is a nested second parenthesis and longer than 'one or two sentences' | minor | `web-e2e/README.adoc:605-610` |
| M-5 the README does not say the dialogs of the sweep run without touch | info | `web-e2e/README.adoc:610`, `a11y-sweep.spec.js:257-295` |
| M-6 no negative control for the sideways-scroll check of the phone pass; its sensitivity under `isMobile` is not shown | minor | `web-e2e/tests/helpers/a11y.js:117-124` |
| M-7 the `mobile.spec.js` README row says 'at 390 px' beside the new sentence | info | `web-e2e/README.adoc:572` |

## Metrics and Anomalies

- Tokens: `unknown`. Duration: the run spanned the CodeRabbit quota (accepted at 10:15Z on `c4b4ffb`, refused at 10:29Z on `2697f8b`), a stop at about 10:32Z, and the merge before 16:25Z.
- Anomalies: **two near-identical landing messages** (`-002` at 16:25:57Z, `-003` at 16:26:04Z, both `revision 0`, no `amended` or `supersedes` header): the bodies differ in one Residue line only (`-002`: 'PR #118 open; worktree and branch remain on purpose (`cleanup_owed=false`)', contradicting its own header 'merged'; `-003`: 'merged as `3850bb3`; worktree and branch removed'). `-003` is the consistent one and was reconciled; `-002` was recorded as a duplicate and archived. Both messages' Reviewers section still says 'Head not reviewed' and 'next trigger not before 11:59Z' (written before the merge). The message's section 'Operator questions' says none asked and no free-text operator messages, while its opening paragraph quotes the operator's decision 'land it. If there is one reviewed head, that is ok'; I did not re-read the plan's session record, so the quotation is the plan's account. `landing-check`: `complete: false`, `missing_keys` `total_tokens`, `effort` (the producer's runtime stamp; nothing to do in this repository). The lane's `worktree-remove` verb refused (`plan_dir_not_moved_back`, no lifecycle plan) and the plan used `git worktree remove`: a lane finding for plan-marshall, not for this repository. Shell file operations in place of file tools (`sed -i`, `grep`, `cp`) are the plan's own admitted rule deviations. Seven routed builds, all `daemon_longpoll`; no fallback.

## Routing and Merge Behavior

- Review: Sourcery approved `2697f8b` (10:21:55Z; its first review of `c4b4ffb` raised one medium inline finding on the media-feature comment, fixed in `2697f8b`); CodeRabbit gave one inline minor finding on `c4b4ffb` (`README.adoc:609`: 412 px is the project default, mobile widths vary; fixed in `2697f8b`, replied and resolved) and one review-body nitpick (assert the media features in the sweep context, declined by the plan because Deliverable 1 forbids a new test, answered in a PR comment). The review numbers were re-read at the provider on 2026-12-07 after the merge: `review-gate --pr-number 118 --required-reviewer coderabbit` reports `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `all_handled`; the landing says 0, 0, 0. No difference. `ci pr comments`: 14 comments, 10 unresolved by its count, `complete: true` (the same non-thread count as for #116; the review threads are 2 and the gate reads 0 open).
- **CodeRabbit did not review the merged head and the merge rests on the operator's decision.** Its summary marker names `coveredCommitId` `c4b4ffb`, `kind` `reviewed`; the re-trigger for `2697f8b` was refused as rate limited at 10:29Z (the provider's text said 42 minutes; the plan fixed 11:59Z under the lane's 90-minute policy). The plan stopped, as its spec and `AGENTS.md` step 6 require (the Watch recorded that at the time), and merged after the operator's decision in the plan's session (quoted in the message), which overrides the rule for this PR only. `2697f8b` changed a comment and the README after CodeRabbit's two findings; the delta is the part Sourcery re-reviewed. This is the second merge on an operator-selected waiver (#115, #118); of the six plans of this series, #117 alone merged on a reviewed head by the rule, and #116 merged on the credit without asking. The lane's `review-gate` still answers `merge_allowed: true` through the credit, so the gap in the lane stays open.
- CI/merge: 15 checks green on `2697f8b` (run 47799324104; CodeRabbit `NEUTRAL`), merged through the merge queue as `3850bb3`; the merge-group run was not read.
- Sonar: the landing says `sonar_open_new_issues=n/a`; not repeated here; the quality gate was unreadable earlier (token), so the state is `unknown`, not clean.
- The first run of `E2E Sweeps` on `3850bb3` (the first CI run of the phone pass under touch) is UNREAD: the CI abstraction cannot list a workflow's runs, and I use no `gh`. It would show whether the 83 rows hold in CI under touch; it cannot show whether the sideways-scroll check still sees an overflow (M-6), which needs a negative control.

## Reconciliation Actions

- [x] row `status` → `shipped`
- [x] row `pr` 118, `landing` `landings/PLAN-17.md`, `plan_marshall_plan_id` `rb-17-sweep-phone-touch`
- [x] `corpus set-verdict`: claim 4 and claim 5 corroborated at `3850bb3`; claim 3 unverifiable
- [x] epic.md narrative: Queue annotation, Decisions entry, the Watch 'PLAN-17 stopped before the merge' retired into this record, the phone-pass Watch retired, a Watch for the coarse-pointer guard, the documentation set widened
- [x] messages `rb-17-sweep-phone-touch-003.md` (reconciled) and `-002.md` (duplicate, observed) archived
- [x] `queue-view.md` regenerated; resume anchor rewritten

## Follow-Ups

- No layer-3 defect is shown by reading, so nothing is reported to the operator as a defect to fix inline. Nothing is staged without the operator's word.
- A guard on the media features of the phone context (L1-1, M-6): a small plan of its own on `web-e2e/tests/a11y-sweep.spec.js` and the helper, with a negative control for the sideways-scroll check; recorded as a Watch 'The phone pass does not assert the coarse pointer'.
- The documentation set (option (a) of the Watch 'PLAN-15 and PLAN-18 merge findings') grows by `doc/specification/rest-api.adoc:7891,7893`, `helpers/a11y.js:47-48` and the README sentence's nesting (M-2, M-3, M-4).
- The first sweep run on `3850bb3` is read when the operator gives its run id.
