envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:42Z

## Candidate lesson: PR #166 merged without a CodeRabbit review of the merged head

- Source: automatic-review state for PR #166 (operator-reported context, consistent with the pr-comment findings)
- Signal: automated review

### What happened

CodeRabbit reviewed two heads of PR #166 (c3d402d and 9d0f068). Both reviews state "Your plan provides up to
1 included review per hour; 0 remain after this review". The follow-up fixes of TASK-14 and TASK-15 (commit
f9691a6) produced a new head that CodeRabbit did not review because of the rate limit. AGENTS.md requires the plan
to stop when the required reviewer has not reviewed the merged head. The operator selected
"Merge anyway (record reason)" and the PR merged.

### Possible lessons

1. With a reviewer allowance of 1 review per hour, every push after the first review risks an unreviewed head.
   Batching all fixes from one review into a single push (TASK-13 and TASK-14/15 were two rounds) reduces that.
2. The barrier and the override behaved as designed; the lesson for the epic is planning time for the
   reviewer's rate window before handing to the merge queue.
3. Related tooling observation from the orchestrator: merge-authorization grant --kind barrier-ask-override
   refuses a chat instruction (operator_answer_required); the override needs the operator's verbatim selection
   via AskUserQuestion with the exact option label before the grant can be minted.
