envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:51:31Z

# Candidate lesson: pre-merge barrier reopens the CodeRabbit walkthrough at an unchanged HEAD, and the loop-back cannot clear it

**Component:** plan-marshall:phase-6-finalize (branch-cleanup pre-merge comment barrier) / plan-marshall:automatic-review

**What happened:** CodeRabbit keeps one walkthrough issue_comment on the PR and edits it in place after every push and after a PR-body edit. At branch-cleanup the pre-merge comment barrier re-fetched the comments and found the edited walkthrough as one new, unhandled pr-comment finding (485660), although HEAD had not moved since the last automatic-review (9a381bd) and its concern (the TS-assertion gap) was already fixed.

**Evidence:**
- Decision log 2026-12-05T21:35:26Z (WARNING): "Pre-merge comment barrier: 1 unhandled pr-comment finding(s) (485660, the CodeRabbit walkthrough reopened by an in-place edit after the PR-body update ...) — pre_merge_comment_barrier=fail_into_loopback, looping back to automatic-review triage".
- Work log 21:35:25Z: branch-cleanup outcome=loop_back. 21:35:48Z: a verification-feedback dispatch. 21:37:42Z: "Pre-merge review barrier: clean".
- Dispatcher report: automatic-review was a done, head-dependent step, so the resumable re-entry skipped it, the wait-region triage hook did not fire, and the triage had to be run by hand.

**Proposed rule:** an in-place edit of a bot's summary or walkthrough comment at an unchanged HEAD should not count as a new pending finding. The alternative is that the barrier's loop-back target runs the triage itself and does not depend on re-entering a done step that the resumable check skips.
