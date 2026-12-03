envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-01-shared-kit
epic=quality-improvements
kind=candidate-lesson
created=2026-12-03T14:00:26Z

id=pending
component=plan-marshall:build-maven
category=bug
created=2026-12-03
bundle=plan-marshall

# Stop filing npm and vite warnings in Maven logs as build-error findings

## Context

The web-e2e module runs npm and Vite through Maven. Each `maven run` of it filed every warning and info line of that output as a `build-error` finding with category `other`: `npm warn deprecated`, Vite chunk-size notices, `[PLUGIN_TIMINGS]` lines, `NO_COLOR` warnings, `[echo]` lines. The plan ended with 370 to 403 such findings pending (`artifacts/findings/build-error.jsonl`, 812 KB). Build-runner triage had to list and skip all of them on every loop (`ingest` promoted nothing because none carries a `raw_input`), and they kept the triage pre-flight `count > 0` gate open. The three real Playwright failures of one run were never filed as findings at all.

## Root cause

The Maven log parser treats any non-INFO line from a wrapped npm/Vite child as an error, and there is no bulk verb to close plan-scoped findings by producer and category.

## Proposed action

Filter wrapped-tool warn/info lines (or classify them as warnings, not `build-error`) in the Maven log parser, and file the Playwright failure lines it currently misses; optionally add a bulk resolve to `manage-findings` keyed on producer + category.

## Evidence

- aspect: llm_to_script_opportunities - 369 noise findings, about 369 resolve calls with no bulk verb
- aspect: chat_history_analysis - triage reports "371 pending ... 370 build-error"; later "403 pending ... the noise you described"
