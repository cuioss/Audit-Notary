envelope_version=1
sender_type=plan
sender_id=plan-15-code-structure-and-names
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T18:08:16Z

## Context

Plan plan-15-code-structure-and-names (epic ui-extensibility), retrospective. The plan was declared documents only; its
solution outline says "No code, mock, message file or test changes". The merged PR 135 (233aea2) still changed 20
web-mock scenario files (`web-mock/src/main/resources/scenarios/data/admin-configuration-*.json`) and the web-app
CategoryOverview view and its test.

## What happened

Review fix TASK-14 (finding d38919) added a boolean member `off` to the category write schema in
`doc/specification/rest-api.adoc`. The Maven quality gate then failed: `ConfigurationAdminTest.shouldBeTheBlockOfTheRegister`
in `web-mock` requires the mock's schema file `admin-configuration-schema.json` to equal the schema block of that page.
The owner chose "Update the mock data files too", which turned the documents-only plan into a mock change in the middle
of the review loop. Neither refine nor outline had noticed that a block of a specification page is guarded by a test.

## Candidate lesson

A specification page is not always documentation only: some of its blocks are compared by tests with resources in the
code (here the rest-api.adoc schema block and the web-mock schema file). When a plan changes such a page, the outline
should find the tests that read the page and list the coupled resources as affected files, or state that the guarded
blocks stay unchanged. A documents-only claim should be checked against those tests before it is written into the
outline.

## Signal

retrospective request-result-alignment (26 of 40 shipped files outside the declared scope) and chat-history (operator
decision "Update the mock data files too"). Related, not duplicated: the scope-check candidate of this plan covers the
footprint that was not widened after the decision; this one covers the coupling that caused it.
