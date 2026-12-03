envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:47:18Z

# Candidate lesson: "the test fails without its change" was argued, never observed

Source: plan-retrospective (request-result-alignment), components `plan-marshall:execute-task` (module_testing profile)
and the epic's staged-spec template.

## Observation

The PLAN-02 Done-when says "Each finding above has a Vitest test that fails without its change", and every deliverable's
success criterion repeats it ("the new ... tests fail on the base commit and pass with the change"). No run against the
base commit was made in this plan:

- TASK-2 return: "'New tests fail on the base commit' is argued, not observed ... No run at the base commit was made."
- Envelope 2 return (D4 to D6): "The 'fails on the base commit' check was not run against the base commit. It holds by
  reading the code."
- Review triage of f54b15: "I did not run the new test against the unfixed code to confirm it fails there."

The PR body states the gap, so it is disclosed, but the criterion was frozen in the criteria snapshot and still passed.

## Candidate rule

A success criterion of the form "fails without the change" needs an observed red run: either the module_testing task
runs the new tests once against the deliverable's base (for example with the implementation stashed by a named
mechanism, never bare `git stash`), or the criterion is phrased as argued and marked so in the snapshot. A frozen
criterion that no step can observe should be flagged at outline time.
