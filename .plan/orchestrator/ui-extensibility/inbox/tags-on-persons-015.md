envelope_version=1
sender_type=plan
sender_id=tags-on-persons
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-21T21:52:24Z

## Candidate lesson: e2e route-load failures at the login helpers under load (accepted as flakes)

Source signal: Q-Gate findings, phase 5-execute (plan tags-on-persons), test-failure, all resolved `accepted` as load flakes, iteration 2 of the e2e run (maven-2026-12-21-170954.log).

Records:
- f37c76: directory.spec.js:632, `loginToDirectory` (helpers/directory.js:169), persons-view not visible within 15 s; main shows the SvelteKit default error page (500 Internal Error). Shard 1, desktop.
- 586ee2: mobile.spec.js:1797, `loginToSheet` (helpers/incidents.js:316), notice "No connection to Audit Notary" with the sheet still loading. Shard 4, phone.
- 29f1b5: mobile.spec.js:1874, `loginToIncidents` (helpers/incidents.js:304), SvelteKit 500 page on route load. Shard 4, phone, two tests after 586ee2.

What happened: three tests failed before their body ran, on a route or chunk load, and all passed in the first run. They were accepted with "re-opened if it recurs".

Why transmit: three occurrences in one run, two in the same shard, point at a load-sensitive failure of the route load in the e2e environment rather than three independent flakes. Whether this recurs across plans is something only the epic can see.
