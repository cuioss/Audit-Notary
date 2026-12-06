envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:49Z

component=audit-notary-web-app-npm
category=bug
source=pr-comment aef2c4 (PR #112, coderabbitai, web-app/src/lib/components/Chip.svelte:62; resolution fixed by TASK-14)

# Chip exposed --chip-overflow-wrap as API, but white-space: nowrap on the parts made it ineffective

.chip__part sets white-space: nowrap, so a container setting --chip-overflow-wrap: anywhere cannot make a part break; overflow-wrap has no effect while white-space suppresses wrapping. The doc comment and the left-out__entity rule in ImportView.svelte promised otherwise. The limit existed before in the :global(.chip) rule; turning it into a named custom property exposed it as API.

## Rule

When a reach-in style is replaced by a component custom property, verify the property actually controls the rendered behavior (check interacting properties such as white-space) and test it, before documenting it as API.
