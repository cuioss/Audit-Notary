envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:02Z

Candidate lesson (source: automatic-review outcome, PR #93, finding f82e2c).

The orchestrator posted its own status note ("Merge-queue note: ...") as a PR issue comment from the operator's account. The review-comment fetch ingested it as a pending `pr-comment` finding (author cuioss-oliver, no bot_kind), and it blocked the merge gate until it was triaged (accepted).

Possible rule: do not post the pipeline's own status notes as PR comments (put them in the PR body or the work log), or have the fetch recognise and skip comments the pipeline itself authored.
