envelope_version=1
sender_type=plan
sender_id=plan-16-samm-tailoring-concept
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T12:18:31Z

## Candidate lesson: concept and specification text described mechanisms as existing that are not built yet

**Signal source:** plan-16-samm-tailoring-concept, phase 6-finalize, `plan-marshall:automatic-review` (signal 2): 4 CodeRabbit inline findings on PR #171 resolved `fixed` in commit f5bac70 (findings 620ed3, 9b1478, 72d38c, e814ab).
**Suggested component:** project-local documentation practice (Audit-Notary `doc/concepts`, `doc/specification`), possibly the `pm-documents` review rules.

### What happened

The review bot caught four places where the new tailoring text did not match the code:

1. `doc/concepts/category-samm.adoc:183`: the text said the module files are validated and a missing practice is refused; `ConfigurationLoader` reads only `audit-notary.yaml`. Fixed by stating the validation is the first step of the Configurable Content implementation order and not built yet.
2. `doc/specification/rest-api.adoc:663` (and 676-677): the PROVISIONAL rows implied the mock answers the tailoring requests; neither route exists in `web-mock` or the application. Fixed with the register wording "not answered by the mock or the application yet".
3. `doc/specification/rest-api.adoc:2914`: the text said an open assessment sheet is re-read on `configuration-applied`; the handler in `web-app/src/lib/stores/app.ts` does not do that. Fixed by marking the refresh as planned.
4. `doc/specification/rest-api.adoc:660` (Major): the tailoring read required `read` on `samm-assessments`, so an administrator holding only `administer-configuration` (the UC-SAMM-8 right) would get 403 on the read the save needs. Fixed by admitting `administer-configuration` on the read.

Three of the four are the same defect: design text written in the present tense for behaviour that exists only in the plan. The fourth is a rights-model gap between a use case's right and the request it depends on.

### Suggested rule

When a documentation plan writes concept or specification text about runtime behaviour, check each statement against the file that would implement it (the path instruction CodeRabbit already applies) before the PR: say "planned" or "not built yet" for anything that does not exist. For each new write request in the REST register, check that the right named by the use case also admits every read that request depends on (here, the `head` needed for the save).
