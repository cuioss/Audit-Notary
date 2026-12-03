envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:47:01Z

# Candidate lesson: a finalize leaf started in the main checkout, so its mark-step-done could not see the plan

Source: plan-retrospective (chat-history), components `plan-marshall:phase-6-finalize` and `plan-marshall:execution-context`.

## Observation

The fourth `finalize-step-simplify` firing (review of b940e73..249df7e) returned `status: blocked` with
"Simplify clean-sweep but mark-step-done not landed: cwd not pinned". Every Bash call in that envelope started in
`/Users/oliver/git/Audit-Notary` (the main checkout), not in the plan worktree, while the plan lived only in the worktree
(`manage-status list` showed location=worktree). Every plan-scoped manage-status call, including the terminal
`mark-step-done --head-at-completion 249df7e...`, failed with `file_not_found ... plan_visibility: not_visible_from_this_scope (scope=main)`.
The leaf correctly refused `--project-dir` and `cd && ...`, so the dispatcher had to land the record. The next leaf
(automatic-review at the same head) reported its cwd was the pinned worktree, so the pinning is not consistent across
finalize dispatches.

## Candidate rule

Every finalize step dispatch for a worktree plan must start pinned to the worktree; the dispatcher should verify the pin
(or pass the worktree as `WORKTREE` and have the leaf's plan-scoped scripts resolve through it) before dispatching, and a
leaf that finds the plan invisible should return a named `cwd_not_pinned` signal rather than a generic `blocked`.
