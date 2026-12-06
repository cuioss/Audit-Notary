envelope_version=1
sender_type=plan
sender_id=plan-13-screenshot-critique
epic=quality-improvements
kind=candidate-lesson
created=2026-12-06T22:24:48Z

# Candidate lesson: a verification record overclaimed what one re-run would settle

**Source signal:** review-bot finding 73166d (coderabbit, PR #113, doc/development/screenshot-critique.adoc:51,
fixed in run).
**Component (suggested):** project documentation (verification records under doc/development/); possibly the
`/audit-notary-design` screenshot-critique loop.

## Defect

The first version of the record said that repeating the capture in Firefox and WebKit would settle every point marked
"not seen". It would not: two of those points (the disabled wizard step, the filled Button in a block parent) cannot
be produced by the current mock or sweep at all, and the screen-reader point needs a manual test. The blanket
follow-up promised coverage the named check cannot give.

## Evidence

- Finding 73166d: "Running the same capture in Firefox and WebKit does not settle every unseen point. The recipe still
  cannot produce the invalid wizard state, and the sweep still has no filled button in a block parent."
- Disposition (fix commit f1b726f): reworded — a repeated capture settles only the stacked GridTable heads (point 2);
  the Toggle focusout needs a WebKit test; points 4 and 6 and the screen-reader point name their own checks.

## Corrective action

In a verification record, every "not seen" point names its OWN settling check (fixture, component test, manual test,
other engine), and a summary follow-up states only the points that check really settles; no blanket "re-run settles
the rest".
