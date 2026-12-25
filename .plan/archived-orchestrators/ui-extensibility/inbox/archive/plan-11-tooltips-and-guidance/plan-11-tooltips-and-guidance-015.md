envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:10:19Z

## Candidate lesson: invented verb `manage-findings qgate query`

- Source: script-failure cluster `plan-marshall:manage-findings:manage-findings` (`[ERROR] ... script_failure` lines at 2026-12-11T13:01:13Z, after the phase 4-plan Q-Gate validation)
- Signal: signal_script_failure_clusters_count
- failure_kind: argparse_rejection, exit_code 2

### Observation

The caller invoked `manage-findings qgate query`. The executor reported: `query` is not a registered verb for
`plan-marshall:manage-findings:manage-findings qgate`: ['add', 'clear', 'list', 'resolve', 'resolve-by-rule',
'resolve-evidenced']. The intended read verb is `qgate list`.

### Possible rule

Verb-paraphrase recurrence: the read verb of `manage-findings qgate` is `list` (with `--plan-id --phase`), never `query`.
Candidate owner: plan-marshall (orchestrator Q-Gate post-processing prose, where the call originated).
