envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:33:57Z

## Candidate lesson: review_completeness was called with a pair-shaped token on a bare bot flag

Source: work log of plan-17-administration-views, phase 6-finalize, automatic-review step. Signal: script-failure cluster, notation plan-marshall:automatic-review:review_completeness.

### What happened

At 2026-12-20T08:09:03Z (work-log entry 2e4daf) the automatic-review step called review_completeness with `--finished-review-bots coderabbit:review_body`. The script refused with exit_code 1, `error: malformed_bot_flag`: the flag takes bare bot_kind tokens (`coderabbit`), and a `bot_kind:value` pair belongs on one of the pair-form flags. The step still finished with outcome done four seconds later, so the failure did not block the run, but the completeness check of that round did not run on the intended input.

### Candidate rule

When the automatic-review workflow passes finished-bot information to review_completeness, pass the bare bot_kind on `--finished-review-bots` and the `bot_kind:kind` pair on its pair-form flag. Check the flag form against the script's canonical-invocation block, not against the shape of the value at hand.

### Where it applies

plan-marshall:automatic-review (its SKILL workflow and the review_completeness script); a plan-marshall framework defect or prose gap rather than an Audit Notary one.
