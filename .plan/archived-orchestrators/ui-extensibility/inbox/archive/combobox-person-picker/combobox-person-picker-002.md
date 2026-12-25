envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:36:46Z

## Candidate lesson: the participation predicate and AGENTS.md disagree about "reviewed head"

**Source signal**: `signal_automated_review_count`, branch-cleanup pre-merge barrier on PR #133.

**What happened**: `review_completeness check` answered `participation_complete: true` for CodeRabbit on head 6f9fede. CodeRabbit had a finished review on record (of 990e94d) and all of its findings were handled, which the `review_complete_after_handling` rule counts as participation. The CodeRabbit check on 6f9fede itself said "Review rate limited" and Sourcery refused the diff (over its 150,000 character cap; the PR is 4,258 changed lines). `AGENTS.md` (Git Workflow, point 6) says the plan hands the PR over only when CodeRabbit reviewed the head that is merged, and that an earlier reviewed head is no exemption.

**Outcome**: The run stopped at the merge, reported both facts to the operator, and merged on the operator's explicit decision ("having at least one CodeRabbit review is enough"). `pre_merge_gate` dispatched with `participation_gate: complete`, so no merge authorization was recorded and the merge record reads as a clean merge.

**Candidate rule**: either the predicate should know about the repository rule (a project-level "review must cover the merged head" switch), or the operator decision should be recorded as a merge authorization so the landing record shows that the head was merged without a review. Today the landing record cannot show it.
