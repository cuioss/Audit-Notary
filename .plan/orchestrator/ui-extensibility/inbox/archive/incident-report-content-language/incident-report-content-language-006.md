envelope_version=1
sender_type=plan
sender_id=incident-report-content-language
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T15:24:19Z

## Candidate lesson: section-order test compared only shapes, so a swap of same-shaped sections passed

- Source: review-bot finding d8247c (CodeRabbit, PR #173 review body), resolution fixed in TASK-16 (commit a69cd83f)
- Files: web-mock/src/test/java/de/cuioss/notary/audit/mock/IncidentReportLanguagesTest.java, web-mock/README.adoc, web-app/src/lib/i18n/catalogue.test.ts, web-mock/src/main/resources/scenarios/workshop.json

## Observation (fixed items)

1. shouldKeepTheSections compared only the shape of each section (line count, table rows, description terms). In the German credential-stuffing report, Fristen and Meldungen have the same shape, so swapping them passed although the Javadoc and test name promise "same sections in the same order". Fixed by comparing the level-2 headings mapped from English to German, in order.
2. Outside the diff: the web-mock README still said every report and template label is English. Fixed: labels follow the language the report names.

## Not changed (owner decision / out of scope)

- catalogue.test.ts DYNAMIC_PREFIXES honesty check only requires the prefix text anywhere in the site file (a comment satisfies it), so a removed key builder can leave orphaned keys exempt. Shared check for every prefix; out of scope.
- The nine German report routes in content-language-de copy status and requires of their base routes as literals and can drift; the scenario format has no route inheritance, a change of the engine is an owner decision.

## Possible rule

A test whose name promises order must assert order by a language-neutral identity, not by a structural fingerprint that two sections can share. The two unchanged items are follow-up candidates for the epic.
