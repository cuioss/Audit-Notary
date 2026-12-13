envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:31Z

# Candidate lesson: `--number` instead of `--deliverable-number` on manage-solution-outline get-deliverable (script failure)

Source: script-failure cluster, notation `plan-marshall:manage-solution-outline:manage-solution-outline`, marker class
`[ERROR] ... script_failure`, failure_kind argparse_rejection, exit_code 2. Seen 2026-11-29T22:18:13Z at the start of
the first phase-5-execute envelope (TASK-001).

## Detail

`--number` is not declared for `get-deliverable`; declared flags are `--deliverable-number` and `--plan-id`.

## Candidate rule

Typed-ID flag recurrence: `manage-solution-outline get-deliverable --plan-id P --deliverable-number N`. The
execute-task workflow text that leads an agent to read a deliverable could quote the exact invocation.
