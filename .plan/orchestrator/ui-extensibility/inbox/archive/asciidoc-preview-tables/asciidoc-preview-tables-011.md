envelope_version=1
sender_type=plan
sender_id=asciidoc-preview-tables
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T13:26:22Z

# Candidate lesson: script-failure cluster on plan-marshall:workflow-integration-git:git-workflow

- Source: `manage-logging signal-scan --plan-id asciidoc-preview-tables` (Signal 3), marker class `[ERROR] ... script_failure`
- Notation: `plan-marshall:workflow-integration-git:git-workflow`
- Run-wide signal-scan totals: 5 notations, 6 `script_failure` lines, 0 `[FAILED]`, 0 no-progress reclassifications

## What is known

The finalize dispatcher characterised the Signal 3 failures of this run as mostly argparse / flag-shape rejections.
The per-line text was not extracted by this leaf; the rejected argv is in the plan work log under the
`script_failure` lines for this notation. This run went through several push rounds (two review-fix rounds after the
first PR head), so the failing call may sit in the commit/push or branch-sync verbs.

## Candidate rule (to be confirmed against the log)

Quote `git-workflow` verbs and flags (including whether the verb declares `--plan-id`) from its canonical-invocation
block; never append `--plan-id` by rote. If the rejection recurs across plans, fix the prescribing workflow doc.
