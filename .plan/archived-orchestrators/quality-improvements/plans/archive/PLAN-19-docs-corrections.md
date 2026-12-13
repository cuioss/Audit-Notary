# PLAN-19: The documentation says what the last six plans left true, and no more

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-19-docs-corrections.md` and is queued as one row file, `queue/PLAN-19.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-07: "drain, stage, land and emit. For the plan: Do not forget to update the
> documentation"): option (a) of the Watch 'PLAN-15 and PLAN-18 merge findings' — one small documentation plan for the
> documentation defects that the landings of PLAN-13, PLAN-15, PLAN-16, PLAN-17 and PLAN-18 left open, with the Open
> Defects 'Untrue sentence on the critique page' and 'Development page says the default target runs only by hand'.

## Objective

Six plans changed what the repository does (the default end-to-end target runs after every merge on `main`, the 390 px
pass of the sweep runs with touch emulation, a Vitest test above 7.5 s shows in the CI log, the docs were consolidated)
and their landings found documentation that now says something else, says something untrue, or says it without a source.
This plan brings the documentation level with the repository: two false statements about the default target, one false
sentence about the critique evidence, one false sentence about the Vitest log, the sweep pages that still describe the
phone pass as it was, and the minors the landings name. The documentation and the one comment that describes the phone
viewport are the only files that change; no behaviour changes.

## Deliverables

1. **The development page agrees with the workflows and with the Vitest configuration.** In `doc/development/README.adoc`:
   - (a) the sentence in _End-to-end suite_ that says the default target "runs there only when that workflow is started
     by hand": since `05b3bd1` (#117) it also runs after every merge on `main` that changes the web code, without gating,
     and by hand; say so, with the source (`.github/workflows/e2e-sweeps.yml`) and in the words `web-e2e/README.adoc`,
     _The sweeps in CI_ uses;
   - (b) the CI table row of `e2e-sweeps.yml` (_Continuous integration_): it describes a push run of the sweep target only
     and "a run of about 40 minutes"; the push run now has two jobs (the sweep target and the default target), neither
     gates, and the default job's flake rate is the stated purpose; correct the row from the workflow file, keeping the
     existing GitHub documentation citations;
   - (c) the last sentence of the paragraph on `slowTestThreshold` ("A log without a time above 7.5 s has no test above
     7.5 s"): false when read literally, because a file's own line carries its duration too; it holds for the indented test
     lines the paragraph describes — say that, or drop the sentence;
   - (d) any line this deliverable adds or touches stays within the wrap of the page.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **The critique page does not point at evidence nobody can open, and its answers use its own three words.** In
   `doc/development/screenshot-critique.adoc`:
   - (a) the sentence at the start of the loop description that says `capture.mjs`, the captures and the probe data are
     "kept in `.plan/temp/screenshot-critique/`": the directory was removed with the plan worktree and `git ls-tree` of
     the merge commit `fd0e759` lists no such path; the page already says the script and the captures are not committed —
     state it once, as the fact, and drop the claim that they are kept (CodeRabbit's finding 434736 offered exactly this
     choice; the script is not recreated here);
   - (b) the minors of `landings/PLAN-13.md` that bear on that sentence and on the page's own vocabulary, each checked at
     the page first: M-1 and M-8 (answers that are not one of the page's three), M-2 (point 3 "Seen, fine" beside its own
     unchecked doubt), M-3 (point 8 "Seen, fine" with a lost capture; the page names `crop-config-repositories-390.png`
     as "the capture on file" — say whether that file exists in the repository and, if it does not, say so), M-9 ("four"
     findings against the three defects handed on); a minor whose premise no longer holds at the page is dropped and
     listed with the reason; the others (M-4 to M-7, M-10 to M-13) stay in the ledger and are not taken.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
3. **The two project skills carry the corrections their landings found.**
   - `.claude/skills/e2e-sweep-findings/SKILL.md` (the contract paragraph, and the step that names the artifact): it says a
     push leaves the artifact `e2e-sweeps-sweeps` only; since #117 a push also leaves `e2e-sweeps-default`; the skill reads
     `e2e-sweeps-sweeps` by name and nothing of the default target, so the change is the description, not the reading. Say
     both artifacts exist and that the skill reads the first.
   - `.claude/skills/audit-notary-design/SKILL.md` § 6 (the sentence that offers "the dark theme" as something the pull
     request may name as not captured; PLAN-15 M-5): the loop's own list of what a capture covers decides whether the dark
     theme is an omission or required; read § 6 whole, then make the sentence agree with it (say which, in one clause).
     No other line of the skill changes.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter
4. **The test, end-to-end and sweep documentation agrees with itself, cites its sources and holds the wrap.**
   - `doc/specification/testing.adoc`: PLAN-15 M-1 (rules 3 and 4 were shortened against the lesson text, undisclosed:
     read `inbox/archive/lessons-routing/lessons-routing-001.md` in the epic ledger, then either restore what the rule
     lost or state in the rule what it leaves out), M-4 (the role-query claim has no source: cite the documentation it was
     checked against, or drop it), and the lines over the wrap (M-6; the lines named in `landings/PLAN-15.md`).
   - `web-e2e/README.adoc`: PLAN-15 M-2 (the full run is "about 70 minutes" here and 66 elsewhere, and "full run" is
     ambiguous between the default target and the sweeps: make the figure and the term agree, from the measured runs the
     page cites), M-3 (the Playwright default is stated without a source: cite it or drop it); PLAN-16 M-4 (no store
     accumulates the flake rate, and the page does not say so: say it once, in the sentence on the flake rate), M-5 ("the
     latest status of `main`" has no source: name the one it means, the run's conclusion or the badge, and cite the page
     that defines it); PLAN-17: the sentence on the 390 px pass (the `sweeps` project, `hasTouch` and `isMobile`, not the
     `phone` project) is a nested second parenthesis and longer than the one or two sentences it was meant to be: split it
     into plain sentences, keeping the facts and the Playwright citation; PLAN-16 M-7: the lines over the wrap.
   - `doc/specification/rest-api.adoc` (the paragraph on the sweep target, around the sentence "Its phone pass sets a
     viewport of 390 px in the desktop project; the touch-emulated phone project (Pixel 7) runs `mobile.spec.js` only"):
     the pass now runs with touch emulation in the `sweeps` project and the move to the `phone` project is decided
     (kept in `sweeps`, PLAN-17); say what is true now and drop the open decision about the phone project; the German-light
     pass question in the same sentence is not decided and stays as it is.
   - `README.md` (the line over the wrap named in PLAN-15 M-6, around line 40) and `AGENTS.md` (the opening paragraph says
     the project "has a web app and an MCP server" while the MCP server is not built; PLAN-15 M-7: "will have"): one line
     each; the badges, the mascot and the licence text stay byte for byte, and no other line of `AGENTS.md` changes.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
5. **The comment on the phone viewport, and one read that nothing stale is left.**
   - `web-e2e/tests/helpers/a11y.js`, the comment above `PHONE_VIEWPORT` ("the Pixel 7 of the `phone` project"): the pass
     runs in the `sweeps` project at 390 × 844 with touch emulation, not in the Pixel 7 project; correct the comment, and
     change nothing else in the file (no value, no export, no import).
   - The agreement read, done last over the changed set: search `doc/`, `web-e2e/README.adoc`, `README.md`, `AGENTS.md` and
     `.claude/skills/` for any remaining statement that (i) the default target runs only by hand or on no merge, (ii) the
     phone pass runs without touch emulation or in the Pixel 7 project, (iii) a push leaves only the sweeps artifact, (iv) a
     Vitest test above 7.5 s is not shown in the log. Fix each hit that this plan's own pages carry; a hit in a file outside
     the surface below is listed in the PR body and in the inbox message, not edited.
   - Skills: pm-documents:ref-documentation
   - Persona: documenter
   - Done when (holds at `0c37981` for what is not touched, and is checked at the PR head for what is): every correction of
     deliverables 1 to 5 is made or dropped with its reason; for each of the false statements named in 1(a), 1(b), 1(c),
     2(a), the e2e-sweep-findings contract paragraph and `rest-api.adoc`, the new text is read against the workflow file,
     the Vitest configuration or the cited source and agrees with it; the AsciiDoc validation and the link check of
     `pm-documents:ref-asciidoc` report no new finding on the changed `.adoc` files and the `xref` anchors the plan adds
     resolve; the diff of `web-e2e/tests/helpers/a11y.js` is comment lines only; no workflow, no other source or test file,
     no dependency and not `.github/project.yml` is changed.

## Standing Constraints

- Documentation only: the one file that is not prose is `web-e2e/tests/helpers/a11y.js`, and there only the comment changes.
  No workflow (`e2e-sweeps.yml` lines over the wrap, PLAN-16 M-6 and M-7, stay as they are: a workflow edit is a plan of its
  own), no test, no dependency, NOT `.github/project.yml`. The root `README.md` stays Markdown, everything else AsciiDoc, the
  skills Markdown as they are.
- Load the documentation skills BEFORE the first edit: `pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter` (the rule of `AGENTS.md`, Conventions).
- **Update the documentation the change touches (the operator's word of 2026-12-07).** A statement this plan corrects is
  corrected where it is made AND everywhere the repository repeats it: the agreement read of deliverable 5 is part of the plan,
  not an afterthought, and the PR body lists, per false statement, every file it was found in and what was done there.
- Every statement about an external product, standard or law keeps the source it was checked against; no new unverified
  statement; a figure comes from a run the page cites, never from memory. The plan reads the text, not the line number: the
  lines named here are those of the read at `0c37981`.
- `README.md` keeps the badges, the mascot and the licence text byte for byte.
- One pull request, under 100 files (the plan changes about ten). Branch `chore/docs-corrections`. The commit trailer is the
  one the lane resolves (`runbook_lane resolve`); the pull request body carries no "Generated with" footer.
- **Review and merge (the rule of `AGENTS.md`, Git Workflow, step 6, and the operator's word for the documentation plans of
  this epic):** the review bots stay on (no `skip-bot-review`). Every CodeRabbit comment is answered and resolved (step 5); a
  review-body finding is disposed through the lane's `review-gate --disposition`. The plan hands the pull request to the
  merge queue only when ALL of these hold: the checks are green, no thread is open, and `coderabbit` has reviewed THE HEAD
  THAT IS MERGED. **`review-gate` answering `merge_allowed: true` is not that proof**: it also answers it through the
  `review_complete_after_handling` credit of an EARLIER head (PLAN-14, #116 merged that way). Read the head at the provider:
  CodeRabbit's summary comment on the pull request carries `coveredCommitId`; it must equal the head SHA that is merged. A
  commit pushed after the review (a fix for a comment included) makes the head a new one: re-trigger the review, wait for it,
  and read the marker again. If CodeRabbit cannot review that head (its rate limit, for example), the plan STOPS, reports the
  head, the covered head and the refusal, and asks the operator; it does not merge on an earlier head and does not wait for a
  waiver that nobody gave. A comment the plan is not 100 % sure about is not guessed: the plan stops there and reports it. The
  plan never touches `release.current-version`, never enables auto-merge any other way and never merges a second pull request.
- Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): an open Sonar
  finding at the head is fixed in a pushed commit, or dismissed only on the operator's selection; the read at the head is
  reported as a number, with `unknown` for a failed read and never `0`.

## Claim Labels

- OBSERVED: the false and stale statements of deliverables 1 to 5 were read at `0c37981` on 2026-12-07:
  `doc/development/README.adoc` (the sentence "the default target runs there only when that workflow is started by hand" in
  _End-to-end suite_, the `e2e-sweeps.yml` CI table row "a run of about 40 minutes ... runs on no pull request, in no merge
  queue and on no schedule", the last sentence of the `slowTestThreshold` paragraph), `doc/development/screenshot-critique.adoc`
  ("kept in `.plan/temp/screenshot-critique/`", points 3 and 8), `doc/specification/rest-api.adoc` ("Its phone pass sets a
  viewport of 390 px in the desktop project; the touch-emulated phone project (Pixel 7) runs `mobile.spec.js` only"),
  `web-e2e/tests/helpers/a11y.js` ("the Pixel 7 of the `phone` project" above `PHONE_VIEWPORT`),
  `.claude/skills/e2e-sweep-findings/SKILL.md` ("on a push `e2e-sweeps-sweeps`"), `web-e2e/README.adoc` (the 390 px sentence,
  the full-run figure, "the latest status of `main`").
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: sites read at 0c37981 on 2026-12-07: doc/development/README.adoc (846-847 sentence, CI row 146-164, 425-426), screenshot-critique.adoc 62-64 and points 3 and 8, rest-api.adoc 7891-7893, a11y.js 47, e2e-sweep-findings SKILL.md 18-19, web-e2e/README.adoc 155-178, 188-195, 605-610
- OBSERVED: the default target runs after every merge on `main` that changes the web code, and the push run has a job for each
  target (#117, `05b3bd1`) — read at `.github/workflows/e2e-sweeps.yml`; the plan reads the workflow again before it words
  1(a) and 1(b).
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: .github/workflows/e2e-sweeps.yml:2-5,77-78 read at 0c37981: a push runs matrix.target default and sweeps, each in its own job; continue-on-error for the default job on a push
- OBSERVED: the 390 px pass runs in the `sweeps` project with `hasTouch` and `isMobile` (#118, `3850bb3`) — read at
  `web-e2e/tests/a11y-sweep.spec.js:236` by the landing analysis of PLAN-17.
- HYPOTHESIS: other files repeat one of the stale statements outside the changed set (the agreement read of deliverable 5
  finds them) — confirm/refute by searching `doc/`, `README.md`, `AGENTS.md`, `.claude/skills/` and `web-e2e/README.adoc` for
  the four statements of deliverable 5 (verify-at-outline; the landings read only the files named).
- HYPOTHESIS: `crop-config-repositories-390.png` is not in the repository — confirm/refute with `git ls-files` for that name
  (verify-at-outline; the PLAN-13 landing says the page's "capture on file" is the crop and the captures are not committed).
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: git ls-files at 0c37981 lists no path containing crop-config-repositories-390: the hypothesis that the crop is not in the repository holds
- OBSERVED: the PLAN-15 minors M-1 to M-6, the PLAN-16 minors M-4, M-5 and M-7 and the PLAN-13 minors M-1, M-2, M-3, M-8 and
  M-9 are in `landings/PLAN-15.md`, `landings/PLAN-16.md` and `landings/PLAN-13.md` of the epic ledger, each with the file
  and line it was read at; the plan reads the page, not the record, to decide whether the premise still holds.
  - verdict: corroborated | checked_at: 0c3798103ba72c9abc5cfd22056aef2aac7a4171 | by: quality-improvements/decompose | rescoped: n/a | evidence: minors tables of landings/PLAN-13.md, PLAN-15.md, PLAN-16.md read 2026-12-07 with file and line for each named minor
- Verify-first clause: before it edits a page, the plan reads the text named above at the PR's base. A correction whose
  premise no longer holds is dropped and listed with the reason, not made.

## Expected Surface

- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `doc/specification/testing.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `web-e2e/tests/helpers/a11y.js`
- OBSERVED: `README.md`
- OBSERVED: `AGENTS.md`
- OBSERVED: `.claude/skills/e2e-sweep-findings/SKILL.md`
- OBSERVED: `.claude/skills/audit-notary-design/SKILL.md`

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none (the queue holds no other live row).
- Adjacent to: `.github/workflows/e2e-sweeps.yml` (the source of 1(a) and 1(b), read and not edited) and `web-e2e/tests/a11y-sweep.spec.js`
  (the guard plan for the coarse pointer, Watch 'The phone pass does not assert the coarse pointer', stays undecided and is not
  part of this plan); the merge-head gap in plan-marshall's `review-gate` is a lesson, not a file here.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-19-docs-corrections.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
