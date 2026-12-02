envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:32:09Z

# Candidate lesson: operator changed the PLAN-08 target mid-execute, forcing an outline rewrite and re-plan

Source: user_review finding 81fa77 (phase 3-outline, source user_review), resolution taken_into_account.

What happened: during execute (2026-12-01) the operator replaced parts of the PLAN-08 spec:
- Target: the default local full end-to-end run under 10 min (aim under 5); no new serial full-suite baseline (about 66 min serial; 1,752 tests in 3,865 s, theme-readability 893 tests about 1,576 s, a11y-sweep 341 tests about 1,001 s). Baseline taken from spec figures plus `playwright test --list` counts.
- The a11y sweep and the theming sweep move out of the default run into their own target (Playwright project `sweeps`, npm `test:sweeps`, Maven profile `e2e-sweeps`), with no test removed, skipped or weakened.
- Sharding stays for both targets (own mock, own ports, own Vite cache per shard, maxFailures 10).
- CI wiring of the sweeps target is not done without asking the owner.
- Done-when 2 (serial vs sharded same passed/failed set) replaced by per-file `--list` identity, default plus sweeps listing exactly 2,239 tests, and a sharded default run under 10 min.
- Baseline run 3 was invalid because a foreign mock of another project held port 7420; run 4 was stopped by the operator.

Candidate rules for the epic:
1. Specs for duration work should state the target as a wall-clock budget for the default run up front and avoid prescribing a full serial baseline that takes 40+ minutes; `--list` counts are a cheap, exact identity check.
2. Local timing runs must check that the ports they need are free (a foreign process on port 7420 silently invalidated a baseline); measure on CI when local load is doubtful.
3. Long-running a11y and theming sweeps belong in a separate on-demand target, not the default run (matches the owner's standing preference recorded elsewhere).

Classification deferred to the orchestrator.
