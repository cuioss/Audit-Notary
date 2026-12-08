# PLAN-22: The documentation says what is true, and the configuration page folds its eight settings sections

epic: quality-improvements
workstream: WS-01

> Staged plan spec — one shippable unit of work, run on the RUNBOOK lane (`/plan-marshall-runbook-lane`): Claude Code
> implements it directly, without the `/plan-marshall` lifecycle, opens one pull request, handles the CodeRabbit review
> and hands the pull request to the merge queue itself (Standing Constraints).
> Lives at `plans/PLAN-22-docs-and-config-fold.md` and is queued as one row file, `queue/PLAN-22.json`, in the epic ledger.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.
> Staged on the operator's word (2026-12-08, `handle-open`): two follow-ups made ONE plan on the operator's request
> ('can we make it one plan (both seem small)', then 'yes' to stage): the documentation corrections of the Watch 'PLAN-15
> and PLAN-18 merge findings' (Decision A, five statements in four files) and the fold of the configuration page (owner
> point 168, Decision I, section list chosen by the operator: 'default'). The documentation spec is built from the archived
> `plans/archive/PLAN-19-docs-corrections.md`, trimmed to what is still true at `7ff3608`.

## Objective

Two small things that were left open after the last landings. First, five statements in the documentation are false or
stale since the default end-to-end target runs after every merge on `main` and the sweep results carry two artifacts: they
are corrected where they are made and wherever the repository repeats them. Second, the configuration page is about 7,300 px
high at 1440 px (PLAN-13 measured 7,227 px in English and 7,570 px in German; 13,443 and 13,702 px at 390 px) with every
section open: its eight settings sections fold behind a heading, the three tables stay open, and nothing a person must see (an
error, a field a test reaches) is hidden by the fold. The change to the form kit is opt-in: the other eight forms of the app
render as before.

## Deliverables

1. **Five statements in the documentation agree with the workflows and the sweep results, and nowhere else says the old
   thing.**
   - (a) `doc/development/README.adoc`, _End-to-end suite_ (about line 861): "the default target runs there only when that
     workflow is started by hand" is false: since `05b3bd1` (#117) it also runs after every merge on `main` that changes the
     web code, without gating (the push run has a job for each target, and the default job has `continue-on-error`), and by
     hand. Say so, with the source (`.github/workflows/e2e-sweeps.yml`) and in the words `web-e2e/README.adoc`, _The sweeps in
     CI_ uses.
   - (b) `doc/development/README.adoc`, the CI table row of `e2e-sweeps.yml` (about lines 161 to 180): it describes a push run
     of the sweep target only and "a run of about 40 minutes"; the push run has two jobs, neither gates on a push, and the
     default job is the one whose flake rate is the purpose. Correct the row from the workflow file, keep the existing GitHub
     documentation citations, and take the durations from runs the page cites (read on 2026-12-08: the sweeps job about 41 to
     45 minutes, the default job about 21 to 26 minutes in the log span, runs `47956734685` and `48026453758`).
   - (c) `.claude/skills/e2e-sweep-findings/SKILL.md`, the contract paragraph (about lines 18 to 19) and the `target` row of
     the field table (about lines 26 to 27): "on a push `e2e-sweeps-sweeps`" and "`sweeps` (or `default` on a manual run)" are
     stale: a push also leaves `e2e-sweeps-default`. The skill reads `e2e-sweeps-sweeps` by name and nothing of the default
     target, so the change is the description, not the reading: say both artifacts exist and that the skill reads the first.
   - (d) `doc/development/screenshot-critique.adoc`: the sentence "kept in `.plan/temp/screenshot-critique/`" (about lines 62
     to 65) says the script and the captures are kept, and the next sentence says they are not committed; the directory was
     removed with the plan worktree. State once, as the fact, that neither is committed and drop the claim that they are kept;
     and the point that calls `crop-config-repositories-390.png` "the capture on file" (about lines 142 to 143): the file is
     not in the repository (`git ls-files` lists no such path at `7ff3608`), so say that, in one clause.
   - (e) `doc/specification/rest-api.adoc` (about lines 7891 to 7893): "Its phone pass sets a viewport of 390 px in the desktop
     project; the touch-emulated phone project (Pixel 7) runs `mobile.spec.js` only" is stale: the pass runs in the `sweeps`
     project with touch emulation (`hasTouch` and `isMobile`, `web-e2e/tests/a11y-sweep.spec.js`, #118) and the move to the
     `phone` project is decided against (kept in `sweeps`, PLAN-17). Say what is true now and drop the open decision about the
     phone project; the German-light pass question in the same sentence is not decided and stays.
   - The agreement read, done last over the changed set of this deliverable: search `doc/`, `web-e2e/README.adoc`, `README.md`,
     `AGENTS.md` and `.claude/skills/` for any remaining statement that (i) the default target runs only by hand or on no
     merge, (ii) the phone pass runs without touch emulation or in the Pixel 7 project, (iii) a push leaves only the sweeps
     artifact. Fix each hit in a file this plan changes; a hit in any other file is listed in the pull request body and in the
     inbox message, not edited. NOT part of this plan (they stay in the ledger): the comment above `PHONE_VIEWPORT` in
     `web-e2e/tests/helpers/a11y.js` (it rides with the phone-pass guard), `AGENTS.md:11` (not shown false) and
     `README.adoc` lines 440 to 441 (imprecise, not false).
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
2. **The form kit can fold the top-level sections of a form, and the configuration page folds its eight.** The fold is OPT-IN
   and the configuration form is its only user.
   - (a) A new optional prop of `SchemaForm` (the name is the plan's; the default is OFF) makes every TITLED section at depth 0
     render as the heading variant of `Disclosure` (`web-app/src/lib/components/Disclosure.svelte`), at the heading level
     `SchemaForm`'s `headingLevel` and the depth give (3 on this page), starting folded. The summary is the section title; the
     section's hint lines (`field__hint`) and its fields are the folded content. Tables, untitled sections and nested
     sections are unchanged. `ConfigurationView.svelte` switches the prop on; nothing else does.
   - (b) The eight sections are, by the field keys of the configuration category and their English and German titles
     (`category.configuration.audit-notary.field.*` in `messages_en.properties` and `messages_de.properties`): `step-up`
     (Confirming identity again, Identität erneut bestätigen), `save` (Saving, Speichern), `drafts` (Drafts, Entwürfe), `fetch`
     (Updates from the Git server, Aktualisierung vom Git-Server), `anchor` (Proof of the history, Nachweis des Verlaufs),
     `mcp` (Access for agents, Zugang für Agenten), `web` (Web app, Web-App) and `directory` (Directory, Verzeichnis). The
     three tables stay open without any special case: `repositories` (Repositories), `rights` (Access) and `categories`
     (Categories) are tables, not sections. The plan checks the eight against the form schema the mock serves (its location
     was not found on staging) and reports a title that is not a depth-0 section of that schema.
   - (c) The outline of the page does not change: each folded section is still a `section` labelled by its heading
     (`aria-labelledby` resolves to the heading), at the same level, with the same text and in the same order; the toggle is
     a button inside the heading, named by the heading text, with `aria-expanded` and `aria-controls`. If `Disclosure` needs an
     optional prop for that (the heading's id), it is additive: its six other users (`RiskListColumn`, `DocumentListColumn`,
     `DiffRecord`, `CategoryEditorView`, `PracticeSheet`, `SammCompareView`) render byte for byte as before and their tests pass
     unchanged.
   - (d) Nothing the person must see hides in a fold: a folded section OPENS ITSELF and stays open when it shows an error
     (the browser's error at a field the person left, a `422 VALIDATION` whose pointer points into it, a save the server
     refused), and a hash or find-in-page into it opens it (`beforematch`, already in the variant). A section the person
     folded again after reading is not reopened by anything but a new error.
   - (e) The state of a section (open or folded) survives a save, a reload of the configuration value and a change of a field
     in another section: it is kept by the same component instance, not re-created. HYPOTHESIS to settle at outline: the
     fields are keyed by their pointer (`childNodes(node, form.root)` in `SchemaField.svelte`), so the instance stays.
   - (f) The read-only reading of the configuration (a person without the right to administer) folds the same way.
   - (g) The other forms are unchanged: `SchemaForm.test.ts` and the tests of `ThreatModelSheet`, `RecipeWizardSheet`,
     `EntrySheet`, `NewDocumentSheet`, `DocumentSheet`, `CategoryEditorView`, `StagePanel` and `NewIncidentSheet` pass without
     an edit, and a new unit test pins that the default renders no `Disclosure`.
   - (h) The look and the interaction go through the project skill `/audit-notary-design` (its rules, its checklist and its
     screenshot critique against the scenario mock), at 1440 and 390 px, in English and German, in light and dark: the folded
     page and the page with every section open; the heights are reported next to PLAN-13's figures (7,227 and 7,570 px at 1440,
     10,597 and 11,017 at 1024, 13,443 and 13,702 at 390), with no target value; any finding of the critique that is not
     fixed here is handed on, not hidden.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: implementer
3. **The tests and the sweeps reach the folded sections, and the sweeps still look at what is folded.**
   - (a) The unit and component tests of the configuration page that act on a field of the eight sections open the section
     first or find the field where it stands (`web-app/src/lib/views/configuration/configuration.test.ts`, `leave.test.ts`,
     `settings.test.ts`, `review.test.ts` and `web-app/src/lib/configuration/` tests, as a grep of the eight titles and their
     pointers shows at outline). A test that changes only to open a section says so in its name or comment.
   - (b) The end-to-end specs that act on those fields open the section through ONE helper in
     `web-e2e/tests/helpers/configuration.js` (as a grep of the titles and the pointers shows at outline: `configuration.spec.js`
     (45 lines name them at staging), `theme-readability.spec.js`, `mobile.spec.js` and the specs that reach the page through
     `helpers/directory.js`); no spec re-implements the opening.
   - (c) The accessibility, contrast, forced-colors and theme passes of the sweeps on the configuration page cover the folded
     content: they run on the page with every section open as well as on the default folded page (axe skips content that is
     `hidden`, so a pass on the folded page alone would drop the coverage silently). The plan states in its pull request how
     many sweep checks cover the configuration page before and after.
   - (d) Subset (the lesson on the end-to-end budgets, recorded in the Watch 'Lessons routed to this epic'): the plan declares
     the spec files it runs locally (the files changed in (b) and (c)) and leaves the full default target (the push run of
     `e2e-sweeps.yml`, about 21 to 26 minutes) and the sweeps to CI after the merge; the pull request names the subset and says
     the rest was not run locally.
   - Skills: pm-dev-frontend:javascript, plan-marshall:ref-code-quality
   - Persona: module-tester
4. **The documentation says what the page now does.**
   - `doc/concepts/visual-design.adoc`: the open point (about line 650) "The configuration page is about 7,300 px high at 1440
     px and has neither tabs nor folded main sections; those are not in the closed vocabulary (168)" is answered: the eight
     settings sections fold with the heading variant of `Disclosure`; tabs and a split page stay out of the closed vocabulary.
     The paragraph on the heading variant (about lines 249 to 254) names the configuration form as a user, in one sentence.
   - The pages that describe the configuration page or the form kit are found by a search of `doc/specification/configuration.adoc`,
     `doc/specification/web-app.adoc`, `doc/specification/rest-api.adoc` (the owner point 168 of the decided-completion list)
     and `web-app/README.adoc` for the page's sections, the folding or the owner point 168 (HYPOTHESIS: at least the last
     two carry a sentence to update); each statement found is made true or dropped with its reason.
   - The load rule of `AGENTS.md` holds: the documentation skills are loaded before the first documentation edit.
   - Skills: pm-documents:ref-asciidoc, pm-documents:ref-documentation
   - Persona: documenter
   - Done when (holds at `7ff3608` for what is not touched, and is checked at the pull request head for what is): every
     correction of deliverable 1 is made or dropped with its reason, and for each of the five statements the new text is read
     against the workflow file, the sweep artifact contract or the cited source and agrees with it; the configuration form
     renders the eight sections folded and the three tables open by default, a section with an error opens by itself, and the
     other forms render as before; the sweeps cover the configuration page with every section open; the unit tests, the
     component tests, `npm run lint` and `npm run check` of `web-app`, the lint of `web-e2e` and the declared end-to-end
     subset pass; the AsciiDoc validation and the link check of `pm-documents:ref-asciidoc` report no new finding on the
     changed `.adoc` files; no workflow, no `.github/project.yml` and no dependency is changed.

## Standing Constraints

- Scope: documentation (deliverables 1 and 4), the form kit and one view (deliverable 2), and the end-to-end and component
  tests (deliverable 3). No workflow (the long lines of `e2e-sweeps.yml` stay: a workflow edit is a plan of its own), no
  dependency (the not-seen rendering checks that need other browser engines are the operator's own question), NOT
  `.github/project.yml`. The root `README.md` stays Markdown, everything else AsciiDoc, the skills Markdown as they are.
- Load before the first edit: the documentation skills (`pm-documents:ref-documentation`, `pm-documents:ref-asciidoc`,
  `pm-documents:ref-narrative-styles` and the persona `plan-marshall:persona-documenter`) for any page, and the project skill
  `/audit-notary-design` (with `svelte-core-bestpractices`, `modern-web-guidance` and `frontend-design`, which it loads) for
  deliverable 2: the rule of `AGENTS.md` and of `CLAUDE.md`.
- **Update the documentation the change touches (the operator's word of 2026-12-07).** A statement this plan corrects is
  corrected where it is made AND everywhere the repository repeats it: the agreement read of deliverable 1 and the search of
  deliverable 4 are part of the plan, and the pull request body lists, per statement, every file it was found in and what was
  done there.
- Read `doc/concepts/visual-design.adoc` before changing a token, a component or a view. Every `/api/v1` request is a row of
  `doc/specification/rest-api.adoc`: this plan adds none.
- Every statement about an external product, standard or law keeps the source it was checked against: `hidden="until-found"`
  and `beforematch` are described in the HTML specification and on MDN, and a sentence this plan writes about them cites the
  page it was read at, or does not make the claim. A figure comes from a run or a measurement the page cites, never from
  memory. The plan reads the text, not the line number: the lines named here are those of the read at `7ff3608`.
- The consumers of the form kit (deliverable 2, (g)) are enumerated, and each has a check: the eight other `SchemaForm` callers
  and the six other `Disclosure` users keep their output; the default of the new prop is off.
- `README.md` keeps the badges, the mascot and the licence text byte for byte.
- One pull request, under 100 files (the plan changes about 20 to 30, as a grep at outline decides). Branch
  `feature/configuration-fold-and-docs`. The plan may commit deliverable 1 and deliverable 2 separately inside the one pull
  request. The commit trailer is the one the lane resolves (`runbook_lane resolve`); the pull request body carries no
  "Generated with" footer.
- **Review and merge (the rule of `AGENTS.md`, Git Workflow, step 6):** the review bots stay on (no `skip-bot-review`). Every
  CodeRabbit comment is answered and resolved (step 5); a review-body finding is disposed through the lane's `review-gate
  --disposition`. The plan hands the pull request to the merge queue only when ALL of these hold: the checks are green, no
  thread is open, and `coderabbit` has reviewed THE HEAD THAT IS MERGED. **`review-gate` answering `merge_allowed: true` is not
  that proof**: it also answers it through the `review_complete_after_handling` credit of an EARLIER head (three pull requests
  of this epic merged that way: #115, #118 and #123). Read the head at the provider: CodeRabbit's summary comment on the pull
  request carries `coveredCommitId`; it must equal the head SHA that is merged. A commit pushed after the review (a fix for a
  comment included) makes the head a new one: re-trigger the review, wait for it, and read the marker again. If CodeRabbit
  cannot review that head (its rate limit, for example), the plan STOPS, reports the head, the covered head and the refusal, and
  asks the operator; it does not merge on an earlier head and does not wait for a waiver that nobody gave. A comment the plan is
  not 100 % sure about is not guessed: the plan stops there and reports it. The plan never touches `release.current-version`,
  never enables auto-merge any other way and never merges a second pull request.
- Where the project analyses its pull requests with Sonar (`runbook_lane resolve` reports `sonar: configured`): an open Sonar
  finding at the head is fixed in a pushed commit, or dismissed only on the operator's selection; the read at the head is
  reported as a number, with `unknown` for a failed read and never `0`.

## Claim Labels

- OBSERVED: the statements of deliverable 1 were read at `7ff3608` on 2026-12-08: `doc/development/README.adoc` (the sentence
  "the default target runs there only when that workflow is started by hand", lines 861 to 862, and the CI table row of
  `e2e-sweeps.yml`, lines 161 to 180: "It runs on no pull request, in no merge queue and on no schedule ... a run of about 40
  minutes"), `.claude/skills/e2e-sweep-findings/SKILL.md` (lines 18 to 19, "on a push `e2e-sweeps-sweeps`", and line 26 to 27, the
  `target` row), `doc/development/screenshot-critique.adoc` (lines 62 to 65, "kept in `.plan/temp/screenshot-critique/`", and
  lines 142 to 143, "the capture on file"), `doc/specification/rest-api.adoc` (lines 7891 to 7893).
- OBSERVED: the push run of `e2e-sweeps.yml` runs the matrix `["default","sweeps"]`, the default job has `continue-on-error` on
  a push — read at `.github/workflows/e2e-sweeps.yml` (the matrix and the `continue-on-error` expression, about lines 63 to 80);
  two push runs read on 2026-12-08, both `success`: `47956734685` (`ffe1075`) and `48026453758` (`7ff3608`); the default job
  ran 1,028 tests with 0 failed and the sweeps job 1,234 tests with 0 failed.
- OBSERVED: no file at `crop-config-repositories-390.png` is tracked — `git ls-files` at `7ff3608` lists no such path.
- OBSERVED: `repositories`, `rights` and `categories` are tables of the configuration category and the eight others are
  sections — read at `messages_en.properties` (`category.configuration.audit-notary.field.*`, the `help` and child keys
  decide the kind); the mock schema that the page reads was not located at staging.
- OBSERVED: `Disclosure` has a heading variant (`heading` 2 to 6) whose folded content is `hidden="until-found"` with
  `onbeforematch` — read at `web-app/src/lib/components/Disclosure.svelte`; it takes no id for the heading.
- OBSERVED: `SchemaField.svelte` renders a section as `<section aria-labelledby={sectionId}>` with a heading at level
  `headingLevel + depth` (min 6), then hint lines, an error line and the child fields in a keyed `{#each}`; `ConfigurationView.svelte`
  passes `headingLevel={3}` and `wide`; `SchemaForm` has nine callers (`ConfigurationView`, `ThreatModelSheet`,
  `RecipeWizardSheet`, `EntrySheet`, `NewDocumentSheet`, `DocumentSheet`, `CategoryEditorView`, `StagePanel`,
  `NewIncidentSheet`).
- OBSERVED: the configuration page measures 7,227 px (en) and 7,570 px (de) at 1440 px, 10,597 and 11,017 at 1024, 13,443 and
  13,702 at 390, with about 15 sections all open — read in `landings/PLAN-13.md` and the Watch 'PLAN-13 findings' of the epic
  ledger (a measurement of PLAN-13, not re-measured here).
- HYPOTHESIS: the fields of a folded section are still in the document, so a Playwright locator by label finds them but cannot
  act on them until the section is open, and an axe pass on a folded page does not read them — confirm/refute at
  `web-app/src/lib/components/Disclosure.svelte` (`hidden="until-found"`) and by one run of `web-e2e/tests/a11y-sweep.spec.js`
  (verify-at-outline).
- HYPOTHESIS: the component instance of a folded section survives a change of the value, because the children are keyed by
  pointer — confirm/refute at `web-app/src/lib/forms/SchemaField.svelte` § `{#each childNodes(node, form.root) as child
  (child.pointer)}` and by a test that saves and checks the state (verify-at-outline).
- HYPOTHESIS: `visual-design.adoc` and `rest-api.adoc` are the only pages that mention owner point 168 or the page's height;
  `configuration.adoc`, `web-app.adoc` and `web-app/README.adoc` carry none — confirm/refute with a search of the five files
  for "168", "7,300" and the section titles (verify-at-outline).
- HYPOTHESIS: other files repeat one of the three stale statements of deliverable 1(i) to (iii) outside the changed set — confirm/
  refute by the agreement read (verify-at-outline; the landings read only the files named).
- Verify-first clause: before it edits a page, the plan reads the text named above at the pull request's base. A correction
  whose premise no longer holds is dropped and listed with the reason, not made. A title of the eight that the schema does not
  carry as a depth-0 section is reported to the operator before the fold is written.

## Expected Surface

- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `doc/development/screenshot-critique.adoc`
- OBSERVED: `doc/specification/rest-api.adoc`
- OBSERVED: `.claude/skills/e2e-sweep-findings/SKILL.md`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaField.svelte`
- OBSERVED: `web-app/src/lib/components/Disclosure.svelte`
- OBSERVED: `web-app/src/lib/views/configuration/ConfigurationView.svelte`
- OBSERVED: `web-app/src/lib/forms/SchemaForm.test.ts`
- OBSERVED: `web-app/src/lib/views/configuration/configuration.test.ts`
- OBSERVED: `web-e2e/tests/configuration.spec.js`
- OBSERVED: `web-e2e/tests/helpers/configuration.js`
- OBSERVED: `web-e2e/tests/a11y-sweep.spec.js`
- OBSERVED: `web-e2e/tests/theme-readability.spec.js`
- HYPOTHESIS: `web-app/src/lib/views/configuration/leave.test.ts`, `web-app/src/lib/views/configuration/settings.test.ts`,
  `web-app/src/lib/views/configuration/review.test.ts` (verify-at-outline: the tests that act on a field of the eight sections)
- HYPOTHESIS: `web-e2e/tests/mobile.spec.js`, `web-e2e/tests/forced-colors.spec.js`, `web-e2e/tests/helpers/directory.js`
  (verify-at-outline: the specs and helpers that reach those fields or the configuration page)
- HYPOTHESIS: `doc/specification/configuration.adoc`, `doc/specification/web-app.adoc`, `web-app/README.adoc` (verify-at-outline:
  only if the search of deliverable 4 finds a statement to correct)

## Dependencies and Sequencing

- Depends on: none
- Overlaps with: none (the queue holds no other live row).
- Adjacent to: `.github/workflows/e2e-sweeps.yml` (the source of 1(a) and 1(b), read and not edited);
  `web-e2e/tests/helpers/a11y.js` and the phone pass of `a11y-sweep.spec.js` (the guard for the coarse pointer and the comment
  at `a11y.js:48` stay with the Watch 'The phone pass does not assert the coarse pointer': `a11y-sweep.spec.js` is touched here
  only to open the folded sections of the configuration page, not to change the phone pass); the focus ring of the first list
  column of `TriagePage.svelte`, the 'Add row' naming of `TableField.svelte` and the zone hint of `DateTimeField.svelte` (the
  PLAN-13 findings, decided: no plan now) and the Owner-role 'The list could not be loaded.' note (unexamined), none of which
  this plan touches; the merge-head gap in plan-marshall's `review-gate` is a lesson, not a file here.

## Hand-Off Command

```text
/plan-marshall-runbook-lane plan=.plan/orchestrator/quality-improvements/plans/PLAN-22-docs-and-config-fold.md
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates
and edits NO file under `.plan/orchestrator/` other than its own
`inbox/{sender}-{seq}` message — the orchestrator owns every other ledger write — and reports
its outcome through its PR and its inbox message. The inbox exception's qualifiers and the
sole sanctioned write mechanism are stated in
`persona-plan-orchestrator/standards/orchestration-model.md` § Ledger Write-Boundary.
