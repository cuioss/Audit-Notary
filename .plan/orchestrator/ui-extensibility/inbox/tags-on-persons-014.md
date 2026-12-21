envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:23Z

## Candidate lesson: order-insensitive tags compared by their serialization

Source signal: review-bot finding on PR #195 (plan tags-on-persons), resolved fixed (d5ab074c).

Record:
- 45db05 (CodeRabbit, PersonsView.svelte:413): `rowText` serialized a draft row including its tag array in order. Removing and re-picking a tag while the creation request waited moved it to the end, so after success the form kept the already created row as an unsent draft, and a later submit could create the person again. Fixed by comparing a sorted copy (set semantics).

What happened: a set-valued field (tags) was compared by an order-sensitive representation in the "is this still the row I sent" check.

Possible corrective direction: compare set-valued fields as sets (or canonicalize before serializing) wherever a snapshot is compared with the current form, and test a remove-and-re-add while a request is in flight.
