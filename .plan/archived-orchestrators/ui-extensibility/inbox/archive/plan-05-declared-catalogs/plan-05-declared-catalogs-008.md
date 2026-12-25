envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:35Z

## Candidate lesson: validate each record of an external list before caching it

- Source: pr-comment finding 22558c (inline by coderabbitai, PR #166, web-app/src/lib/catalogs/catalogs.ts:53), resolution fixed, fix task 14, fix commit f9691a6
- Signal: automated review, remediated in run

### What happened

After the TASK-13 fix, the declared-list read still accepted {"catalogs":[null]} or a record without a descriptor;
the store then kept state 'read', so later loads returned the malformed cached list instead of retrying.
TASK-14 validates every record (object, non-empty string id, object descriptor); a malformed record fails the
read and is not cached; an empty list stays valid.

### Possible lesson

The first fix validated the envelope only. Validation of an external JSON payload should narrow from unknown down
to each record the UI dereferences, in the same change, so the reviewer does not need a second round.
