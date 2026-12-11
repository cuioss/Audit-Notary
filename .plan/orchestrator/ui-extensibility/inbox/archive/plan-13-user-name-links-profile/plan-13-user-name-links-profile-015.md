envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:53:21Z

## Candidate lesson: Answer GET /api/v1/directory/me in the local and no-rights mock scenarios

Source: plan-retrospective (aspects request-result-alignment, chat-history-analysis).
Component: web-mock (project module). Category: improvement. Confidence: high.

## Context

Deliverable 2 of this plan required that every kind of user either sees the own entry or a statement of why there
is none with a link to the next step. The `local` and `no-rights` scenarios of the web mock do not answer
`GET /api/v1/directory/me` (404 `MOCK_NO_ROUTE`), so the profile page could only add a "Try again" button that
fails again for those users. The executing agent left the mock route as an open question for the owner, and the PR
names it as not covered.

## Root cause

The outline surveyed the view and the router but not whether each scenario answers the reads the view makes, so the
gap surfaced only at execute time, outside the plan's allowed files.

## Proposed action

Owner decision, then a small follow-up plan: add the `directory/me` route (and any other profile reads) to
`local.json` and `no-rights.json`, or state in the spec what those users should see. For later plans, a survey
deliverable that checks behaviour "for every kind of user" should list the mock scenario files among its files to
survey.

## Evidence

- request-result-alignment: D2 criterion only partly met in the mock; follow-up needs an owner decision
- chat-history-analysis: execute envelope 1 "Issues for you" item 1; create-pr "Not covered by this PR"
