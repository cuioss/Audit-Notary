envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:29Z

## Candidate lesson: test-side heading list duplicated another test's definition

- Source: review-bot finding 59eb26 (CodeRabbit, PR #173 inline on the second head), resolution fixed in TASK-17 (commit 12224d47)
- File: web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java:78 (mirrors IncidentsTest.java:68-69)

## Observation

TEMPLATE_HEADINGS in the new IncidentReportLanguagesTest independently repeated the report heading set already defined in IncidentsTest. A template-heading change would need two edits. The repository's path instructions say a hardcoded list that mirrors another definition must be derived from that source at build or run time. The duplication was introduced by the fix for the earlier section-order comment (TASK-16), so it reached a second review round.

## Fix in the run

One shared ordered bilingual heading definition; both tests derive their heading collections from it.

## Possible rule

Before adding a constant list in a test, search the sibling tests of the module for the same list; the mirrored-list rule applies to test code too, and a fix task for a review comment must check it before pushing.
