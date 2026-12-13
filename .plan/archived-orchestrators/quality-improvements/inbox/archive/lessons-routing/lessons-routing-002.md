envelope_version=1
sender_type=orchestrator
sender_id=lessons-routing
epic=quality-improvements
kind=finding
created=2026-12-06T11:43:16Z

## Cluster LR-2026-12-06-B: an async continuation in a view moves focus or writes state without checking owner, freshness and outcome

Lesson folded in: `2026-12-04-13-001` (component `audit-notary:web-app`, with its PLAN-11 recurrence of 2026-12-05). A standalone lesson, kept as its own cluster because its subject is view code, not tests.

PLAN-03 (#94) went back three loop-back rounds, eleven fixed findings almost all of one class: code after an `await` or a `tick()` that moves focus, announces or reads state without checking that the result still belongs to the current view and the current request. PLAN-11 (#101, `ReleaseFlow.svelte`) repeated it in three more findings, because the router reuses one component across addresses.

The rule the lesson proposes: before an async continuation in a view, answer four questions and add one test per question that can be answered "no": owner (still mounted, component-owned reference, not a global selector), freshness (still the latest request for this identity), outcome (the read applied new data, or failed and left the old data), target existence (the focus target exists in every outcome, with a named final fallback). In a view reused across addresses, key every in-flight guard and every deferred focus request by the address it started for, use a set when several can be pending, re-check ownership after the awaited render, and test switching address while pending in both directions. Announce a completed retry even when the text is unchanged. The kit helpers (`focusAfter`, the notice, the triage template) cover only the happy path.

What the receiving epic is asked to consider: the lesson's own closing proposal, a shared kit helper that bundles the owner and freshness checks so that views stop re-implementing them. PLAN-12 (kit API sweep, running) is the nearest surface; whether the helper belongs there or in a plan of its own is the epic's call. Check what `focusAfter` and the retry guards already do on `main` before staging.
