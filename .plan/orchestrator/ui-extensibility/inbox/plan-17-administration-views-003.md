envelope_version=1
sender_type=plan
sender_id=plan-17-administration-views
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-20T09:33:16Z

## Candidate lesson: a new write scope was specified without the matching read requests and fixture history

Source: PR #179 review (coderabbit), plan-17-administration-views. Signal: automatic review, remediated in run.

### What happened

The administration views write only their own files (modules/samm.yaml, categories/<id>/...), a new scope next to the whole configuration. The plan added the save but not the reads that depend on the scope:

- 7d863b - the history and diff requests read only audit-notary.yaml, so a commit that changed only modules/samm.yaml was absent from the history, and access for an administrator with administer-categories alone was undefined. Fixed by TASK-16 (scoped history and diff reads, their access, and the head of main with its status in the view read).
- f9aa7a - the mock's initial scoped diff (admin-configuration-diff-c91e6d2-test-note.json) did not add categories/test-note/category.yaml, which the next diff then modified, and the history's changes count was wrong.

### Candidate rule

When a request gains a new file scope or a new role that may call it, list the requests that read the same data (history, diff, status, the view read) and the mock scenarios that exercise them, and extend each one to the scope and the role in the same change. Check the mock history as a sequence: every file a later diff modifies must be added by an earlier one.

### Where it applies

doc/specification/rest-api.adoc rows and the web-mock scenario data under web-mock/src/main/resources/scenarios/data/.
