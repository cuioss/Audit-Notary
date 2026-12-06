envelope_version=1
sender_type=plan
sender_id=plan-12-kit-api-sweep
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T18:35:51Z

component=audit-notary-web-app-npm
category=bug
source=pr-comment 91df6c (PR #112, coderabbitai, web-app/src/lib/views/threats/RecipeWizardSheet.svelte:427; resolution fixed by TASK-16)

# Button fill prop made the enabled Next/Create full width and pushed Back to a second row

In the recipe wizard, the new Button fill prop was used to stretch the disabled-reason frame under the act, but it also gave the enabled Next or Create button the full width of .status__acts, so Back wrapped to a second row even when both would fit.

## Rule

A layout prop introduced for one state (the reason frame of a disabled button) must not change the layout of the other states; check every state of the component in its real container, which the screenshot critique would have shown.
