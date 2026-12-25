envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:33:05Z

## Candidate lesson: a changed placement rule was not swept through every page that stated the old rule

Source: PR #179 review (coderabbit), plan-17-administration-views. Signal: automatic review, remediated in run.

### What happened

ADR-0008 and UC-OPS-2 changed where an incident report is stored: by the placement map entry in force on the day of creation, no longer by a repository per year of awareness. The plan changed the decision and some pages, but many passages still carried the old rule, and the review found them over four rounds. Ten fixed review findings share this one root cause:

- 18b327 - UC-IR-1 still named the repository of the year of awareness; the fix deferred two sibling pages (category-incident-reports specification and concept) as follow-up
- c1d71c - UC-IR-1 ignored the placement override of the incident type (incident-reports/incident)
- dffcf8 - the incident requests and lens rules of rest-api.adoc still listed only isms-incidents-year repositories
- 89f120 - doc/specification/category-incident-reports.adoc still required isms-incidents-year (one of the deferred pages)
- f3f471 - the OUT_OF_YEAR rule compared awareness with the repository's year in two earlier passages
- 7c22ee - creating a report for the year before was unreachable after a rollover
- d29fe5 - the concept limited prior-year creation to 31 December awareness
- c432f9 - the year-level repository and retentionEnd read as authoritative for every report of the year
- fc2811 - the short descriptions lacked the current-year exception (today's placement)
- 74de99 - no value defined for a year without an entry in force on its last day

Deferring the two sibling pages in 18b327 did not save work: the bot raised them again in the next round (89f120) and they were fixed in the plan anyway.

### Candidate rule

When a decision changes a cross-cutting rule, search the whole doc/ tree for the terms of the old rule (here: isms-incidents, year of awareness, OUT_OF_YEAR, the year list) before the first push, list every passage, and rewrite them in the same change. Do not defer sibling pages that state the replaced rule; a page left with the old rule contradicts the new one and is found by review anyway.

### Where it applies

Audit Notary documentation plans that change an ADR-level rule (doc/adr/, doc/specification/, doc/concepts/, doc/use-cases/).
