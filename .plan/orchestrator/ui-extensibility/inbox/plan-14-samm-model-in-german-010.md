envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:55Z

component=web-app
category=bug
source_signal=automated_review
source_record=pr-comment c478ef (PR #155, coderabbitai review body, three points outside the diff, fixed by TASK-21)

# A per-content-language guarantee stopped at the components the diff touched

## Context

PR #155 made the web app show the SAMM model in the configured content language and mark model texts with `lang` where it differs from the interface language.

## What happened

CodeRabbit's review body named three gaps outside the diff, all confirmed in the code:

1. The model cache in `web-app/src/lib/samm/store.ts` was keyed by model version only; after saving `content-language=de` without a reload, client-side navigation returned the cached English model.
2. `GridTable.svelte` renders stacked column labels from `data-label` through `::before`, so the model language marked on the hidden header did not reach the visible label in the narrow `SammTrendView`.
3. `EvidenceEditor.svelte` dropped the model language when mapping question options, and `Select.svelte` rendered no `lang` on options.

TASK-21 fixed all three.

## Proposed rule

When a change makes content depend on a new setting, trace every path the content takes to the screen: the cache key (or its invalidation on the setting's change), CSS-generated text (`::before` from data attributes carries no `lang`), and generic option components that copy only `label`/`value`.
