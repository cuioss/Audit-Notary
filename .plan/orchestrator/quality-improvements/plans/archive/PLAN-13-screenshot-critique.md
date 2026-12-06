# PLAN-13: The screenshot critique of the landed kit and views, run once over the final state

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-13-screenshot-critique.md` and is queued as one row file, `queue/PLAN-13.json`,
> in the epic ledger. Once the landing is reconciled the pair is relocated to
> `plans/archive/` and `queue/archive/`, so a pointer to this spec names a LIVE
> `plans/PLAN-13-screenshot-critique.md` path; the archived file stays in the tracked tree
> as the audit record and is readable there, and `orchestrator archive-plan
> --restore` is what brings it back to the live path.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no
> brief, so every per-plan carry is authored here and nowhere else.
> Staged on the operator's word (2026-12-05, handle-open item 2, proposal 1), NOT emitted: it runs after PLAN-12, because
> PLAN-12 changes the kit and about 30 views and a critique before it would be done twice.

## Objective

Run the design skill's screenshot critique (`.claude/skills/audit-notary-design/SKILL.md` § 6) that every landed plan of this
epic reported "not run": PLAN-01 (the shared kit), PLAN-02 (the logic modules, `DateTimeField`), PLAN-03 and PLAN-04 (the views),
PLAN-05 (the blur-then-live timing) and PLAN-12 (the kit-API sweep), once, over the final state. The plan REPORTS what it
sees and fixes nothing: each defect goes to the orchestrator as a finding with its place, so that the fix is staged on purpose.

## Deliverables

1. **The screens are captured, every one the epic touched.**
   - Run the mock and the dev server as § 6 describes (`web-mock/start.sh -s workshop`, `npm run dev` in `web-app`, scenarios
     switched through `POST /mock/scenario`); capture each screen at 1440, 1024 and 390 px, light and dark, English and
     German, with Claude in Chrome when it is connected and otherwise with a short Playwright script from
     `web-e2e/node_modules` kept in `.plan/temp/` (the pages outside the shell need no login).
   - The population is the canonical address list of `web-e2e/tests/helpers/sweep-views.js` (the sweep fails when an address
     has no row there), with the scenario profile each view needs from `web-mock/README.adoc`; the outline lists the screens it
     captured and the ones it could not reach, each with the reason.
   - Skills: plan-marshall:ref-code-quality
   - Persona: module-tester
2. **Each screen is judged with the five questions and the template tells, and the owed points are looked at on purpose.**
   - Per screen: the record first, one bold thing, every state in words and legible in greyscale, no template default, plain
     copy (the five questions of § 6), then `frontend-design`'s tells measured against The Register.
   - The owed points, each answered "seen: fine", "seen: defect" with the place, or "not seen" with the reason:
     UA-110 (the first list column of `templates/TriagePage.svelte:201` may clip the focus ring of the row link; not
     reproduced at 1440 by PLAN-01, to be looked at at 390 and 1024); the margin column that can still overflow; the
     `DateTimeField` zone hint that repeats on every date-time field; the blur-then-live timing (a layout shift when an
     error appears below a field, which PLAN-05's body argues can lose the first click); PLAN-12's list: the `Link touchTarget`
     / `--link-min-block-size` replacement in about 15 files, the `GridTable`, `Dumbbell` and `CheckboxGroup` swaps, the
     stacked heads of `GridTable` (Firefox and Safari), and the `inert` form of `NewDocumentSheet` during a create; and what
     PLAN-12 (#112, `8c9e8d2`, landed 2026-12-06) left unseen: its own critique (TASK-17, 48 captures of 12 screens in English
     and German at 1440 and 390 px, light theme, no finding) did NOT cover the dark theme, the wizard's reason frame under a
     disabled Next or Create (the mock enables Next on both captured steps; only a kit unit test covers it), the three
     converted container-query layouts at the widths between 1440 and 390 px (`samm/PracticeSheet.svelte` questions,
     `samm/EvidenceEditor.svelte` evidence, `threats/RecipeWizardSheet.svelte` summary: `container-type: inline-size` can
     collapse an element that took its width from its content, shown by no test; the import references at 390 px were seen
     whole per part), and the filled `Button` frame in a block parent (`components/Button.svelte` `.btn-frame.btn-with-reason--fill` sets no
     `inline-size`; no current view is a block parent); and the
     configuration page (owner point 168): its measured height at 1440 and at 390 px (the bootstrap report says about
     7,300 px at 1440, not re-measured) and which sections a person would fold with the `Disclosure` heading variant
     (`components/Disclosure.svelte:10-22`), as a finding for the owner's choice, not as a change; and the owner points 169
     and 170: how a long web address breaks in a table cell at 390 px (`GridTable.svelte:60` breaks only on overflow and
     anywhere; `Chip.svelte:34` has a `<wbr>` after each slash) and what the add button of a table says in a page with
     several tables, each as a finding with the capture. "No up/down moving for a set" stays an accepted limit and is not looked at.
   - What a screenshot cannot show is named, not guessed: a screen-reader's silence after blur, a `Toggle` that never gets a
     `focusout` in Safari, and an engine that is not installed are "not seen", with the check that would settle each.
   - Skills: plan-marshall:ref-code-quality
   - Persona: module-tester
3. **The result is recorded where the orchestrator can route it.**
   - One finding message per defect or per cluster of one cause, through the plan's inbox, each with the screen, the width,
     theme and language, the file and line it points at when the read allows it, and the capture's file name.
   - A record of the critique that stays in the repository (which screens, which widths, what was seen, what was not): the
     outline decides its home, an AsciiDoc page under `doc/development/` being the lead; the captures themselves stay in
     `.plan/temp/` and are not committed.
   - Done when: every owed point above has one of the three answers; every screen of the population is captured or named with
     its reason; no source file of `web-app/` or `web-e2e/` is changed by this plan.
   - Skills: pm-documents:ref-asciidoc
   - Persona: documenter

## Standing Constraints

- The plan changes NO production code and NO test: it observes. A defect it sees is a finding, even when the fix is one line.
- It claims nothing it did not see: a capture that failed, a theme or language not reached and an engine not run are listed
  as "not seen", never folded into "fine".
- No dependency, no `.github/project.yml`, no change of the mock's scenarios; the mock and the dev server are stopped at the end.
- The orchestrator's rule for what it quotes applies: findings carry what the capture shows and the file read, not a guess about the cause.

## Claim Labels

- OBSERVED: the critique loop, its widths (1440, 1024, 390), themes, languages and the Claude-in-Chrome-or-Playwright capture
  are in `.claude/skills/audit-notary-design/SKILL.md` § 6 (read 2026-12-05).
  - verdict: corroborated | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: audit-notary-design SKILL.md carries '## 6. The screenshot-critique loop' (line 438); widths, themes and capture path read there 2026-12-06
- OBSERVED: `web-e2e/tests/helpers/sweep-views.js` and `web-mock/README.adoc` exist on `main` (`743346d`).
  - verdict: corroborated | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: web-e2e/tests/helpers/sweep-views.js and web-mock/README.adoc exist at fad2563
- OBSERVED: every landing of PLAN-01 to PLAN-05 reports the critique "not run" (`landings/PLAN-01.md` to `PLAN-05.md`); the
  owed points are those of the landings and of `inbox/plan-11-residue-collector-001.md`.
  - verdict: corroborated | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: landings PLAN-01 (:76), PLAN-02 (:85), PLAN-03 (:78), PLAN-04 (:82) and PLAN-05 (:81) each record the design checklist and screenshot critique as not done or not run
- HYPOTHESIS: a plan run can drive a browser with Claude in Chrome or the Playwright fallback of § 6; the earlier plans did not
  say why they did not (verify-at-outline: `web-e2e/node_modules` holds the browsers, and which engines are installed).
  - verdict: corroborated | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: Playwright chromium builds 1234, 1248 and 1255 are in the user cache (the pinned 1.65.1 needs 1255); no Firefox or WebKit build is cached, so those engines are not seen, as the spec says; Claude in Chrome was not probed
- HYPOTHESIS: the UA-110 site is still `templates/TriagePage.svelte:201` — confirm/refute by reading the file at outline. PR #104 (`713ba5a`) added lines above the style block of that file: the rule (`.triage__column--list`, `overflow-y: auto`) sits at line 213 on `fad2563` (re-read 2026-12-06); read the rule, not the number.
  - verdict: corroborated | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: web-app/src/lib/templates/TriagePage.svelte: .triage__column--list has overflow-y: auto (line 213) and only the second list column has padding-inline-start, so the first column's left edge can clip a focus ring; the line is 213, not 201 plus five; the clipping itself is not shown by reading
- HYPOTHESIS: the record is an AsciiDoc page under `doc/development/` (verify-at-outline against the design skill and
  `doc/development/README.adoc` for where a critique record belongs).
  - verdict: unverifiable | checked_at: fad25635a76706ef752853f5d9cd027eed439def | by: quality-improvements/cleanup | rescoped: n/a | evidence: doc/development/README.adoc exists and screenshot-critique.adoc does not; the home of the record is an authoring choice for the outline, not a fact HEAD can settle

## Expected Surface

- HYPOTHESIS: `doc/development/screenshot-critique.adoc` (a new file; its name and home are decided at outline)
- HYPOTHESIS: `doc/development/README.adoc` (a link to the record, only if the outline keeps the page) [append]

## Dependencies and Sequencing

- Depends on: PLAN-12
- Overlaps with: none in code (it changes no source); it is read-only against the surfaces of PLAN-11 and PLAN-12
- Adjacent to: the red `E2E Sweeps` on `main`, which `/e2e-sweep-findings` handles before PLAN-12 is emitted; the critique
  starts from a `main` where that run is green or its remaining findings are named

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/quality-improvements/plans/PLAN-13-screenshot-critique.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
