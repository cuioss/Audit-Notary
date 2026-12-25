envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:08:44Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), PR 135, phase 6-finalize. The review loop ran six rounds
with CodeRabbit. The loop-back budget `wait-region-unified-triage` was spent at 6 of 6, three of those rounds granted
by the owner. Finalize carried 5.06M of the plan's 7.9M tokens (64 percent), against a 2.5M error anchor for a
multi-module feature plan.

## What happened

After round 5 CodeRabbit stopped reviewing because the account hit its quota (automatic-review halt: "required
coderabbit did not review head 93c77f5"). The last reviewed head was e3cb371. The final head b52494b was merged through
the merge queue on the owner's explicit decision, without a CodeRabbit review of that head. AGENTS.md allows the plan to
hand a PR to the queue only when the required reviewer has reviewed the merged head; here the plan stopped and the owner
decided, as the rule intends.

## Candidate lesson

The review bot's quota is a budget that a long review loop can exhaust before the PR is done. Each round that pushes a
few small fixes spends one review. When a plan enters a third review round, batch all open fixes into one push per round
and ask the owner early whether to continue, so the last round still gets the required review. The quota stop and the
owner's merge decision should be recorded on the PR, so the missing review of the final head is visible later.

## Signal

status.json `loop_back_budgets.wait-region-unified-triage` (spent 6, granted 3) and `halts.6-finalize.automatic-review`;
plan-efficiency [BUDGET] error. Related, not duplicated: the review-comments candidate of this plan covers why there were
so many findings; this one covers the quota and merge consequence.
