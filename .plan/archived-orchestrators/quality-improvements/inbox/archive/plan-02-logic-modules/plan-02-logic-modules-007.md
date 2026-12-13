envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:24Z

# Candidate lesson: invented verb `qgate query` on manage-findings (script failure)

Source: script-failure cluster, notation `plan-marshall:manage-findings:manage-findings`, marker class
`[ERROR] ... script_failure`, failure_kind argparse_rejection, exit_code 2. First seen 2026-11-29T22:12:22Z, right
after the 4-plan q-gate-validation dispatch returned.

## Detail

`query` is not a registered verb for `manage-findings qgate`; registered verbs are add, clear, list, resolve,
resolve-by-rule, resolve-evidenced.

## Candidate rule

Verb-paraphrase recurrence: read Q-Gate findings with `manage-findings qgate list --plan-id P --phase PH`
(optionally `--resolution pending`). No `query` verb exists.
