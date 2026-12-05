envelope_version=1
sender_type=plan
sender_id=plan-11-residue-collector
epic=quality-improvements
kind=candidate-lesson
created=2026-12-05T21:52:13Z

# Candidate lesson: source-scan guards over Svelte components need the parser and planted counter-examples from the start

**Component:** web-app (web-app/src/lib/components/components.test.ts, kit guards UA-119 / UA-120)

**What happened:** the kit guards UA-119 (no class: directive) and UA-120 (no state-backed bind:this reference) were first written as regex scans over the .svelte source. CodeRabbit found a bypass in all three review rounds. 6 of the 11 fixed review findings of the run are on this one file:
- 4b731d: the guarded directory list omitted brand/, which doc/concepts/visual-design.adoc names as part of the kit. The list was hand-kept instead of derived.
- e7ee34: a class: directive after an attribute holding an arrow function (`=>`) was missed, because the tag regex stops at the first `>`.
- 72b7cf: an identifier ending in `$` defeated `\b`.
- 9d585a: the parser version crossed a comma in a multi-declarator `let` and read a sibling's `$state()` initializer.
- 48f0de: `$state() as T` is a TSAsExpression in the Svelte parse tree, so the AST check missed it.

**Evidence:** manage-findings pr-comment resolution=fixed: 4b731d, e7ee34, 72b7cf (TASK-19), 9d585a (TASK-23) and 48f0de (TASK-25). Every comment cites the path instruction "Check a guard's predicate against the scenario the guard exists for".

**Proposed rule:** a guard that scans component source parses it with the Svelte parser (svelte/compiler parse) and walks the declarator of the bound name. It unwraps TS assertion nodes (TSAsExpression, TSSatisfiesExpression, TSNonNullExpression) and derives its file population from the one kit inventory. It ships with planted counter-examples for attribute order, `$`-suffixed names, multi-declarators and TS assertions, next to the positive control.
