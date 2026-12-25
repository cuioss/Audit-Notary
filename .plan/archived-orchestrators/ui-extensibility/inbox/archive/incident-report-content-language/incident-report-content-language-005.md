envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:07Z

## Candidate lesson: web-mock README overstated that an unlisted origin is always drafted

- Source: review-bot finding bf8186 (CodeRabbit, PR #173 inline), resolution fixed (commit 6efb150a)
- File: web-mock/README.adoc:2731

## Observation

The README said a risk-draft request with an origin the scenario answers do not list produces a draft. An unlisted origin can also be refused: threat-models:threat-model/payment-api-checkout-flow#T-98 reaches risk-draft and answers 404 NOT_FOUND.

## Fix in the run

The README now says the handler either drafts or refuses an unlisted origin.

## Possible rule

A README sentence describing a mock handler's result must cover every outcome the handler has (success and refusal), checked against the handler or a probe, not only the happy path.
