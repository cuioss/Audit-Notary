envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:13:33Z

Candidate lesson (source: finalize observation, PR #93 CI).

The ci-verify check on PR #93 was delayed by a GitHub Actions incident (an external outage, not a defect of the change). The PR waited on CI until the incident cleared.

Observation for the epic: a CI delay caused by a provider incident should be recognised as external (checked against the provider status) and waited out, not treated as a failure or retried as a code problem.
