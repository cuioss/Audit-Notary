envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:26:14Z

# Candidate lesson: script-failure cluster on plan-marshall:manage-status:manage-status

- Source: `manage-logging signal-scan --plan-id asciidoc-preview-tables` (Signal 3), marker class `[ERROR] ... script_failure`
- Notation: `plan-marshall:manage-status:manage-status`
- Run-wide signal-scan totals: 5 notations, 6 `script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications

## What is known

The finalize dispatcher characterised the Signal 3 failures of this run as mostly argparse / flag-shape rejections.
The per-line text was not extracted by this leaf; the rejected argv is in the plan work log under the
`script_failure` lines for this notation. A plausible candidate on this script is `mark-step-done` landing `done` on a
stored `skipped` without `--force` (an `error: conflict`, not an argparse rejection), which the finalize workflows
document; the log decides which it was.

## Candidate rule (to be confirmed against the log)

Quote `manage-status` verbs and flags from its canonical-invocation block; for `mark-step-done` over a step the
dispatcher may already have recorded, pass `--force` as the finalize step contract prescribes.
