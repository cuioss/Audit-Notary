envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:48Z

# Candidate lesson: `--plan-id` placed before the verb on architecture search (script failure)

Source: script-failure cluster, notation `plan-marshall:manage-architecture:architecture`, marker class
`[ERROR] ... script_failure`, failure_kind argparse_rejection, exit_code 2. Seen 2026-11-29T22:42:14Z in phase-5-execute
envelope 1 (TASK-004, searching for wording to change).

## Detail

The rejected call was
`architecture.py --plan-id plan-02-logic-modules search --content --pattern 'Log in|logged in|logging in|Document types|categories\.types|Dokumenttypen'`.
The `--plan-id` flag sits before the `search` verb; the architecture script does not take it at that position (it is
not a router-level flag there, unlike the `ci` router).

## Candidate rule

Router-scoped vs verb-scoped `--plan-id` recurrence: consult the script's canonical invocation block for whether and
where it accepts `--plan-id`; for `architecture search --content --pattern P` pass no pre-verb `--plan-id`.
