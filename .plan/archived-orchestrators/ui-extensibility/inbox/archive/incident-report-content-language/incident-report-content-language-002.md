envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:23:42Z

## Candidate lesson: German report fixtures cover 9 of 14 reports (request narrowed at outline)

- Source: Q-Gate finding 0b10e9, phase 3-outline, severity warning, resolution accepted (operator-confirmed)
- Plan: incident-report-content-language (PR #173)
- File: web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java

## Observation

The request asked for German fixtures beside all 14 English incident-*-report.json files and a web-mock test that every report fixture exists in both languages. Deliverable 3 created German fixtures for only the 9 base-state reports: RenderedFixturesTest requires every report fixture to be routed, and the content-language-de state reaches only base-state routes, so the 5 state-specific reports (-in-review, -in-review-reopened, -released, -recorded, -missed) stayed English-only. IncidentReportLanguagesTest checks parity only in the -de to English direction.

## Resolution in the run

The outline raised it as an open question; the operator chose the 9 German reports the German state serves.

## Possible rule

When a request says "all fixtures in both languages" but the mock routing only reaches a subset, the outline must surface the narrowing as an operator question (as it did here) rather than silently shrinking scope. Also a hint for the web-mock: a parity test that checks one direction only does not prove "every report has both languages".
