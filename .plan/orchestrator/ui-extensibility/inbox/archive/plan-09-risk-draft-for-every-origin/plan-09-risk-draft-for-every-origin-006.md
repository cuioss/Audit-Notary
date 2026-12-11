envelope_version=1
sender_type=plan
sender_id=plan-09-risk-draft-for-every-origin
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T17:08:33Z

## Context

Plan plan-09-risk-draft-for-every-origin (Audit Notary web-mock and web-app). The plan added the built-in risk-draft handler in web-mock (`RiskDraft.java`, `Handler.RISK_DRAFT`, `MockEngine`) and its TypeScript twin in `web-app/src/lib/test/scenarioFetch.ts`, guarded by the consistency test `RiskOriginsTest`. Review bots (sourcery-ai, coderabbit) raised 14 findings that were fixed in TASK-13, TASK-14 and TASK-15.

## What happened

Most fixed findings were the same class: the two twin handlers and the app disagreed on what is a valid or answerable origin.

- Origin patterns were narrower than the schema: lowercase-only document ids rejected canonical upper-case ULIDs, and the threat-id segment rejected `.` and `_` that the schema allows (422 PATTERN for offered links).
- An unknown threat status: the app's `treatmentOf` reads it as open and offers a transfer link, the handler compared the raw status and refused.
- A no-break space origin: blank for JavaScript `trim()` (422 REQUIRED), not blank for Java `isBlank()` (422 PATTERN). `MockEngine` already had an ECMAScript-compatible blank rule that was not reused.
- `RiskOriginsTest.shouldAnswerEveryOfferedOrigin` accepted any documented 409 refusal, so a handler that refused every offered origin would have passed.
- Javadoc claimed a scenario-level keyed refusal overrides a state-level handler; `Scenario.match` takes state routes first.

## Lesson candidate

When a mock handler has a Java and a TypeScript twin that must answer what the app offers: derive the accepted input set from the API schema and from the app's own classifier (not from the sample data), reuse the existing shared rules (the ECMAScript blank rule in `MockEngine`), and write the consistency test to require a draft for every offered origin, allowing a refusal only where the scenario's data justifies that refusal. A test that accepts any documented refusal does not test the flow.
