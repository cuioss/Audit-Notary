envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:08Z

Candidate lesson (source: script-failure cluster `plan-marshall:manage-findings:manage-findings`, 2 argparse rejections).

Both calls used an invented verb `query`:
- 2026-12-03T20:52:02Z: `manage-findings qgate query` -> rejected; valid qgate verbs are add, clear, list, resolve, resolve-by-rule, resolve-evidenced.
- 2026-12-04T01:25:37Z: `manage-findings query` -> rejected; the read verb is `list`.

Recurrence of the verb-paraphrase signature: the read verb of manage-findings is `list` (top level and under `qgate`), never `query`.
