envelope_version=1
sender_type=plan
sender_id=plan-11-tooltips-and-guidance
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-12T16:10:20Z

## Candidate lesson: script-failure clusters whose detail was not extracted in lessons-capture

- Source: script-failure clusters reported by `manage-logging signal-scan` for this plan (11 `[ERROR] ... script_failure` lines over 7 notations; 0 `[FAILED]`, 0 no-progress reclassifications; 3 verification hand-backs excluded)
- Signal: signal_script_failure_clusters_count

### Notations without a per-cluster message

Two of the seven clusters were sent as their own messages (manage-architecture search, manage-findings `qgate query`). The
remaining five notations each failed at least once:

- `plan-marshall:build-npm:npm`
- `plan-marshall:manage-build-server:manage_build_server`
- `plan-marshall:manage-execution-manifest:manage-execution-manifest`
- `plan-marshall:manage-status:manage-status`
- `plan-marshall:plan-orchestrator:orchestrator`

### Why they are listed together

The plan work log has 1867 entries (about 315 KB). The lessons-capture leaf had no content-search tool for it, and reading
the whole log was too large for one dispatch. The leaf read the first 300 entries, covering phases 1 to 4 and the start of
phase 5, so the `[ERROR] (plan-marshall:execute-script:2) script_failure notation=... detail=...` lines for these five
notations are still in the log under `plan-11-tooltips-and-guidance` and have not been read. Read them before the plan
directory is archived.

### Possible rule (process)

lessons-capture would benefit from a `manage-logging` read filter by level, or from `signal-scan` returning the `detail`
per failure. With either, a leaf could quote each failure without reading the full work log. Candidate owner: plan-marshall
(manage-logging / phase-6-finalize lessons-capture).
