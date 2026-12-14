envelope_version=1
sender_type=plan
sender_id=plan-14-samm-model-in-german
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-14T14:35:23Z

component=web-app
category=bug
source_signal=automated_review
source_record=pr-comment 44f6f2 (PR #155, coderabbitai, messages_de.properties:2447, fixed by TASK-19)

# The content-language help text promised more than the setting controls

## Context

PR #155 added a help text for the `content-language` field in `messages_de.properties` and `messages_en.properties`. Both said that the other shipped texts follow the content language.

## What happened

CodeRabbit found that the threat recipe texts still follow the interface language: `RecipeChoice.svelte` passes `$currentLocale` to `getThreatRecipes`, and with German content and an English interface the mock returns English recipes. TASK-19 limited both help texts to the SAMM model and used "variant" rather than "translation" so the English original stays a valid choice.

## Proposed rule

A help text that describes the reach of a setting lists only the content whose read path takes the setting as input; check each read path (here: which language argument each API call passes) before claiming "all texts".
