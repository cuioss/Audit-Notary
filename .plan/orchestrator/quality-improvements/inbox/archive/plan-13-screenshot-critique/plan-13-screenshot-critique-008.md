envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T22:24:27Z

# Candidate lesson: architecture `--plan-id` placed after the verb (misplaced_router_flag)

**Source signal:** script-failure cluster `plan-marshall:manage-architecture:architecture` (argparse_rejection).
**Component (suggested):** plan-marshall:manage-architecture.

## Defect

During phase-5-execute (TASK-1, the read-only critique) a content search was issued as
`architecture search --content --pattern addLabel --plan-id plan-13-screenshot-critique`. `--plan-id` is a top-level
router flag of `architecture.py`; `search` does not declare it, so the call was rejected with
`error: misplaced_router_flag` (exit 2) and the search did not run.

## Evidence

- Work log 2026-12-06T21:11:17Z (112ce5): script_failure notation=plan-marshall:manage-architecture:architecture
  exit_code=2 failure_kind=argparse_rejection.
- Script log 21:11:17Z (8e139b): args `search --content --pattern addLabel --plan-id plan-13-screenshot-critique`;
  stderr "unrecognized arguments: --plan-id ... note: --plan-id is a top-level flag and belongs BEFORE" the verb.

## Corrective action

Put router flags before the verb:
`architecture --plan-id {plan_id} search --content --pattern P`. Consult the script's canonical-invocation block for
the flag position rather than appending `--plan-id` by rote at the end of the call.
