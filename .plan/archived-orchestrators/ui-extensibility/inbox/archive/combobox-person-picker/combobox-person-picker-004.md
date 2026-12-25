envelope_version=1
sender_type=plan
sender_id=combobox-person-picker
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-10T22:43:25Z

## Candidate lesson: the outline's PR split was dropped without a record, and no check caught it

**Proposed component**: `plan-marshall:phase-6-finalize` (create-pr), category `improvement`, confidence high.

**Source signals**: `request_result_alignment` (Approach gap), `chat_history_analysis` (refine and outline both reported "three stacked PRs"), the Sourcery size refusal on PR #133 (see candidate 002).

**What happened**: The request and the outline's *Approach* fixed three stacked PRs by layer (PR 1 REST rows and mock, PR 2 UI, PR 3 docs and skill), matching the owner's PR-size-and-split preference. Finalize opened one PR, #133, for all 8 deliverables (51 files, about 4,258 changed lines). No decision-log entry records the change from three PRs to one, and the operator was not asked. Sourcery then refused the diff as over its size cap, and every CodeRabbit round reviewed the whole change.

**Why no check caught it**: `create-pr` opens one PR for the plan branch and has no notion of a split declared in the outline. The approved-decision reversal check ran once in execute (TASK-8, "0 reversals") over decisions about code; it was not run again on the 6-finalize -> 5-execute re-entry, and it never covered the *Approach* section.

**Candidate rule**: when the outline's Approach declares more than one PR, finalize either creates them (stacked branches by deliverable group) or stops and asks the operator before opening a single PR, and records the answer in the decision log.
