envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:26:06Z

# Candidate lesson: script-failure cluster on plan-marshall:manage-findings:manage-findings

- Source: `manage-logging signal-scan --plan-id asciidoc-preview-tables` (Signal 3), marker class `[ERROR] ... script_failure`
- Notation: `plan-marshall:manage-findings:manage-findings`
- Run-wide signal-scan totals: 5 notations, 6 `script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications

## What is known

The finalize dispatcher characterised the Signal 3 failures of this run as mostly argparse / flag-shape rejections.
A known recurrence signature on this script is `--resolution` versus `--status` and the missing `--phase` on `qgate`
verbs (persona-plan-marshall-agent, recurrence signatures). The per-line text was not extracted by this leaf; the
rejected argv is in the plan work log under the `script_failure` lines for this notation.

## Candidate rule (to be confirmed against the log)

Quote `manage-findings` flags from its canonical-invocation block; check whether the rejection matches the known
`--resolution`/`--status` or missing `--phase` signature, and if so reinforce the existing guidance rather than add a
new lesson.
