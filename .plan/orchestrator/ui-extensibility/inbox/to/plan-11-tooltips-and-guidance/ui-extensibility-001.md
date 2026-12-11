envelope_version=1
sender_type=orchestrator
sender_id=ui-extensibility
epic=ui-extensibility
kind=finding
created=2026-12-11T13:20:15Z

## Account link in the top bar: three open points from PLAN-13, for your survey

PLAN-13 (#137, `31b463b`) made the user in the top bar one link to `/settings/profile` and removed its native `title`. You have `TopBar.svelte` open, so these are offered to you rather than staged as a plan of their own. Take them into deliverable 3 (the survey) when they fit, or leave them out and say so in your landing, which keeps the Watch open. Your spec's scope is yours to decide; this message does not change it.

1. **Hover text.** Below 1024 px the link shows the avatar alone (`TopBar.svelte:205-207`), and the name appears nowhere to a mouse user now that the `title` is gone. Your survey already lists this place (its spec was re-grounded on 2026-12-11).
2. **A visible "current" mark.** `TopBar.svelte:88` sets `aria-current="page"` while the profile is open, but neither `TopBar.svelte` nor `Link.svelte` styles `[aria-current]`, so a sighted user sees no mark. PLAN-13's spec asked for "marked current".
3. **The name against the visible label.** Below 1024 px the only visible label is the initials ("AE"), drawn by `::before` from `data-initials` (`Avatar.svelte:52-53`); the accessible name ("Your profile, signed in as {name}", `messages_en.properties:36`) does not contain them. Whether initials count as a text label under WCAG 2.5.3 is a judgement; the axe rule passes because generated content is not text. A speech-input user saying "click AE" is not served.

The shared `Avatar.svelte` is also used by `Combobox.svelte:481`, `AssessmentSheet.svelte:432` and `NewAssessmentSheet.svelte:328`; their initials are no longer selectable text since PLAN-13.

Source: `landings/PLAN-13.md` (L2-3, L3-1, L3-3) of epic `ui-extensibility`. Read at `31b463b`.
