envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:41:40Z

# Candidate lesson: invented verb `resolve-test-scope` on build-npm (script failure)

Source: script-failure cluster, notation `plan-marshall:build-npm:npm`, marker class `[ERROR] ... script_failure`,
failure_kind argparse_rejection, exit_code 2. Seen 2026-11-29T22:20:49Z during TASK-001 verification.

## Detail

`resolve-test-scope` is not a registered verb for `plan-marshall:build-npm:npm`; registered verbs are check-warnings,
coverage-report, discover, parse, run, run-config-key. A verb of that name may exist on another build skill, so the
agent likely carried it across build systems.

## Related context in the same run

Right after this, `npm run check` exited 127 because `web-app/node_modules` was absent in the fresh worktree; the
orchestrator had to run `npm ci` before the npm-based verification could work. Every npm build in this run also
resolved `in_process` with `reason=disabled` (build server not used), although the project memory says builds go
through the build server.

## Candidate rule

build-npm has no test-scope resolver; run the resolved canonical command via `build-npm:npm run`. A worktree for an
npm module needs `node_modules` installed before the first npm verification.
