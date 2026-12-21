envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:28Z

## Candidate lesson: two architecture concerns of the review were deferred, not fixed

Source signal: review-bot finding 3c8c61 (CodeRabbit review body on head 873c9ea0, PR #195, plan tags-on-persons), items 2 and 3, accepted without code change.

Records:
- Item 2: the profile now sends the whole tag list on every save of the own entry (PUT /api/v1/directory/me), with no version precondition. Once a durable backend honours the documented replacement, a second tab opened before a tag change can silently undo it with an unrelated edit. Disposition: accepted; the register row names no precondition for any member; "A precondition or a partial update of the own entry is a change of that contract, owned by the server with the libraries PLAN-18, not by the mock."
- Item 3: a tag-only edit of the prefill form while the create request is in flight leaves the acknowledged row looking like an unsent draft; a resubmit calls create again. Name and membership edits already had this; tags add a new trigger. Disposition: accepted; binding an acknowledged row to its pseudonym is a change of the prefill flow, and the mock replays fixed entries.

Why transmit: both are real for a durable backend and were handed to another plan by narrative only. The epic should decide whether PLAN-18 (or a prefill-flow plan) carries them explicitly.
