envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T13:59:56Z

id=pending
component=plan-marshall:plan-retrospective
category=bug
created=2026-12-03
bundle=plan-marshall

# Resolve the realized footprint across every PR a plan shipped

## Context

This plan shipped its work in four PRs (#82, #84, #86 by hand, #87 through finalize). The shared footprint resolver answered from the `realized_capture` tier, which held only PR #87's 18 files. Every footprint consumer then graded the plan against that slice: artifact-consistency reported an `error` ("Recall 5% below 70% threshold", 5 of 108 declared), manifest rule M6 reported 103 declared-but-unrealized paths, and outline-vs-shipped reported 18 of 18 paths unassessed. None of these is a delivery gap; all 7 deliverables landed.

## Root cause

The realized capture is taken from the plan's own branch at the end of execute/finalize, and the resolver has no notion of sibling PRs or slice branches that already merged, so a multi-PR plan always resolves to its last slice and reads as `resolved`, never as degraded.

## Proposed action

Let the resolver union the footprints of every PR the plan recorded (status metadata or change-ledger rows by commit), or, when the plan records merged slices it cannot see, publish the verdict as `partial` with the missing PRs named instead of a confident recall figure.

## Evidence

- aspect: artifact_consistency - recall 4.6%, footprint_resolved true, 103 outline_only paths
- aspect: manifest_decisions - footprint_resolution tier realized_capture, 18 files
- aspect: outline_vs_shipped - touched_but_unassessed 18 of 18
- decision.log 11:10:05 - slices 1-3 shipped out of pipeline as PRs 82/84/86
