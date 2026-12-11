envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:48:23Z

## Candidate lesson: git-workflow commit called with an undeclared --format flag

Source: script-failure cluster, notation plan-marshall:workflow-integration-git:git-workflow (work log,
2026-12-10T22:12:30Z, 6-finalize, right after finalize-step-simplify).
Component: plan-marshall:workflow-integration-git (caller: phase-6-finalize).

`[ERROR] script_failure notation=plan-marshall:workflow-integration-git:git-workflow exit_code=2
failure_kind=argparse_rejection detail=--format is not declared for git-workflow commit - use --force -
declared: [base, branch, cached, changed-paths, detach, force, force-with-lease, head, message,
message-file, phase, plan-id, project-dir, push, record-change, root, scope, step, subject, type]`

An invented flag on a script verb (the "never invent script subcommands" recurrence class). The call was
retried with the declared flags and the step went on. Plan-marshall-side, not specific to this epic.
