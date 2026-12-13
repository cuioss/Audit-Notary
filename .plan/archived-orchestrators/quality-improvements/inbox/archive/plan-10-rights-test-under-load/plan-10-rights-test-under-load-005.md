envelope_version=1
sender_type=plan
sender_id=plan-10-rights-test-under-load
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T16:59:31Z

Source: dispatcher observation during finalize (automatic-review / foreign-finding answering)

Observation: a wrong script notation was used for the GitHub provider's `post_responses` verb, and the call failed. The working form is:

    python3 .plan/execute-script.py plan-marshall:workflow-integration-github:github_pr post_responses --pr-number N --plan-id ID

Candidate rule: take the provider notation and the verb/flag shape for `post_responses` from the provider skill's canonical-invocation block (`plan-marshall:workflow-integration-github:github_pr`, verb `post_responses`, `--plan-id` after the verb) rather than constructing it from the skill name. Component: plan-marshall:workflow-integration-github (or the automatic-review workflow that names the call).

For the orchestrator: check whether the doc that led to the wrong notation states it incorrectly; if so this is a documentation fix rather than a usage lesson.
