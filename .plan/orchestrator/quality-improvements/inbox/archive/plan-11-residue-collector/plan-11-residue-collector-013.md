envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:57:32Z

# Candidate lesson: verify:module-tests is composed beside two steps that already run the same test suite

**Component:** plan-marshall:manage-execution-manifest (compose, phase_5.verification_steps) / plan-marshall:phase-5-execute

**What happened:** the manifest composed three phase-5 verification steps: verify:quality-gate (Maven verify -Ppre-commit), verify:module-tests and verify:coverage (verify -Pcoverage). In this project the quality gate and the coverage build each run the full Maven test population (1167 tests). On both loop-back re-entries the leaf skipped module-tests by hand as redundant and recorded it as skipped. The two full Maven builds still ran on every re-entry.

**Evidence:**
- Decision log 2026-12-05T20:22:31Z and 21:11:36Z: "verify:module-tests not run separately ... the per_task quality-gate (verify -Ppre-commit) and coverage (verify -Pcoverage) runs on the same tree each executed the full test population (1167 tests), green".
- Log analysis cost rollup: plan-marshall:build-maven:maven 94 calls, 16982 s cumulative, 56.7 percent of all script time.
- Plan efficiency: 4.4M tokens against the 2.0M error anchor for multi_module + bug_fix; the review loop-backs re-ran the gates three times.

**Proposed rule:** compose drops verify:module-tests (or marks it satisfied) when another composed step's canonical command is a superset that runs the same test population, and the runner skips a step deterministically when a green build of a superset command exists at the same worktree_sha. The leaf should not have to argue the skip each time.
