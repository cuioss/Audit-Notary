envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:43:34Z

## Candidate lesson: dispatch-boundary rows carry no step_id, so the two token ledgers cannot be joined

**Proposed component**: `plan-marshall:plan-marshall` (orchestrator calls to `manage-metrics record-dispatch-boundary`), category `bug`, confidence high.

**Source signals**: `execution_context_dispatch_audit` (firing_comparison: 0 paired firings; 25 keyless boundary rows; 47 execution rows unpaired), `logging_gap_analysis` (DISPATCH_TERMINATION_CAUSE).

**What happened**: All 25 dispatch-boundary rows of this plan (4-plan 2, 5-execute 10, 6-finalize 13) were written without `--step-id`. The reconciliation joins on that key first, so no boundary row could be matched to its `execution_log` row, and the per-dispatch token figures cannot be attributed to a step. One more label issue: the 18:33 5-execute row is `error` (203,736 tokens), but that dispatch returned an operator question that the operator answered; `blocked_user_review` would describe it.

**Candidate rule**: the orchestrator passes the dispatch's step key (`--step-id`) on every `record-dispatch-boundary` call, and records an answered operator question as `blocked_user_review`, not `error`.
