envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:56Z

component=audit-notary-web-e2e-maven
category=improvement
source=pr-comment 5bc16a (PR #112, coderabbitai review body; resolution fixed, TASK-13 to TASK-16)

# Unit test copied the runner's shard ceiling instead of importing it

The review body listed five actionable items: four are the inline threads on RecipeWizardSheet, AppRouter, the README and Chip (separate candidates). The fifth: web-e2e/unit/ports.test.js hard-coded SHARDS as a copy of SHARD_CEILING from web-e2e/scripts/run-shards.js, so raising the ceiling would leave the extra shards unchecked. The test could not import the runner because run-shards.js executes at top level and reads process.argv.

## Fix

TASK-13 moved the ceiling into helpers/ports.js, a side-effect-free module both the runner and the test import.

## Rule

A test must read the constant the code under test uses, not a copy; keep shared constants in a module without top-level side effects so tests can import them.
