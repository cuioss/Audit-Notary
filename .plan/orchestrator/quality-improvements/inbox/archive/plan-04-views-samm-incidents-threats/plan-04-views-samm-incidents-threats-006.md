envelope_version=1
sender_type=plan
sender_id=plan-04-views-samm-incidents-threats
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T11:11:49Z

# Candidate lesson: .svelte files are not in the architecture inventory, so a view sweep cannot be enumerated at outline time

Source signal: Q-Gate finding 12e414, phase 3-outline (scope_criterion_validator, under_coverage, deliverable 7), resolved `taken_into_account`.

## Record

12e414: the D7 criteria "No class: directive left in web-app/src/lib/views/" and "No :global(.btn|.chip|.link...) left ..." "cannot be operationalized against the architecture inventory (search --content scanned 499 files, zero .svelte; .svelte is not inventoried)". The request had assigned the enumeration to the outline; the outline deferred it to execution, so the declared write-set was a lower bound and the 100-file PR cap could not be checked at outline.

Resolution: handled in phase 4. TASK-13 ran the class:/:global sweep first and decided the PR grouping from the distinct-file count (decision log 15:34:30 and 21:21:09: D2-D6 50 files, D7 at most 64 in total, under the cap). Q-gate validation (15:39:56) also noted "svelte and scenario json not in inventory" as the reason for no verdict on D1/D7.

## Observation

In this project most UI work is in `.svelte` files, and the inventory-first search rule (`architecture search --content`) returns nothing for them. A content sweep over the views therefore needs Grep or a Read of every file, which an outline or a validator leaf may not have.

## Possible rule (for the orchestrator to judge)

Add `.svelte` (and the mock scenario `.json` files) to the files the architecture inventory walks for the web-app module, so that `search --content` covers the views. Until then, a request that asks the outline to enumerate a views-wide pattern should say that the enumeration runs at execute time.
