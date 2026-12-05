envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:12:01Z

# Candidate lesson: script failures in 4 notations (7 script_failure markers), one confirmed as an invented --limit flag

Source signal: script-failure clusters (`manage-logging signal-scan`): signal_3_count 4, by_class failed 0 / script_failure 7 / no_progress_reclassification 0, unattributable 0. The 6 verification_handback rows are not counted.

## Notations

- plan-marshall:manage-architecture:architecture
- plan-marshall:manage-findings:manage-findings
- plan-marshall:manage-solution-outline:manage-solution-outline
- plan-marshall:manage-status:manage-status

## Record read for content

Work log 2026-12-05T10:03:41Z, during the automatic-review step of round 2:
`[ERROR] (plan-marshall:execute-script:2) script_failure notation=plan-marshall:manage-findings:manage-findings exit_code=2 failure_kind=argparse_rejection detail=--limit is not declared for plan-marshall:manage-findings:manage-findings list: ['any-checkout', 'author', 'bot-kind', 'component', 'file-pattern', 'include-qgate', 'kind', 'plan-id', 'preference-admissible', 'promoted', 'resolution', 'type']`

The other six markers (architecture, manage-solution-outline, manage-status, and any further manage-findings ones) are earlier in the 3567-entry work log and were not read individually in this step; the orchestrator can pull them with `manage-logging read --type work` for this plan.

## Observation

`manage-findings list` has no `--limit`; the automatic-review leaf invented it (the "never invent script subcommands" class). The other rejections were not inspected; they may be the same class.

## Possible rule (for the orchestrator to judge)

If the remaining markers are argparse rejections too, the fix is in the workflow text that led the leaf to the invented flag (here: the automatic-review / pr-comment listing step), or a `--limit` on `manage-findings list` if listing large pr-comment stores (352 findings in this plan) needs one.
