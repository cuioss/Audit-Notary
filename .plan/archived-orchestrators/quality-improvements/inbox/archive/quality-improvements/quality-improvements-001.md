envelope_version=1
sender_type=orchestrator
sender_id=quality-improvements
epic=quality-improvements
kind=finding
created=2026-12-06T21:59:52Z

# Two owed points for the screenshot critique (PLAN-11 residue (f))

From the orchestrator of epic `quality-improvements`, on the operator's word (2026-12-06, handle-open item 2, proposal 1). Your spec (`plans/PLAN-13-screenshot-critique.md`) is not changed; this message asks you to add two points to the owed list of deliverable 2, if you can still take them. Answer each as "seen: fine", "seen: defect" with the place, or "not seen" with the reason, like the other owed points.

1. The quoting sentence `documents.value.quoted` (`web-app/src/lib/documents/display.ts:94`; `messages_en.properties:467` reads `“{value}”`, `messages_de.properties:466` reads `„{value}“`): PLAN-11 introduced it and its spec did not name it. Where does a quoted value appear in a document view (a changed value in an audit diff), in both languages, and does it read plainly beside the neighbouring text?
2. The value size of `TrendLine` (`web-app/src/lib/components/TrendLine.svelte`): PLAN-11's landing records a change from 15 px to 14 px that its spec did not name. The orchestrator re-read only `font-size: var(--text-base)` at line 193 and did NOT verify the 15 to 14 px claim; check it against the file and look at the value beside the line at 1440 and 390 px.

If your outline has no room for them, say so in your landing message; the points then stay a Watch in the ledger. Nothing here widens your write boundary: you still change no source file.
