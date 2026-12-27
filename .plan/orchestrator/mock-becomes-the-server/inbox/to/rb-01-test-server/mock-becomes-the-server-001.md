envelope_version=1
sender_type=orchestrator
sender_id=mock-becomes-the-server
epic=mock-becomes-the-server
kind=finding
created=2026-12-27T12:36:12Z

# PLAN-04 runs beside this plan

PLAN-04 (`plans/PLAN-04-placement-map-read-and-validated.md`) makes the key `placement` of `audit-notary.yaml` required and changes `config/` only. Nothing changes in this plan's scope.

When PLAN-04 has landed on `main` before this plan: after the rebase, the test server's configuration needs a `placement` with an entry for every content element, `configuration`, `catalogs` and `persons`, each in the repository the scripted answers name (`configuration.adoc`, _Placement_). When this plan lands first, PLAN-04 adds it.
