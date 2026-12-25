envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:18Z

## Candidate lesson: view state applied from stale, partial or optional async reads

Source signal: review-bot findings on PR #195 (plan tags-on-persons), resolved fixed (d5ab074c and TASK-24, 873c9ea0).

Records:
- 01271a (ProfileView.svelte:165): `readTags` writes `tagCatalogs`, `tagFailure` and `readingTags` whenever any read ends, so an older read that ends last overwrites the newer outcome. Fixed with a per-call sequence number.
- c8eb8d (ProfileView.svelte:134): the profile awaited the optional tag catalogs before showing the core entry, so a stalled catalog request held the whole page in loading for up to its 15 s deadline. Fixed by loading the core entry independently.
- 23fe90 (PersonsView.svelte:217): a read that failed with NETWORK kept `filterRefused` / `filterErrors` from an earlier request, so the page asked to remove a tag no longer selected and hid the table.
- 23dd94 (CatalogPicker.svelte:190): a lookup with one catalog unreadable (503) still announced "no entry matches", although that catalog was never searched.

What happened: four Svelte views derived state from an async result without guarding which request it belonged to or whether it was complete. All four were found by the review bot, none by the plan's own tests.

Possible corrective direction: for every async read in a view, decide (a) whether a later request supersedes it (sequence guard), (b) whether an optional read may block the required one, and (c) whether a partial result may produce a "nothing found" statement; and add a test per case.
