# Landing Analysis: PLAN-13 — The screenshot critique of the landed kit and views, run once over the final state

epic: quality-improvements
workstream: WS-01
pr: #113 (https://github.com/cuioss/Audit-Notary/pull/113)

> Landing record for PLAN-13, shipped 2026-12-06 as #113 (`fd0e7593710632429a4b5571fd0a5abf07a85a2f`, squash through the merge queue). Written by the `analyze` inbox scan from the landing message `plan-13-screenshot-critique-015.md` after the facts were checked against git, the provider (through the CI abstraction) and the merged files. A pasted or filed claim is a lead, never a fact. Lane: `plan-marshall` (plan `plan-13-screenshot-critique`, harness `claude`, model `claude-sonnet-5-5`, effort `low`, plugin and executor `0.1.2248`).

## Deliverable Fidelity vs Spec

The spec has three deliverables; the lane's outline carried two (`deliverables_total=2`), so the landing's "2 of 2" is not the spec's count. The three are all met as one page plus four filed findings, with the shortfalls of layer 2 below.

| Deliverable (spec) | Verdict | Evidence |
|--------------------|---------|----------|
| 1. The screens are captured, every one the epic touched | shipped-modified | the page states 83 rows (79 inside the shell, 4 outside), 3 widths, 2 themes, 2 languages, 996 of 996 captures, Chromium only, no row missing (`doc/development/screenshot-critique.adoc`, "What Was Looked At"); the population is `sweep-views.js` (79 + 4 = 83, counted by the leaf, re-read in the page). The 996 captures themselves are NOT in the repository and are gone with the plan worktree. |
| 2. Each screen is judged; the owed points are answered | shipped-modified | nine numbered points and six "Further Points" answer the owed list, with the answers "Seen, fine", "Seen, defect", "Not seen". Eight of them carry an answer outside the spec's three (see layer 2). |
| 3. The result is recorded where the orchestrator can route it | shipped-as-specified | four finding messages (`-001` to `-004`), the page `doc/development/screenshot-critique.adoc` (+196) and one link line in `doc/development/README.adoc` (+1); `git diff 8c9e8d2 fd0e759` lists only those two files, so no file of `web-app/`, `web-e2e/` or `web-mock/` changed (Done-when met, re-read). |

## Three-Layer Analysis

The landing was read on three layers by one read-only leaf (`execution-context-level-3`, one leaf per landing, as the verb requires, so that this landing's read shares no context with another), by reading only: no build, no test run, no write. The leaf returned 30 findings (0 blocker, 1 major, 20 minor, 9 info) and 10 conformance rows. The orchestrator re-read the points marked below against `fd0e759` and `main` before recording them. The leaf disclosed one deviation: to see whether captures were committed it ran `git ls-tree` on `fd0e759`, which listed tracked `.plan/` file names (no `.plan/temp` entry) and opened no `.plan/` content; it read neither the plan nor the inbox, so it could not check the four filed findings against their capture names.

- **Dispatch:** one read-only leaf per landing — reason: reading the merged page against the spec's nine-plus owed points and against the code it names is the depth the dispatch rule exists for, and the PLAN-13 landing arrived together with 14 other messages.
- **Verdict:** layer 1 findings (4 minor, 2 info, all refuted premises of the spec's authoring); layer 2 findings (13 minor, 4 info, 2 not shown by reading); layer 3 findings (1 major, 4 minor, 3 not shown by reading).

### Layer 1 — Specified

| Finding | Claim | Verdict | Polarity | Evidence (file:line) |
|---------|-------|---------|----------|----------------------|
| L1-1 | "no source file of `web-app/` or `web-e2e/` is changed" holds | checked | confirms | `git diff 8c9e8d2 fd0e759` (two docs files); re-read |
| L1-2 | the population (79 + 4 = 83 rows, 996 captures) is consistent with `sweep-views.js` | checked | confirms | `web-e2e/tests/helpers/sweep-views.js` (counted by the leaf; the page's own table states the same figures) |
| L1-3 | the spec fixes the population to the 83 page-load rows but also asks for "every screen the epic touched" and for dialogs, sheets and in-flight states, which are no rows there: the Done-when can pass while they stay unnamed | checked | refutes | the spec, Deliverable 1; not a file defect |
| L1-4 | the spec asks that PLAN-12's swaps (`Link touchTarget` in about 15 files, `GridTable`, `Dumbbell`, `CheckboxGroup`) be answered "fine" or "defect", though a source refactor is not established by a screenshot | checked | refutes | the spec, Deliverable 2 |
| L1-5 | the spec says captures stay in `.plan/temp` and are not committed, yet each finding message must name the capture's file: the record and the inbox cite files that vanish with the worktree | checked | refutes | the spec, Deliverable 3; the effect is layer 3 L3-1 |
| L1-6 | the spec asks for container-query layouts "at widths between 1440 and 390 px" but names no step, theme or language for that sweep | checked | refutes | the spec, Deliverable 2 |

**Layer 1 verdict:** findings — 4 minor, 2 info. The premises of the spec were sound on the facts (population, surface) and under-specified on evidence that outlives the worktree.

### Layer 2 — Implemented

| Deliverable | Code trace | Test that can fail | Unexplained file / unborne claim | Verdict |
|-------------|------------|--------------------|---------------------------------|---------|
| 1 captures | the page, "What Was Looked At" | none (a record) | the 996 captures are not in the repository | checked |
| 2 owed points | the page, points 1-9 and "Further Points" | none (a record) | see the list below | checked |
| 3 record and findings | `doc/development/screenshot-critique.adoc`, `doc/development/README.adoc:107` (the link, resolves) | none (a record) | none; the narrative's "four defects" is three defects and one measurement | checked |

What the diff does not bear out or the record answers badly (each re-read at the page unless stated; all minor unless marked):

- **Point 1 (UA-110), code bears it out** — `TriagePage.svelte:209-216`: `.triage__column--list` sets `overflow-y: auto` and no `padding-inline-start`; `--focus-ring` is a 4 px ring (`tokens.css:199`); both re-read. The captures behind "the nine views, both themes" are not in the repository (not shown by reading).
- **Point 9 and the zone hint, code bears them out** — `TableField.svelte:133-155` passes neither `addLabel` nor `rowName`; `DataTable.svelte:218` falls back to `form.table.add` ("Add row", `messages_en.properties:358`; "Edit row {number}" `:360`, "Remove row {number}" `:364`); `DateTimeField.svelte:72` appends `form.date.zone` to every non-`date` field. Re-read. That "Record a notice" says it six times is not checkable by reading.
- **Answers outside the three the page itself defines** ("seen, fine", "seen, defect", "not seen" with the reason and the check): point 2 reads "Seen" and says the swaps were "not measured one by one" (neither fine nor defect); point 7 "Seen, for the owner's choice"; "Not looked at" for the accepted limit; the spec's own wording of the owed list invited the first two.
- **Point 3 (dark theme) reads "Seen, fine"** while its own row records a white diagram background on `threat-models.model` that "was not checked", and the closing list then drops it as "not handed on": the row's evidence argues against "fine" (re-read).
- **Point 8 reads "Seen, fine"** while the row records a break inside "audi/t" at 1440 px and a probe that timed out, and cites `crop-config-repositories-390.png` as "the capture on file", which no longer exists (re-read).
- **A seen error with no disposition**: "The list could not be loaded." under Owner role on the configuration page, cause not examined, is in none of the four findings and not in the "not handed on" list (re-read; finding `-003` carries it as a side remark).
- **"Further Points": the blur-then-live row is "Not seen" without a settling check**, which the page promises in its lead (lines 11-12); the page's list of checks names points 4 and 6, the screen reader and the `Toggle`, not this one.
- **Point 5 rests on a 10 px-step sweep outside the 996 captures** described without views, themes, languages or a file: not checkable by reading. The breakpoints it names (599 px, 767 px) were not re-read by the orchestrator (the leaf cites `PracticeSheet.svelte:893`, `EvidenceEditor.svelte:356`, `RecipeWizardSheet.svelte:566`).
- **Point 7 names no section** a person would fold with `Disclosure`: it gives the page heights and leaves the choice to the owner, as the spec asks (the owner's choice), though it does not list which of the 15 sections it would fold.
- **Two points of the spec's own owed list were not on the page at all**: PLAN-11 residue (f), delivered to the plan's mailbox by the orchestrator (`quality-improvements-001.md`, `delivered_unconsumed`): the quoting sentence `documents.value.quoted` and the `TrendLine` value size. The page does not mention either.

**Layer 2 verdict:** findings — 13 minor, 4 info, 2 not shown by reading.

### Layer 3 — Correct

| Defect | File:line | Triggering input | Effect | Severity |
|--------|-----------|------------------|--------|----------|
| L3-1 | `doc/development/screenshot-critique.adoc:62-64` | a reader of `main` opens the path the page names | the page says `capture.mjs`, the captures and the probe data are "kept in `.plan/temp/screenshot-critique/`"; they lived only in the plan worktree's git-ignored `.plan/temp`, `branch-cleanup` removed it, and `git ls-tree fd0e759` lists no `.plan/temp` path (re-read): the record points to evidence that cannot be opened, and CodeRabbit's review (finding 434736) had asked for the script to be committed or the claim to be dropped | major |
| L3-2 | `doc/development/screenshot-critique.adoc:2-5` | `asciidoc validate` | `:toclevels: 2` and no `:sectnums:`, against the two the skill asks for; the same deviation as the sibling `doc/development/README.adoc` (house style); the PR body leaves the box unticked and says so | minor |
| L3-3 | `doc/development/screenshot-critique.adoc:78` | a reader asks which suite | "passed after the run: 1167 tests in 203 s" names no suite and is not checkable by reading | minor |
| L3-4 | `doc/development/screenshot-critique.adoc:45` | a reader asks for the method | "None of the 996 captures showed sideways overflow, a page error or the wrong language" gives no method and no artefact | minor |
| L3-5 | `doc/development/screenshot-critique.adoc:11` | a reader counts the answers | the page defines three answers and its tables use five (see layer 2) | minor |

**Layer 3 not shown by reading:** L3-3 and L3-4 and the two external links (Playwright: Browsers, CSS Overflow Module Level 3), whose targets were not fetched. A run would be needed for none of them; a reader of the captures would be.

**Layer 3 verdict:** findings — 1 major (L3-1), 4 minor, 3 not shown by reading. A layer-3 defect is reported to the operator at once; it is never fixed inline; it becomes a staged fix only on the operator's word.

### Conformance to the Project's Own Rules

| Rule source | Rule | Verdict | Evidence |
|-------------|------|---------|----------|
| `AGENTS.md` | documentation is AsciiDoc, "Audit Notary" spelt as in the naming rule | conforms | `doc/development/screenshot-critique.adoc:1` |
| `AGENTS.md` | every statement about an external product, standard or law cites the source | conforms | lines 49-51 (Playwright: Browsers), line 91 (CSS Overflow Module Level 3); targets not fetched |
| `AGENTS.md` | do not add unverified statements | deviates | lines 62-64 (untrue), 142 ("capture on file"), 78, 45 |
| `pm-documents:ref-asciidoc` | header carries `:toclevels: 3` and `:sectnums:` | deviates | lines 2-5; shared with `doc/development/README.adoc` |
| `doc/development` house style | header, breadcrumb and `cols` tables as in `README.adoc` | conforms | lines 1-7 |
| `doc/development` house style | links resolve | conforms | `xref:README.adoc` (line 7) and `README.adoc:107` |
| `audit-notary-design` SKILL.md § 6 | widths, themes, languages and the five questions | conforms | the page, lines 29-42 and 66-72 |
| `audit-notary-design` SKILL.md § 6 | keep the capture script in `.plan/temp/` | conforms | it was kept there, then lost with the worktree (L3-1) |
| `CLAUDE.md` and the spec's constraints | change no production code, test, dependency, `.github/project.yml` or mock scenario | conforms | `git diff 8c9e8d2 fd0e759 --stat` |
| `AGENTS.md` | documentation work loads the three documentation skills first | not shown by reading | the PR body's unticked `asciidoc validate` suggests the validator was run |

## Minors kept here (no deliverable)

Which severities stay in this record is the plan profile's decision (`standards/plan-profiles/`, `orchestrator profile get`: the default profile). The layer-2 minors above (M-1 to M-13: the answers outside the three, point 3 "fine" beside its own doubt, point 8's missing capture, the unhandled error under Owner role, the missing check for blur-then-live, point 5's undescribed sweep, point 7 naming no section, "four defects"), the layer-3 minors L3-2 to L3-5 and the layer-1 minors L1-3 to L1-6 stay in this record. They are one page of one file (`doc/development/screenshot-critique.adoc`): if the operator wants the page corrected, one documentation edit takes the major L3-1 together with the minors that bear on it (see Follow-Ups).

| Finding | Severity | File:line |
|---------|----------|-----------|
| M-1 point 2 answered "Seen" (not one of the three) | minor | `doc/development/screenshot-critique.adoc:97` |
| M-2 point 3 "Seen, fine" beside its own unchecked doubt | minor | `:105` |
| M-3 point 8 "Seen, fine" with a lost capture | minor | `:139-142` |
| M-4 "The list could not be loaded." has no disposition | minor | `:135` |
| M-5 blur-then-live "Not seen" with no settling check | minor | `:170` |
| M-6 point 5 rests on an undescribed sweep | minor | `:118` |
| M-7 point 7 names no section to fold | minor | `:132` |
| M-8 "Seen, for the owner's choice" and "Not looked at" outside the three | minor | `:131`, `:181` |
| M-9 the narrative's "four defects", the page's "four findings", three defects | minor | `:187` |
| M-10 the margin column "fine" rests only on no page overflow | minor | `:161` |
| M-11 the `.summary` wide form is dead, filed as "not handed on" without the reason | minor | `:120` |
| M-12 PLAN-11 residue (f) not answered (the two points) | minor | the page, absent |
| M-13 the narrative's "2 of 2 deliverables" against the spec's three | info | the landing facts |

## Metrics and Anomalies

- Tokens: 14,265,623 (`total_tokens`); the plan's own retrospective gives 3.13M for the plan and 1.43M (46 %) for phase 6 (message `-012`).
- Duration: 7,697 s (about 2 h 8 min) wall; the 996 captures and the judgement are TASK-1; Maven was 65 % of all script time (2,422 s of 3,714 s).
- Anomalies, from the plan's ten candidate lessons (all promoted, see the follow-ups): `pre-push-quality-gate` ran four whole-tree builds in its first firing and four more when it re-fired after the review-fix commit, for a documentation-only footprint (`-012`); the verdict reader refused the documented `verify -Ppre-commit` row (`-005`); three of three phase hand-offs were self-transitioned and their metrics boundaries stamped late (`-006`); `manage-findings` was called with an invented `query` verb twice (`-007`) and `architecture` with a misplaced `--plan-id` once (`-008`); TASK-2 stopped with `missing_input` because TASK-1's returned result was stored nowhere and was re-dispatched with the verdicts typed in (`-011`); create-pr ticked a Test Plan box it had not run, then the plan unticked the validate box and said why (`-013`); every dispatch-boundary row lacks a step key (`-014`).

## Routing and Merge Behavior

- Review: Sourcery approved the head (`PRR_kwDOV1sVzM8AAAABcloKzw`, 2026-12-06T22:00:43Z) and its approval was acknowledged in a triage comment; CodeRabbit gave two inline comments on an earlier head (73166d, fixed in `f1b726f`, and 434736, partly accepted), both threads resolved. **CodeRabbit did NOT review the merging head**: the lane's report says it "refused a re-review of the final head with an account quota notice (about 39 minutes to reset)", and `ci checks status` reads `CodeRabbit NEUTRAL skipping` on #113 (re-read). The landing's merge barrier "read participation as complete, which proves participation only". This is the exact case of the rule the operator set on 2026-12-06 (handle-open item 3): a self-merging plan merges only when CodeRabbit has reviewed the merging head. #113 ran on the plan-marshall lane's barrier, which that rule does not yet govern (PLAN-15 carries the sentence for `AGENTS.md` and the runbook plans; the lane's barrier is plan-marshall's).
- The review numbers were re-read at the provider on 2026-12-06 (after the merge at ~22:31Z; the re-read is later than every provider record of the PR): `runbook_lane review-gate --pr-number 113` reports `unresolved_review_threads: 0`, `review_body_findings_total: 0`, `review_body_findings_handled: 0`, `merge_allowed: true`, `reason: all_handled`. The landing says total 1, handled 1: the plan's own findings store counted the Sourcery approval (`87bd6c`) as one `review_body` finding and handled it ("approval acknowledged"); the provider's parser counts none. A counting difference, not a false claim; `review_body_findings_handled` is not re-verified (the progress records were not read).
- CI/merge: 14 checks, `overall_status: success`, merged through the merge queue as `fd0e759`; no rebase conflict recorded; `CodeRabbit` is `NEUTRAL`.
- Sonar: the landing says `sonar_open_new_issues=n/a` (the `sonar-roundtrip` step was not selected by the manifest, so the plan made no read). Measured by this analysis: the issue search of the project for pull request 113 returned no issues; the quality gate read failed on the token, so the gate state is `unknown`, not clean.

## Reconciliation Actions

- [x] row `status` → `shipped` — `orchestrator queue --transition PLAN-13 --status shipped`
- [x] row `pr` stamped — `--set-row PLAN-13 --field pr --value 113`
- [x] row `landing` stamped — `--set-row PLAN-13 --field landing --value landings/PLAN-13.md`
- [x] row `plan_marshall_plan_id` stamped — `--set-row PLAN-13 --field plan_marshall_plan_id --value plan-13-screenshot-critique` (already stamped at the mailbox delivery)
- [x] epic.md narrative reconciled: Queue annotation, Decisions entry, Watches UA-110, owner points 168, 169 and 170 updated with the findings, the new Watch 'PLAN-13 findings', the Open Defect for the untrue sentence, PLAN-11 residue (f) kept open
- [x] 14 messages dispositioned and archived (`-001` to `-004` observed, `-005` to `-014` promoted), lessons `2026-12-06-22-001` to `-010` filed
- [x] resume anchor and `queue-view.md` (see the Decisions entry)
- [x] `archive-plan` last, after the landing message's archival

## Follow-Ups

Routing applied under the epic's default plan profile (`standards/plan-profiles/`): minors and infos stay in this record and a Watch carries them; nothing becomes a plan without the operator's word; a layer-3 defect is reported at once.

- **L3-1 (major):** reported to the operator in the `analyze` report. Not staged. A one-sentence correction of `doc/development/screenshot-critique.adoc:62-64` ("kept in `.plan/temp/`" is untrue), best taken with M-1 to M-5 as one documentation edit; options in the report.
- The four defects of the page (UA-110, the add row labels, the configuration page, the zone hint) are in the Watch 'PLAN-13 findings' and in the Watches they answer; no plan staged.
- PLAN-11 residue (f) (`documents.value.quoted`, `TrendLine`) is open: the mailbox message was never consumed.
- Ten candidate lessons promoted: nine are plan-marshall subjects for the operator's extraction (`2026-12-06-22-001` to `-009`), one is the project's (`-010`, a verification record names the check that settles each "not seen" point) for the next lessons sweep.
- Not seen by the page, with the check that would settle each, in the Watch 'PLAN-13 findings': Firefox and WebKit stacked heads, the wizard's disabled-reason frame, the filled `Button` in a block parent, the blur-then-live layout shift, screen-reader silence after blur, the Safari `Toggle` focusout.
