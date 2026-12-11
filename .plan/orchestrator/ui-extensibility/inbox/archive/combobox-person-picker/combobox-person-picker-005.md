envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:43:30Z

## Candidate lesson: content searches cannot see .svelte, .properties, scenario JSON or .claude, and the plan paid for it in loop-backs

**Proposed component**: `plan-marshall:manage-architecture` (search --content), category `improvement`, confidence high.

**Source signals**: `plan_efficiency` (4-plan 2.09M tokens; plan total 7.6M against the 2.5M error anchor of multi_module + feature), `chat_history_analysis` (three outline/plan loop-backs), `llm_to_script_opportunities` (the same gap reported 7 times), `request_result_alignment` (6 undeclared files, 5 fix tasks).

**What happened**: The architecture inventory does not index `.svelte`, `.properties`, the web-mock scenario JSON or `.claude/**`, and the leaves had no Grep (Bash grep is forbidden by the project). Refine, three q-gate passes, phase-4-plan and TASK-8 each reported the gap and fell back to reading files one by one or to a manual "mandatory search" task step. The gaps were found one pass at a time: the `PersonsView.svelte` caller, the `web-app.adoc` statement, the mapping row, the e2e subset. Execute then found 8 unit tests in 3 undeclared files (`SchemaForm.test.ts`, `errors.test.ts`, `table.test.ts`) plus the scenario fetch, which needed TASK-14 to TASK-18.

**Candidate rule**: let `architecture search --content` take explicit include globs for project trees outside the module inventory (read-only, same response contract), or have the outline sweep the users of a replaced component through such a search before the q-gate. For a component swap, the outline should list every test that drives the old control, not only the e2e specs.
