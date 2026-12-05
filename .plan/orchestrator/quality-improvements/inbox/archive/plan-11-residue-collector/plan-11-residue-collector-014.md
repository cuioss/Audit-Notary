envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:57:42Z

# Candidate lesson: files found during execute stay in decision-log prose and never reach the declared footprint

**Component:** plan-marshall:phase-5-execute (planned-failure exceptions, design decisions that move the write set) / plan-marshall:manage-references

**What happened:** during execute, tasks found files the plan had not declared, and one declared file turned out not to need a change. Each was written into the decision log as prose. None was added to (or removed from) the task steps or the declared references. At the end the declared and realized sets disagreed: 1 declared file was never changed and 5 changed files were never declared. The scope check passed only because 5 equals its limit.

**Evidence:**
- Decision log 2026-12-05T15:01:12Z (TASK-7): "words.test.ts is not among TASK-8 step targets ... so TASK-8 must also update words.test.ts:222,229".
- Decision log 15:56:03Z (TASK-14): the UA-069 decision kept the wording, "so the catalogues need no edit" - and new.test.ts, added to D8 by the 4-plan quality check (finding 849517), was then never changed.
- Decision log 17:38:41Z: the e2e run found the incident stage dropped; the fix went into IncidentSheet.svelte, which no deliverable declared. TASK-16 also edited doc/concepts/visual-design.adoc for the #87 review body.
- Retrospective: manifest rule declared_vs_realized_set failed (outline_only 1, references_only 5). Fix-tasks leaf: "The scope check found 5 files changed on the branch outside the planned file lists ... 5 is exactly its limit".

**Proposed rule:** when a task finds a knock-on file or a design decision drops a declared one, the executor records it through the structured surface (add the file to the owning task's steps or to the references with its reason) in the same step, so the declared set tracks the work and the scope check measures real drift.
