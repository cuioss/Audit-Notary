envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:17Z

## Candidate lesson: script failure plan-marshall:automatic-review:review_completeness

**Context:** In 6-finalize (2026-12-21T08:34:09Z) the automatic-review step called `review_completeness`.

**What happened:** The call failed with exit code 1 and `error: malformed_bot_flag`. The caller passed the pair-shaped token `coderabbit:review_body` to `--finished-review-bots`, which accepts only bare bot names (for example `coderabbit`). A `bot:value` pair belongs on one of the pair-form flags. The step then finished with outcome done.

**For future plans:** Before calling `review_completeness check`, read its canonical invocation. Pass bare bot names to `--finished-review-bots` and put `bot:value` pairs only on the pair-form flags. The workflow that builds this call may need a clearer example of which flag takes which form.
