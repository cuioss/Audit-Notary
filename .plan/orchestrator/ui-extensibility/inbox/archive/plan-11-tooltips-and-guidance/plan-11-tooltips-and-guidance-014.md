envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:10:18Z

## Candidate lesson: architecture search --content rejected with --plan-id placed before the verb and a quoted literal pattern

- Source: script-failure cluster `plan-marshall:manage-architecture:architecture` (2 `[ERROR] ... script_failure` lines, phase 4-plan, 2026-12-11T12:52:41Z and 12:52:42Z)
- Signal: signal_script_failure_clusters_count
- failure_kind: argparse_rejection, exit_code 2

### Observation

Both calls were rejected by argparse:

- `architecture.py --plan-id plan-11-tooltips-and-guidance search --content --literal --pattern title=`
- `architecture.py --plan-id plan-11-tooltips-and-guidance search --content --literal --pattern ''"'"'title'"'"''`

Both place `--plan-id` before the `search` verb, and the second retry added shell-quoting around the pattern instead of
fixing the argument shape. The caller retried once with a different quoting and then moved on.

### Possible rule

Check `architecture search --help` for whether `--plan-id` is accepted and where; a pattern beginning with or containing
`=` or quotes is passed as one plain argument. Candidate owner: plan-marshall (argparse-rejection recurrence signature
"verb-scoped vs router-scoped --plan-id").
