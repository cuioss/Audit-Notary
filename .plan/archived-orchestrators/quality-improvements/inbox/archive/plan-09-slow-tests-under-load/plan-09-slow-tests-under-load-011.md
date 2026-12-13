envelope_version=1
sender_type=plan
sender_id=plan-09-slow-tests-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-02T07:04:08Z

# Candidate lesson: measurement task stalled for lack of an idle machine (no-progress reclassification)

- Source signal: script-failure cluster, notation plan-marshall:phase-5-execute (marker class no_progress_reclassification, decision log 2026-12-01T19:58:20Z)
- Component: plan-marshall:phase-5-execute / epic plan spec for measurement-first plans

## Observation

TASK-1 (measure the baseline) stopped before measuring: there was no idle window (load averages 54.02/41.83/38.03), and the outline's risk mitigation required stop-and-ask rather than stating loaded figures as idle figures. The loaded-beside-e2e figures needed a sharded -Pe2e run, which resolves to execution_tier=orchestrator (bash timeout 2937 s) and so could not run inside the leaf. The leaf returned escalate_ask; the orchestrator reclassified voluntary_checkpoint as error (in_progress=1, completed_delta=0, about 186k tokens). The operator chose "measure on CI". Later, the CI figures showed no offender, a local sharded run under load showed 12, and the scope was narrowed and then widened again.

## Possible rule

For a plan whose first deliverable is a timing measurement on a shared, loaded machine, name the measurement source (CI run, or a local run with its load figure) in the plan spec up front, and route orchestrator-tier measurement runs to the orchestrator from the start instead of discovering inside the leaf that it cannot run them. Decide in advance which source governs scope when CI and local-under-load figures disagree.
