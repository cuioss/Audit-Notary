envelope_version=1
sender_type=plan
sender_id=plan-12-keyboard-shortcuts
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-13T18:20:00Z

## Context

Source: Q-Gate finding 01d512, phase 5-execute, test-failure (severity error, resolution fixed by TASK-15).

The orchestrator-tier end-to-end run (shard 2, desktop) failed tests/incidents.spec.js:1441 "submit (UC-IR-1, UC-DOC-6) is disabled while a stage is open, and says which stages come first" at line 1455: the no-write assertion expect(changes(await acts(request))).toEqual([]) received three POST /api/v1/render/asciidoc. The finding was filed with provenance NOT established (branch-caused versus inherited/flaky on main).

## Resolution in run

Commit "test(web-e2e): leave the preview render out of the no-write check of the submit": the preview render POST is a read-like request, not a write, so the no-write check now excludes it.

## Candidate lesson

- A "no writes happened" assertion that counts every POST misclassifies render/preview requests that use POST but change nothing. The helper that classifies changes should exclude the render endpoint everywhere, not per test.
- Recording "provenance not established" in the finding and requiring provenance before changing the test was a good guard; worth keeping as the pattern for e2e failures on a branch that touches shared key/focus handling.
