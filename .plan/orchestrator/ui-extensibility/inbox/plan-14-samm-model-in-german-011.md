envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:36:04Z

component=web-app
category=bug
source_signal=automated_review
source_record=pr-comment b708b7 (PR #155, coderabbitai, web-app/src/lib/stores/app.ts:98, fixed by TASK-23)

# Clearing a cache on an event misses the break in the stream and the views that already hold the data

## Context

After TASK-21, `web-app/src/lib/stores/app.ts` cleared the SAMM model cache when a configuration event arrived on the event stream.

## What happened

CodeRabbit found two gaps in the second review round:

1. A configuration change made while the stream was disconnected is never seen: reconnection sends no resume identifier, and the mock subscription (`EventBroadcaster.java`) starts with future events only.
2. Clearing the map does not change a model a mounted view already holds; `SammView` keeps its model and skips loading an equal version, so its sheets keep showing English.

TASK-23 cleared the cache when the stream returns after a break and published a reactive model generation that every model holder reads again, without losing unsaved edits.

## Proposed rule

An invalidation driven by server events covers (a) the reconnect after a break when the stream has no replay, and (b) the holders of already-loaded data, through a reactive generation they observe, not only the cache.
