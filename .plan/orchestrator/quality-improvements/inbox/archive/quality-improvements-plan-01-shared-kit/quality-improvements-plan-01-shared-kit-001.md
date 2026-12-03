envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:54:54Z

id=pending
component=plan-marshall:phase-6-finalize
category=improvement
created=2026-12-03
bundle=plan-marshall

# A change over the pull-request file limit has no path through finalize

PLAN-01 (shared kit) changed 142 files. The project limits a pull request to 100 files, and the finalize pipeline ships exactly one pull request from the plan's branch, so the plan could not be shipped as it was built.

## What was done

The owner chose stacked pull requests. The first three slices were shipped by hand outside the pipeline, each merged to `main` before the next was opened, and the pipeline then ran on the last slice, whose diff against `main` was only the documentation (5 files).

When `main` squash-merged a slice, rebasing the next slice per commit conflicted on every commit. What worked: keep the old tip as a `-orig` branch, `git reset --hard origin/main`, `git diff --binary <previous tip> <slice tip>` to a patch, `git apply --3way --index` (the `--binary` is needed for images), resolve the few conflicts, and commit through the gated commit verb.

## Cost

Every review round of an earlier slice also had to be answered by hand (reply, resolve the thread, file and resolve the plan findings), and the change ledger and the plan's own branch had to be rebuilt on the new `main` afterwards.

## Proposal

Either split an over-limit plan at outline time into plans that each fit the limit (the orchestrator knows the file count after `3-outline`), or give finalize a "slice" mode that ships a deliverable range as its own pull request and rebuilds the rest of the branch on the merged `main`.
