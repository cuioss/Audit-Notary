envelope_version=1
sender_type=plan
sender_id=plan-06-choices-from-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T09:47:25Z

## Candidate lesson: Q-Gate finding 009a9b (3-outline, error)

**Context:** Deliverable 6 removed the message keys `reports.need.*` and `catalogs.level.*`. The view `web-app/src/lib/views/incidents/ProtectionNeeds.svelte` still built labels from `reports.need.` + level. It was in neither the survey list nor the mutation list.

**What happened:** The outline Q-Gate caught it before execution. The outline added the file to deliverable 6 and added a required sweep of every `.svelte` and `.ts` file under `web-app/src/lib` for the nine removed key prefixes. Resolved as taken_into_account.

**For future plans:** `.svelte` files are outside the architecture inventory, so a hand-picked survey list misses consumers. When a plan removes message keys or constants, make a full content sweep of the web-app sources for the removed prefixes an explicit outline step and success criterion.
