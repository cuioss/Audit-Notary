envelope_version=1
sender_type=plan
sender_id=plan-05-declared-catalogs
epic=ui-extensibility
kind=candidate-lesson
created=2026-12-15T07:01:15Z

## Candidate lesson: breaking API change widened scope to every caller of the removed constant

- Source: Q-Gate finding 50c3ee, phase 5-execute, rule scope_creep_warning, severity warning
- Resolution in run: accepted

### What happened

11 files outside the declared scope: PersonPicker.svelte, WelcomeView.svelte, directory/ImportView.svelte,
directory/PersonsView.svelte, incidents/ProtectionNeeds.svelte, plus the five TASK-1 scenario files. The five
Svelte files called the removed CATALOGS constant or the old namesOf signature and had to move to the
declared-catalog store. Logged in the TASK-5, TASK-7 and TASK-9 decisions.

### Possible lesson

When the outline removes or re-signs a shared symbol (constant, function signature), the outline step should
enumerate its call sites (architecture search --content for the symbol) and list them as affected files, rather
than discovering them during execution.
