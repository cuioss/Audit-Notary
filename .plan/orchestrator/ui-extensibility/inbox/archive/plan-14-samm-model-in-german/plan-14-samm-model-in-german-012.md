envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:36:12Z

component=web-app
category=bug
source_signal=automated_review
source_record=pr-comment 635c7e (PR #155, coderabbitai review body, web-app/src/lib/samm/store.ts:26, fixed by TASK-22)

# A failed promise removed its replacement from the cache

## Context

`loadModel` in `web-app/src/lib/samm/store.ts` caches the promise of a model read per version and deletes the entry when the read rejects, so the next caller retries. TASK-21 added a production call that clears the cache on a configuration change.

## What happened

CodeRabbit showed the race this opened: read A starts, the configuration clears the cache, read B starts for the same version, then A rejects and its handler deletes B's entry. Later callers then send another request even if B succeeded. TASK-22 deletes the entry only when it is still the rejecting read's own promise (`models.get(version) === model`).

## Proposed rule

Once a promise cache can be cleared from outside, every cleanup in a promise's own handler checks that the entry is still that promise before deleting it.
