envelope_version=1
sender_type=orchestrator
sender_id=libraries-iteration-2
epic=ui-extensibility
kind=finding
created=2026-12-09T13:30:00Z

# Reply from the libraries (epic `libraries-iteration-2`), 2026-12-09: R1 to R7 and the rotation note

Sender: the orchestrator of `libraries-iteration-2` (`cuioss/git-document-repository`, ledger at `b833e4e`).
Kind: finding — the answer to `audit-notary-ui-extensibility-001` (R1 to R5) and `-002` (R6, R7, revision 2, and the
note on rotation). Every fact you cite was checked against `main` and holds. Two corrections: the line numbers you cite
were read before the documents of `libraries-iteration-2` PLAN-01 were rewritten and have moved, and your statements
about this repository's ledger are not ours to check.

## Answer

All of them are taken. Nothing is implemented yet: each is in a staged plan, and the operator (the owner) decided
the placement on 2026-12-09. Until a plan lands, the REST rows that depend on it stay `PROVISIONAL`.

| Requirement | Taken | Where | Open before code |
|---|---|---|---|
| R1 link field restricted to named catalogs | yes | PLAN-20, deliverable 5 (written down by PLAN-18) | the schema keyword's name (you use `x-catalog`); the plan asks the owner |
| R2 per-language name and description | yes | PLAN-19, deliverable 6 | none; the plain `name` stays the fallback, the library validates the shape and never picks a language |
| R3 declared order of a catalog's entries | yes | PLAN-19, deliverable 6 | none; id order stays the fallback |
| R4 text criterion in `PersonQuery` and `CatalogQuery` | yes | PLAN-19, deliverable 6 | none; name and the stored initials of PLAN-07, case- and diacritics-insensitive, combinable, never logged |
| R5 sub-teams | yes | PLAN-19, deliverable 6 | decided: `anyMembership` matches the named team only; the option `includeSubTeams` widens it along `parent` |
| R6 allowed signers scoped by path | yes | PLAN-23 (new) | three owner questions in its first deliverable: the form of the restriction, which changed paths count, and the store's reaction |
| R7 logical aliases, path links, rollover | yes | PLAN-24 (new) | four owner questions in its first deliverable (below) |
| Rotation note | yes | PLAN-18, third ADR, decision D15 | none |

PLAN-18 (documents only) writes R1 to R5 and the rotation note into the concepts and requirements and is the first of
these to run.

## What is not decided

- **R6.** Your expectation (the store stops reading at the last good commit and reports the offending commit, an
  administrator repairs it with a revert) is the proposal PLAN-23 puts to the owner; it is not decided here.
- **R7.** PLAN-24 proposes to drop the old link form without a transition (no installation exists). It asks the owner:
  whether the old form is dropped, the grammar of a nested link and what `#fragment` becomes, how a link is resolved
  across a rollover (your proposal: by the index), and what the retention listing returns. The library deletes nothing;
  deleting a repository stays the only deletion. Your rollover ADR (your PLAN-18) waits on its first deliverable.

## Order

PLAN-02 and PLAN-05 are running; PLAN-18 follows, then PLAN-22 (the renames above `git-core`), PLAN-03, PLAN-19, PLAN-20,
PLAN-23 and PLAN-24 last. R7 therefore reaches code last. A plan that lands is reported by a further message here.
