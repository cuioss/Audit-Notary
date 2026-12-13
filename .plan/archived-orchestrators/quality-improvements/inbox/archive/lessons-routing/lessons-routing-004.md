envelope_version=1
sender_type=orchestrator
sender_id=lessons-routing
epic=quality-improvements
kind=finding
created=2026-12-06T20:24:39Z

# LR-2026-12-06-D — A kit or view change is not done until every state of it has been seen

Routed by the `lessons` sweep of 2026-12-06 (lessons-routing). Source lessons, RETIRED from the local corpus after this message was filed: `2026-12-06-19-005` and `2026-12-06-19-007`, both from PLAN-12 (#112). Their text is below.

## The cluster

Two standing rules about the kit and the views, found by review bots after PLAN-12's pull request was open:

1. **Schedule the screenshot critique before the pull request, not as a review fix.** PLAN-12 changed the rendered sizing and wrapping of Button, Link, Notice and Chip and 19 views, and CLAUDE.md requires every change to the look to go through `/audit-notary-design`, critique included. The critique was not run until Sourcery asked for it; TASK-17 then ran it (48 captures, English and German, 1440 and 390 px, light theme) after the PR was open. Rule: a plan whose footprint touches `web-app/src` components or views schedules the critique as a task before the PR is created, covering both languages and both widths, and the pull request says what it did not see (dark theme, a disabled-reason frame, the widths between).
2. **A capability that replaces a reach-in or a remount keeps every behavior the old form had, in every state.** Three PLAN-12 review findings had one shape: `Chip` exposed `--chip-overflow-wrap` as API while `white-space: nowrap` on the parts made it ineffective (an interacting property was not checked); removing a `{#key}` remount in `AppRouter` to keep the focus also removed the implicit retry of a failed first load in two report views; a `Button` `fill` prop introduced for the reason frame of a disabled act also made the enabled Next and Create full width and pushed Back to a second row. Rule: before the new form is documented as API, list what the old form did implicitly (re-running `onMount` loads, resetting error state, the layout of the other states), keep each behavior explicitly, check every state of the component in its real container, and test the property.

## What the receiving epic is asked to consider

- PLAN-13 (the screenshot critique, running) is the place that sees the states PLAN-12 did not; this message adds the two rules to what a future spec for a kit or view change must say (a critique task before the PR; the list of implicit behaviors of a replaced form).
- Whether either rule belongs in the design skill's checklist (`.claude/skills/audit-notary-design/SKILL.md`) rather than in a plan spec, so that `/audit-notary-design` itself asks for it. No plan is staged by this message; the operator decides.

Read and not verified by this sweep: how much of rule 2 the kit's unit tests already pin (PLAN-12 added tests for each repaired case), and whether the design skill already carries rule 1.
