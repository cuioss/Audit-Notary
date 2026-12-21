envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:30Z

## Candidate lesson: CodeRabbit allowance of one review per hour left the last head unreviewed

Source signal: automatic-review outcome (plan tags-on-persons, PR #195).

Records:
- The review body 3c8c61 (head 873c9ea0) states: "This review used your included allowance. Your plan provides up to 1 included review per hour; 0 remain after this review."
- The next head, 6c9d335c (TASK-026 fix of the empty.json write routes), was never reviewed because the quota was spent. The pre-merge barrier accepted the earlier review (re_review_on_branch_cleanup is false) and the PR merged.
- Over the run CodeRabbit reviewed 9ede222a (11 of the fixed findings) and 873c9ea0 (one inline plus the review body), and 13 pr-comment findings were fixed in-run across two wait-region triage loop-backs (fix tasks 24, 25, 26 plus inline edits in d5ab074c).

What happened: each loop-back produced a new head, and with one review per hour the bot could review at most every other head of a fast loop. The final fix shipped without a bot pass.

Why transmit: for an epic running several plans in a row, the hourly allowance is shared; the orchestrator may want to space PRs, batch loop-back fixes into one head, or accept the unreviewed-last-head risk deliberately.
