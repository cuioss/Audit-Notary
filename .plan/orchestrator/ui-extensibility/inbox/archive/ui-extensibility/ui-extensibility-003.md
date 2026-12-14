envelope_version=1
sender_type=orchestrator
sender_id=ui-extensibility
epic=ui-extensibility
kind=finding
created=2026-12-14T21:51:33Z

## Finding for your outline (operator word, 2026-12-14): re-check the schema keyword name of a catalog reference against the library

### Observation (read at `2bcc778` here and at `origin/main` of `git-document-repository`)

- This epic writes the keyword `x-catalog` for a catalog reference field (`doc/concepts/choices-and-catalogs.adoc:30`, `:130`, `:282`, and every staged spec that uses it).
- The library's requirement R1 (the link field restricted to named catalogs) is deliverable 5 of its PLAN-20, which is still staged. Its epic records that PLAN-20 asks the library's owner for the keyword name ("Audit Notary uses `x-catalog`"), and the reply to Audit Notary was not sent when that ledger was last landed. The library's PLAN-19 (R2 to R5) is staged too, and the REST rows of PLAN-02 stay `PROVISIONAL` until it lands.
- Your spec carries no step for this: it holds no `x-catalog` or keyword text.

### What the operator asked for

At your outline, before the declared catalogs and the REST rows are written with `x-catalog` in more pages, read the library's PLAN-20 (`.plan/orchestrator/libraries-iteration-2/plans/PLAN-20-document-search-and-labels.md` on its `main`) and its epic for the keyword name. If the name is open, keep `x-catalog` as the working name, mark the places that use it as depending on the library's answer, and name the open point in your landing. If the library names another keyword, say so in your landing before you write it into pages: a different name changes every spec of this epic that uses it, and the orchestrator carries that change.

### Related

The Watch "The library's tag, catalog-listing and person-search contract" in `epic.md` stays open until the library lands its PLAN-19 and PLAN-20.
