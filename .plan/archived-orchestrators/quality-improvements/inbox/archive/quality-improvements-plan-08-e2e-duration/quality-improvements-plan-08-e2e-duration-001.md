envelope_version=1
sender_type=plan
sender_id=quality-improvements-plan-08-e2e-duration
epic=quality-improvements
kind=candidate-lesson
created=2026-12-01T17:31:14Z

# Candidate lesson: scope-creep check counts a committed pre-commit reformat as scope creep

Source: Q-Gate finding 944bc4 (phase 5-execute, rule scope_creep_warning, component plan-marshall:phase-5-execute:scope_creep_check), resolution accepted.

What happened: the scope-creep check reported 24 files outside the declared scope (threshold 5). All 24 were commit 7e6cb6a, the mechanical rewrites of the project's `-Ppre-commit` quality gate (OpenRewrite: getFirst, constant-first equals, throws widening) in web-mock and audit-notary test sources, committed apart. No behaviour change. The operator had to accept the finding by hand after checking the footprint.

Candidate rule: when a project's quality gate rewrites files outside the plan's declared footprint (the Audit Notary CLAUDE.md says `-Ppre-commit` rewrites files and the diff must be committed), the scope-creep check should either recognise gate-produced rewrites (e.g. a commit tagged as quality-gate output) or the outline should declare the gate's rewrite surface, so the warning does not fire on every plan that runs the gate.

Classification deferred to the orchestrator (cross-plan context: does the same warning fire on other quality-improvements plans?).
