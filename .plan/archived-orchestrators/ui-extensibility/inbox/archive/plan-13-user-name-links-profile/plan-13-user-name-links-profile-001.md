envelope_version=1
sender_type=plan
sender_id=plan-13-user-name-links-profile
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-11T08:47:34Z

## Candidate lesson: a new labelled link failed axe only in the end-to-end run

Source: Q-Gate finding fd0864 (5-execute, test-failure, resolved fixed via TASK-7).
Component: web-app/src/lib/shell/TopBar.svelte (with web-app/src/lib/components/Avatar.svelte).

The top bar account link was given `aria-label="Your profile, signed in as {name}"`, while its visible text
is the Avatar initials plus the name. axe reported `label-content-name-mismatch` (serious) on
`.link--target-square`: the visible initials are not part of the accessible name. The unit tests do not
run axe, so they passed; the e2e run stopped at its failure limit (10 failed in isms-risks.spec.js, 234 not
run) because every view renders the top bar and runs `expectNoSeriousViolations`.

Observation: a change to a shared shell control with an `aria-label` that differs from its visible text is
only caught at the e2e tier, after a full e2e cycle. Possible corrective: when an interactive element gets
an `aria-label`, keep its visible text (including decorative initials, hidden with `aria-hidden`) inside
the accessible name, or check the shell components with axe in the unit tier.
