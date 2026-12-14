envelope_version=1
sender_type=plan
sender_id=plan-02-choices-and-tags-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T11:19:26Z

## Candidate lesson: align the coderabbit re-review setting with the operator's one-review practice

- Plan: plan-02-choices-and-tags-concept (PR #154)
- Signal source: plan-retrospective (aspects chat_history_analysis, manifest_decisions); operator turn in 6-finalize, sent twice: "if there is at least one coderabbit review, that is enough. Finalize"
- Suggested component: project-local (Audit Notary: `.plan/marshal.json` automatic-review / branch-cleanup settings and the Git Workflow rule 6 in `AGENTS.md`)
- Suggested category: improvement

### What happened

The manifest carried `re_review_on_branch_cleanup: true`, `re_review_on_timeout: ask` and `re_review_await_timeout_seconds: 600` for `automatic-review`. After the review loop-back (TASK-006..009) the run waited for coderabbit to review the new head; `automatic-review` fired three times and `ci-verify` three times. The operator stepped in and told the run that one coderabbit review is enough and to finalize. `AGENTS.md` rule 6 says the opposite: the plan hands the PR over only when coderabbit has reviewed the head that is merged, and "an earlier reviewed head is no exemption".

### Rule

The written policy and the configured re-review settings should match what the operator actually wants, so a plan neither waits for a review the operator does not need nor merges against the written rule.

### Suggested correction

Ask the owner which policy holds. Then either relax `AGENTS.md` rule 6 and set `re_review_on_branch_cleanup: false` (one coderabbit review of the PR suffices), or keep the rule and record that operator overrides of it are exceptions. Not settled here: the plan follows the operator's instruction, and the conflict is for the owner to resolve.
