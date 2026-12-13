envelope_version=1
sender_type=plan
sender_id=plan-02-logic-modules
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T06:46:36Z

# Candidate lesson: the lane resolver dropped sonar-roundtrip although the request's Done-when requires the Sonar read at the head

Source: plan-retrospective (request-result-alignment, routing-decisions), component `plan-marshall:manage-execution-manifest`.

## Observation

The staged spec PLAN-02 says, under "Done when": "The pull request's open Sonar findings are read at the head: `0`, or every
remaining key selected by the operator (`unknown` for a failed read, never `0`)", and repeats it as a standing constraint.
At compose time (decision log 2026-11-29T22:08:42Z and 22:09:06Z) the lane resolver logged
`lane_resolution — dropped sonar-roundtrip from phase_6.steps (execution_profile=standard): effective tier full exceeds the standard posture cutoff`.
No `sonar-issue` finding was ever filed, the triage leaf reported "There are no sonar-issue findings, so no Sonar respond
call was made", and the plan records no open-finding read at the head. The plan merged with that Done-when item unverified;
the CI `sonar-build` job ran, but a green job is not the open-finding count.

## Candidate rule

When the request or the frozen success criteria require a step that the posture cutoff would drop (here the Sonar
open-finding read), the composer should keep the step or surface the conflict as a finding / operator question, instead
of dropping it silently under `execution_profile=standard`. A plan spec that requires a Sonar read could also pin
`execution_profile` itself.
