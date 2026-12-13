envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:50Z

component=audit-notary-web-app-npm
category=bug
source=pr-comment ce7523 (PR #112, coderabbitai, web-app/src/lib/views/AppRouter.svelte:148; resolution fixed by TASK-15)

# Removing a {#key} remount for focus preservation removed retry-on-navigation for failed initial loads

To keep focus on query navigation (decision D4), AppRouter.svelte stopped remounting the report views. SammTrendView and SammCompareView load their initial data only on mount, so after a failed initial load the error stayed on screen through later query navigation until a reload; the remount had been the implicit retry.

## Rule

When removing a remount (a {#key} block) to preserve state or focus, list what the remount did implicitly (re-running onMount loads, resetting error state) and keep each behavior explicitly; here a failed initial load is retried when the query changes, without remounting initialized controls.
