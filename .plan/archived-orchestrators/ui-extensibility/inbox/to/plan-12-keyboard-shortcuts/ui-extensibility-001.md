envelope_version=1
sender_type=orchestrator
sender_id=ui-extensibility
epic=ui-extensibility
kind=finding
created=2026-12-12T18:29:01Z

## Finding folded into your plan by the operator (2026-12-12): a dialog whose first focus is an IconButton needs two Escapes

The operator folded this defect of PLAN-11's landing (#143, `07ad3f4`) into your plan, because your plan owns the Escape
and save-key rules of `Dialog.svelte` and the kit's shortcuts. Your spec is not edited, since you have already started; take
it as an added deliverable and name it in your landing.

### Observation (re-read at `07ad3f4`)

- `web-app/src/lib/components/Tooltip.svelte:294-296`: `onfocusin` sets `focusIn = true` for any focus, with no
  `:focus-visible` test. The followFocus holder of the same file does test it (`focusedByKeyboard`, `:152`).
- `Tooltip.svelte:239-245`: the window's capture-phase `onkeydowncapture` calls `preventDefault()` and `stopPropagation()`
  for Escape whenever a tooltip is shown.
- Effect: a dialog that opens with its close `IconButton` focused (programmatic focus, no keyboard focus ring) shows that
  button's tooltip; the first Escape only dismisses the tooltip, so the dialog closes (or asks to discard its changes) on the
  second Escape. A mouse click or a tap on an `IconButton` also leaves its tooltip open until blur.
- Only `web-e2e/tests/configuration.spec.js` was adapted in #143. Any other dialog test that presses Escape with an
  `IconButton` focused is exposed to the same behaviour; whether other suites break is not shown by reading.

### What the operator asked for

Fix it in your plan: the tooltip's own-focus trigger shows only for keyboard focus (`:focus-visible`), as the followFocus
holder already does, and the Escape rule of a dialog stays one Escape for one dismissal. Add to your deliverables and your
`## Expected Surface`: `web-app/src/lib/components/Tooltip.svelte`, its tests in `components.test.ts` (a tooltip inside a
dialog whose first focus is an `IconButton`: one Escape closes an unchanged dialog; a click does not leave a tooltip open),
and `web-e2e/tests/configuration.spec.js` where the adapted Escape expectation can go back to one key. Keep the capture-phase
dismissal for a tooltip that is really shown by keyboard focus or hover.

### Related

The analysis is `landings/PLAN-11.md`, findings L3-1 and L3-2; the Open Defect in `epic.md` is closed when you land.
