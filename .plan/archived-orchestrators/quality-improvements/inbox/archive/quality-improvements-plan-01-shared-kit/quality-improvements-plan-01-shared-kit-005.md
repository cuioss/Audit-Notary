envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:59:45Z

id=pending
component=plan-marshall:phase-6-finalize
category=improvement
created=2026-12-03
bundle=plan-marshall

# Ship a plan as stacked PRs from finalize when the outline chose it

## Context

The plan touched about 108 files, over the project's 100-file PR limit. At 3-outline the operator chose "stacked PRs from this one plan" (D1-D3, D4-D5, D6, D7). Finalize knows one branch and one PR, so slices 1-3 were cut and shipped by hand as PRs #82, #84 and #86 on side branches (`-d1-d3`, `-d4-d5`), with their own review rounds outside the pipeline. Finalize then ran on PR #87 only, and `create-pr` had to re-derive the stale `pr_title` ("the code of the plan shipped as PRs 82/84/86").

## Root cause

The outline records a PR split decision, but neither phase-4-plan nor phase-6-finalize consumes it: there is no per-slice branch, PR, ci-verify, review and merge loop.

## Proposed action

Make the outline's PR grouping a structured field, and let finalize iterate push / create-pr / ci-verify / automatic-review / branch-cleanup per group (each based on the previous merged slice), recording each PR in status so later steps and the retrospective see all of them.

## Evidence

- aspect: chat_history_analysis - outline Q1 answered "Stacked PRs from this plan"; slices shipped by hand
- aspect: request_result_alignment - all 7 deliverables shipped across PRs #82/#84/#86/#87
- decision.log 11:10:05 - "slices 1-3 shipped out of pipeline as PRs 82/84/86 because the whole change (142 files) exceeds the 100-file PR limit"
