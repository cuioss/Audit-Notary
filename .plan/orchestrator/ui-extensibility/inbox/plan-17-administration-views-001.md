envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:32:53Z

## Candidate lesson: the overtaken-save guard of the administration views was specified one scenario at a time

Source: PR #179 review (coderabbit), plan-17-administration-views. Signal: automatic review, remediated in run.

### What happened

The stale-save (OVERTAKEN) rule for the save of the module and category administration views was written as prose and then patched once per review round. Each fix closed the scenario the bot had just described and opened the next one. Ten fixed review findings share this one root cause:

- e2e289 - per-file conflict boundary vs the whole-configuration wording (concept, AUN-CONF-5, AUN-WEB-13)
- 0485c2 - review body, architecture items 1 and 2: narrowed stale-save protection; no head status in the view read
- 8e29c8 - first category activation: is a change of audit-notary.yaml an overtaking change or not
- 81fe13 - the applied value and the conflict token were the same commit, so a retry could never pass
- 93d056 - review body: category-only caller may not save over an unapplied head; save not bound to the head status it read
- 78b8f2 - value read from an older applied commit passes once the head becomes applied
- a574db - same head commit, changed status (SKIPPED -> APPLIED) passes the check
- 506d13 - refusal of an unapplied head also blocked a retry against the same head
- 498d56 - an applied base that becomes SUPERSEDED by an unrelated applied commit was refused
- 626e7c - the refusal named every category administrator instead of those with administer-categories alone

The rounds exhausted the finalize fix-iteration budget twice: the loop-back ceiling was breached at iteration 4 of 3 (a574db, c432f9) and again at iteration 5 of 4 (498d56, fc2811, 74de99), and the fixes went through a manual re-entry into execute each time.

### Candidate rule

Before writing the prose of a concurrency or stale-save guard, enumerate its inputs as a decision table - the commit the value was read from, the head the view observed and its status (APPLIED, REJECTED, SKIPPED, SUPERSEDED), whether a file of the view changed, and the caller's role - and decide every row, including retry on the same head and a status change without a new commit. Then write the rule once from the table and align configuration.adoc, rest-api.adoc and web-app.adoc against it in the same change.

### Where it applies

Audit Notary specification work on configuration saves (doc/specification/configuration.adoc, rest-api.adoc, web-app.adoc, doc/concepts/configurable-content.adoc); possibly any plan that specifies an optimistic-concurrency token.
