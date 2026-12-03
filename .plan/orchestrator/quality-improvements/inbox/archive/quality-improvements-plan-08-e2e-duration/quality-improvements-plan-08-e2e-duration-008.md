envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:32:35Z

# Candidate lesson: PR merged without any bot review (skip-bot-review label), merge barrier overridden

Source: automatic-review signal (signal_automated_review_count = 1). Step `automatic-review` outcome `skipped`, display_detail "skip-bot-review label (operator): no bot review"; `finalize_step_overrides` set `plan-marshall:automatic-review` lane off. No pr-comment findings were filed or remediated (pr-comment fixed count 0).

What happened: on the operator's instruction PR #78 was created and merged with the `skip-bot-review` label. The merge barrier recorded a `review-barrier-gap` and the merge went through `barrier-ask-override` ("Merge anyway (record reason)") at head b8066b7: coderabbit (the required reviewer per AGENTS.md) was absent because of the label, and sourcery was refused structurally because the diff (2,281 changed lines) exceeded its 150,000-character cap. Pull-request CI (13 checks green) was the verification. Merged via the merge queue as 5c35a99.

Context for classification: this matches the operator's recorded intent for PLAN-08 (the slow-unit-tests-first PR also carried skip-bot-review). The candidate question for the epic is whether large e2e-infrastructure PRs in this epic should be split below the sourcery diff cap so that at least one review bot can run, and whether the skip-bot-review exception should be stated in the plan spec so the barrier override is not needed at merge time.

Classification deferred to the orchestrator.
