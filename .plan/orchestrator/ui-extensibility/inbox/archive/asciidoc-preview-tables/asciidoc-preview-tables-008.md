envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:25:58Z

# Candidate lesson: script-failure cluster on plan-marshall:manage-architecture:architecture

- Source: `manage-logging signal-scan --plan-id asciidoc-preview-tables` (Signal 3), marker class `[ERROR] ... script_failure`
- Notation: `plan-marshall:manage-architecture:architecture`
- Run-wide signal-scan totals: 5 notations, 6 `script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications

## What is known

The finalize dispatcher characterised the Signal 3 failures of this run as mostly argparse / flag-shape rejections.
The per-line text was not extracted by this leaf (the plan work log is about 430 KB with no marker filter on
manage-logging `read`); the rejected argv is in the plan work log under the `script_failure` lines for this notation.

## Candidate rule (to be confirmed against the log)

Quote `architecture` verbs and flags (`files`, `which-module`, `find`, `search --content`, `resolve`, `enrich ...`)
from its canonical-invocation block or `--help`; do not extrapolate flag names from workflow prose. If the same
rejection recurs across plans, fix the prescribing workflow doc.
