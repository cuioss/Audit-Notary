# PLAN-20: Leftovers — the majors, false claims and cannot-fail tests that no other staged plan carries (the standing leftover plan of decision (ak))

epic: ui-extensibility
workstream: WS-09

> Staged plan spec — one shippable unit of work, ready for `/plan-marshall` hand-off.
> Lives at `plans/PLAN-20-leftovers.md` and is queued as one row file, `queue/PLAN-20.json`.
> The orchestrator EMITS the command below; it never launches the plan inline.
> This spec is SELF-SUFFICIENT: the emitted command is a one-line pointer and carries no brief.

## Objective

This is the standing leftover plan of the epic (`epic.md` § Decisions (ak), operator, 2026-12-13): a major defect, a
false claim or a test that cannot fail, which a landing analysis, an issue gather or a review left without an owner and
which fits the surface of no other staged plan, is appended here as one more deliverable while the plan is staged, so
that the review bot's hourly limit on pull requests is spent on few, fuller plans. Minors and infos are not appended;
they stay in the landing record. Once the plan is launched it keeps its size, and the next leftover goes to the next
fitting staged plan or to a successor of this one.

It starts with two items, each re-read at `c0cf02f` (main after #149):

- **A shell test that cannot fail.** `web-app/scripts/dev-server.test.sh:266-277` tests that a `ps` which cannot answer
  is not read as the absence of the process, against a LIVE process of the user. For a live process `kill -0` succeeds
  and the stop script returns before `dev_server_pid_exists` matters, so the test also passes against code that ignores
  the `ps` status. The input that tests the rule is a process that has ended, with the failing `ps`.
- **Two pages that give different test counts.** `web-e2e/README.adoc:14-16` says the default target holds 1,030 tests
  and the sweep target 1,248; `doc/development/README.adoc:765,777,785-787` says 2,239 in all, 1,005 for the default
  target and 1,234 for the sweeps, in present tense, from a listing of 2026-12-01 (1,030 + 1,248 is 2,278, not 2,239).

## Deliverables

1. **The failing-`ps` case of `dev-server.test.sh` tests the rule it names** (`web-app/scripts/dev-server.test.sh`;
   origin: the closed epic `quality-improvements`, PLAN-21 residue (b), carried over 2026-12-13 and corroborated by
   reading at `c0cf02f`):
   - Replace the process of the case at `:266-277`, a live process of the user, by the PID of a process that has ended
     (start a short process and wait for it, so that the PID is dead and not reused within the test), with the same
     failing `ps` stub (`exit 2`). Assert status 1, no word `stale` in the output, and the PID file kept.
   - Keep the live-process case as a second case under its own name only if it tests something else; otherwise remove
     it.
   - Show once, in the progress record, that the new case fails when `dev_server_pid_exists` in
     `web-app/scripts/dev-server.sh` is temporarily changed to ignore the `ps` status (`[ -n "$listed" ]` alone), and
     that the file is restored afterwards.
   - Skills: plan-marshall:ref-code-quality
   - Persona: implementer
2. **One source for the test counts of the end-to-end suite** (`web-e2e/README.adoc`, `doc/development/README.adoc`):
   - Read the counts with `npx playwright test --list` in `web-e2e/` for the default target
     (`--project=desktop --project=phone`) and the sweep target (`--project=sweeps`), and the total.
   - Both pages state the same figures, each with the date of the listing and the command that produced them; or a
     page states none and links to the other. The sentence at `doc/development/README.adoc:777` and the figures at
     `:765` and `:785-787` are written in the past tense of their date or updated together with the README's.
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
3. G then a digit from 1 to 4 goes to the lens while the focus is in the practice sheet, and does not set an answer
   - Skills: plan-marshall:ref-code-quality
   - Persona: implementer
4. Three statements about the keyboard are wrong: the Tooltip focus rule for a dialog opened by a key, and the reserved Alt keys
   - Skills: pm-documents:ref-documentation, pm-documents:ref-asciidoc
   - Persona: documenter
5. False citations PLAN-02 left behind: two rule numbers in code comments, one source, one definition (residue of PLAN-02's landing, layer 3, re-read at f1013f4)

## Standing Constraints

- **No dependency is added.** No change to `.github/project.yml` or to `release.current-version`.
- Load the documentation skills first for deliverable 2 (`pm-documents:ref-documentation`,
  `pm-documents:ref-asciidoc`, the persona `plan-marshall:persona-documenter`).
- The shell tests are run by hand (`bash web-app/scripts/dev-server.test.sh`); no CI job runs them, and this plan adds
  none (the epic's decision of 2026-12-08, carried over from `quality-improvements`).
- Every statement about an external product cites the page it was read at (`AGENTS.md`): a comment of the shell scripts
  that explains reliance on a tool's behaviour (`ps`, `kill`) names the page or is dropped.
- At most 100 files in the pull request (the plan changes about 3). Builds through the registered build server.
- **Review and merge (AGENTS.md, Git Workflow, step 6):** the review bots stay on. The plan hands the pull request to
  the merge queue only when the checks are green, no thread is open and `coderabbit` has reviewed THE HEAD THAT IS
  MERGED, read at the provider; otherwise it stops and reports.
- **Sonar:** an open finding is either fixed in a pushed commit or DISMISSED ONLY ON THE OPERATOR'S SELECTION.
  - The question tool names each key, and the progress record records `operator-selected: {issue-key}: {reason}`.
  - The dismissal is sent through
    `plan-marshall:workflow-integration-sonar:sonar_rest transition --issue-key {key} --transition {falsepositive|wontfix}`.
  - The gate reads the open-finding count at the head: `unknown` for a failed read, never `0`.

## Done when

- The failing-`ps` case of `dev-server.test.sh` runs against a PID that has ended, asserts status 1, no `stale` and the
  PID file kept, and the progress record shows it failing against the changed `dev_server_pid_exists` and passing again
  after the restore.
- `web-e2e/README.adoc` and `doc/development/README.adoc` give the same counts for the default target, the sweep target
  and the total, each dated and with its command, or one of them gives none and links to the other.
- The AsciiDoc validation and link check of `pm-documents:ref-asciidoc` report no new finding on the changed pages.
- The Sonar open-finding read at the head is `0` or every key is operator-selected; a failed read is `unknown`; A unit test presses G and then 1 with the focus inside the practice sheet and asserts that the go-to-lens act ran and that no answer changed; the test fails at ab45d15, where the sheet's own listener answers the question and the registry then drops the completing key (shortcuts.ts:571-577 and :583-584). A digit pressed alone in the practice sheet answers the question in focus as before, and G then 5 goes to its lens as before; both arms hold at the head after the change; web-app/README.adoc:210 and the Tooltip.svelte comment at :63-66 say that a dialog opened by a key shows the tooltip of its first act and that its first Escape dismisses the tooltip, as keyboard.spec.js:34-44 pins, and that only a dialog opened by a click or a tap shows none; doc/concepts/visual-design.adoc:793 lists Alt+ArrowLeft, Alt+ArrowRight and Alt+Home, the three that shortcuts.ts:97-99 reserves; the three places are re-read and give one rule; the table of AUN-WEB-4, Choosing the Component (web-app.adoc:214-219) now numbers the array rule 13 and the plain-data rule 14 after PLAN-02 inserted rule 2, while schema.ts:276 and :303 cite rule 13 for plain data and tables, and table.test.ts:79, TableField.svelte:14 and DataTable.svelte:19 cite rule 12 for the DataTable; after the plan each comment cites the number of the row it describes, checked by reading the row the comment names; doc/concepts/terms.adoc:128 lists the targets of a tag catalog as the concept and AUN-DIR-4 do (persons and documents) or says that catalog entries are the library's target and not the application's; choices-and-catalogs.adoc:368-370 attributes the sentence 'a name the application maps to its own icon set' to the library concept directory-and-catalogs.adoc, because GDR-DIR-10 in git-directory.adoc does not contain it

## Claim Labels

- OBSERVED: the case 'a ps that cannot answer is not read as the absence of the process: the record stays' runs the stop
  script against `PLAIN_PID`, a live process of this user, with a `ps` stub that exits 2, and expects status 1 and the
  record kept (`web-app/scripts/dev-server.test.sh:266-277`, read at `c0cf02f`).
  - verdict: corroborated | checked_at: c0cf02f | by: ui-extensibility/analyze | rescoped: n/a | evidence: dev-server.test.sh:266-277 runs the stop script against PLAIN_PID, live (assert_alive at :276), ps stub exit 2, expects status 1 and the record kept; re-read at c0cf02f
- OBSERVED: `web-app/stop.sh:54-66` calls `dev_server_is_foreign` first and `dev_server_may_signal` (`kill -0`) after it,
  so for a live process the result does not depend on `dev_server_pid_exists` (`web-app/scripts/dev-server.sh:107-111`,
  read at `c0cf02f`).
  - verdict: corroborated | checked_at: c0cf02f | by: ui-extensibility/analyze | rescoped: n/a | evidence: stop.sh:54-66 calls dev_server_is_foreign then dev_server_may_signal (re-read); the leaf read that kill -0 succeeds for a live process so pid_exists is not reached (is_foreign body not re-read by the orchestrator)
- OBSERVED: `web-e2e/README.adoc:14-16` says 1,030 tests for the default target and 1,248 for the sweep target;
  `doc/development/README.adoc:777` says 'The two sweeps are 1,234 of the 2,239 tests' and `:785-787` names the listing
  of 2026-12-01 (read at `c0cf02f`).
  - verdict: corroborated | checked_at: c0cf02f | by: ui-extensibility/analyze | rescoped: n/a | evidence: web-e2e/README.adoc:14-16 says 1,030 and 1,248; doc/development/README.adoc:777 says 1,234 of the 2,239, :785-787 the listing of 2026-12-01 (re-read)

## Expected Surface

- OBSERVED: `web-app/scripts/dev-server.test.sh`
- OBSERVED: `web-app/scripts/dev-server.sh` [append]
- OBSERVED: `web-e2e/README.adoc`
- OBSERVED: `doc/development/README.adoc`
- OBSERVED: `web-app/src/lib/components/shortcuts.ts`
- OBSERVED: `web-app/src/lib/components/shortcuts.test.ts`
- OBSERVED: `web-app/src/lib/views/samm/sheets.test.ts`
- OBSERVED: `web-app/README.adoc`
- OBSERVED: `web-app/src/lib/components/Tooltip.svelte`
- OBSERVED: `doc/concepts/visual-design.adoc`
- OBSERVED: `web-app/src/lib/forms/schema.ts`
- OBSERVED: `web-app/src/lib/forms/table.test.ts`
- OBSERVED: `web-app/src/lib/forms/TableField.svelte`
- OBSERVED: `web-app/src/lib/forms/DataTable.svelte`
- OBSERVED: `doc/concepts/terms.adoc`
- OBSERVED: `doc/concepts/choices-and-catalogs.adoc`

## Dependencies and Sequencing

- Overlaps with: none of the staged plans (the corpus surface read at the staging found no shared path).
- Adjacent to: the other residue deliverables the epic placed on 2026-12-13 by decision (ak): PLAN-02, PLAN-03 and
  PLAN-17 carry the documentation majors of PLAN-18's and PLAN-15's landings; this plan carries what fitted none of
  them. Only a STAGED plan can be extended: a leftover that arrives after this plan is launched goes to the next fitting
  staged plan.

## Hand-Off Command

```text
/plan-marshall task="implement .plan/orchestrator/ui-extensibility/plans/PLAN-20-leftovers.md"
```

## Write-Boundary

The plan implementing this spec touches only its own repository source and tests. It creates and edits NO file under
`.plan/orchestrator/` other than its own `inbox/{sender}-{seq}` message — the orchestrator owns every other ledger
write — and reports its outcome through its PR and its inbox message. The inbox exception's qualifiers and the sole
sanctioned write mechanism are stated in `persona-plan-orchestrator/standards/orchestration-model.md` § Ledger
Write-Boundary.
