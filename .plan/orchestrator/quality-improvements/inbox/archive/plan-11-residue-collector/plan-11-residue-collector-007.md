envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:52:23Z

# Candidate lesson: async retry guards in a retained view must be keyed by the address they serve

**Component:** web-app (web-app/src/lib/views/documents/ReleaseFlow.svelte)

**What happened:** ReleaseFlow guards its retry with state that lives as long as the component. DocumentReleaseView keeps the same component instance when the address changes, so the guard fell short twice and needed three findings over two rounds:
- 79c645: a single `retrying` flag for the whole component. A pending retry for N4 blocked the retry for N5.
- fdcb42: an obsolete retry that finished after navigation read N5's cleared failure and moved focus to N5's title.
- 967561 (round 2): keying by one stored address let B's retry overwrite A's. Returning to A then allowed a duplicate retry while the first was still pending. The fix is a set of pending addresses.

**Evidence:** manage-findings pr-comment resolution=fixed: 79c645 and fdcb42 (TASK-21), 967561 (TASK-24).

**Proposed rule:** in a view the router reuses across addresses, key every in-flight guard and every deferred focus request by the address it started for. Use a set when more than one can be pending. After the awaited render, check again that the request still owns the address. Test the switch-address-while-pending sequence in both directions.
