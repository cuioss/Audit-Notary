envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:48:10Z

## Candidate lesson: review-bot finding 4e20ee (CodeRabbit, PR #189, fixed by TASK-26)

**Context:** CodeRabbit commented on `doc/specification/category-incident-reports.adoc:40`. A catalog administrator can rename a referenced role or external party after a report is released. A fresh report would then show the new name, but the CI check requires it to equal the committed report. The release snapshot (`rest-api.adoc`) recorded protection values and service titles, but not catalog entry names.

**What happened:** The comment was accepted. Fix task TASK-26 (commit 8e91fada) made the released report record the catalog entry names it was generated with, in the same way as protection values and service titles. This cost a loop-back from 6-finalize to 5-execute.

**For future plans:** When a document starts to reference catalog entries by id, ask during outline what a released or frozen copy must keep. Any value a later catalog edit can change belongs in the release snapshot.
