envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:23:59Z

## Candidate lesson: web-mock README claimed the wrong scenario state serves the English reports

- Source: review-bot finding ef13ea (CodeRabbit, PR #173 inline), resolution fixed (commit 6efb150a)
- File: web-mock/README.adoc:1882

## Observation

The README row for the report request said the English report variants are served in content-language-de. In fact, in content-language-de the credential-stuffing and phishing-link report routes answer their German base fixtures; the five English variants are served only in the incident states that name them.

## Fix in the run

The README row now states which state serves which fixture.

## Possible rule

A web-mock README row that names which scenario state serves a fixture must be checked against the routes in workshop.json after adding a new state; the README prose drifted from the routing table within the same change.
