envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:19Z

## Context

Source: the plan-marshall:automatic-review step outcome for PR 150 (signal_automated_review_count = 1).

CodeRabbit's account-wide review quota is 1 included review per hour (stated in its own review body: "Your plan provides up to 1 included review per hour; 0 remain after this review"). Each fix push needed a new review of the new head, so the run spent roughly 5 hours and 6 review triggers waiting for the quota.

Mismatch observed: the automatic-review step marks itself done after one finished review of an EARLIER head (registry flag review_complete_after_handling: true), while this project's rule (AGENTS.md, Git Workflow step 6) requires that coderabbit has reviewed the head that is merged, read at the provider; an earlier reviewed head is no exemption.

## Candidate lesson

- Plan-marshall: the review-complete semantics of the automatic-review step (review_complete_after_handling) should be configurable per project to "reviewed the current head", or the merge barrier should read the reviewed head at the provider, so a project rule like this one is enforced by the step instead of by the orchestrator noticing it.
- Run planning under a 1-per-hour bot quota: batch review fixes into one push rather than one push per finding, and fold simplify/cleanup commits in before the first review trigger, so each quota slot reviews a head that is expected to be final. A post-review chore commit (here the simplify pass after the fixes) costs another full quota hour.
- The cross-plan review-bot rate-window claim (manage-locks) is the place to make the quota visible to the orchestrator before it triggers.
