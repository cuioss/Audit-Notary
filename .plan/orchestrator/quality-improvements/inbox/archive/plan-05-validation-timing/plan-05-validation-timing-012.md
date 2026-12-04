envelope_version=1
sender_type=plan
sender_id=plan-05-validation-timing
epic=quality-improvements
kind=candidate-lesson
created=2026-12-04T07:18:23Z

Candidate lesson (source: plan-retrospective, aspects artifact-consistency, manifest-decisions, request-result-alignment, chat-history). Component: plan-marshall:phase-3-outline. Category: improvement. Confidence: high.

# Do not predict which survey files mutate from text hits; let the test run decide

## Context

Deliverables 3 and 4 were survey-scope deliverables (find browser-error assertions made before a field is left). The outline listed 11 files under `Files expected to mutate:`; only 1 of them changed (`web-e2e/tests/configuration.spec.js`, and only after the e2e run failed and fix TASK-10 was added). The files that did need the leave were `web-app/src/lib/views/threats/wizard.test.ts` and `web-e2e/tests/theme-readability.spec.js` (both listed as read-only survey files) and `web-e2e/tests/threat-model-wizard.spec.js` (unlisted; the 4-plan Q-Gate saw it as a low-confidence match and did not flag it). Declared-file recall was 55%. The text-pattern survey of TASK-6 (about 250 fill calls, a budget yield) also passed `configuration.spec.js` as unchanged.

## Root cause

The mutate list was picked at outline time from text-search hits (`aria-invalid`, fill calls), because `.svelte` is not indexed and Grep was denied. A text pattern cannot tell a browser-error assertion from a server-verdict or component-own one, so the prediction was a guess. The authoritative signal - which tests fail under the new behaviour - only exists after the core change lands.

## Proposed action

For a behaviour change whose test fallout is the question, the outline declares the survey population under `Files to survey:` only and makes no mutate prediction (or marks it low-confidence). The survey task runs the module tests (and hands back the e2e run) right after the core deliverable, edits what fails, and records per file why the rest stays. Q-Gate observations of unlisted matching files should land in the survey list instead of being left unflagged.

## Evidence

- artifact-consistency: affected_files_recall 54.5%, 10 declared-but-unrealized, 3 realized-but-undeclared
- decision.log 22:50:55Z: configuration, categories/editor, threats/editors, threats/sheet tests "found green as they are"
- decision.log 21:17:36Z: 4-plan Q-Gate observation on threat-model-wizard.spec.js, not flagged
- TASK-10 fixed configuration.spec.js after the e2e run, which the pattern survey had cleared
