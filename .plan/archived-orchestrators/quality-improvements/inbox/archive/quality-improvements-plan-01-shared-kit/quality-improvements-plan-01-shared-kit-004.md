envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:55:24Z

id=pending
component=plan-marshall:automatic-review
category=bug
created=2026-12-03
bundle=plan-marshall

# The participation check call, as the skill composes it, is rejected on the finished-review-bots set

`automatic-review/SKILL.md` § "Step-done participation guard" threads the sets from the `github_pr fetch_findings` return into `review_completeness check`. The return lists `finished_review_bots[]` as `{bot_kind, evidence_kind}` pairs (`coderabbit,review_body`), and the skill says to render the sets "as comma-separated pairs". For `--finished-review-bots` that renders pairs, and the check rejects them: `error: malformed_bot_flag`, "--finished-review-bots expects bare bot_kind tokens but received the pair-shaped token 'coderabbit:review_body'". Only after reading the error was it clear that this one flag takes bare kinds (`coderabbit,sourcery`) while `--participated-bots` and `--stale-participation-bots` take `kind:evidence` pairs.

## Proposal

Say in the skill, beside the `{finished_review_bots}` placeholder, that the flag takes the bare `bot_kind` list (drop the `evidence_kind`), the way it already says it for `--unrecognised-refusal-bots`.

## Related friction in the same step

A review-fix commit moves HEAD past the bots' last review and re-fires the head-dependent steps (simplify, the pre-push gate, ci-verify). A bot with a one-review-per-hour allowance (CodeRabbit) then reviews the new head an hour later with fresh comments, so a PR that fixes comments only gets a clean state when the fixes themselves draw no new comment. Three rounds on the documentation PR were each answered by a full gate re-run (about 15 minutes of builds).
