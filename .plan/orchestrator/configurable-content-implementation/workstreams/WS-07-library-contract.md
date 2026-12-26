# WS-07: The library's contract

epic: configurable-content-implementation

> Charter document for one workstream. Tracked in the `workstreams[]` field of the epic header, `status.json`.

## Charter

The schemas and the register follow what the library has built for the requirements R1 to R5 and R7.

## Scope

- In scope: the keyword of a restricted link field; the format of a person field; the provisional rows for tags, catalogs and persons; the path form of a reference to a catalog entry and of a tag
- Out of scope: R6 (WS-06); the links to documents (PLAN-06); the placement by logical aliases (WS-06)

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-12-catalog-keyword-of-the-library | shipped (#265) | `gdr-person` for person fields was not part of it |
| PLAN-19-catalog-references-in-the-path-form | staged | after PLAN-05, before PLAN-06; about 300 files in four parts |
| PLAN-20-person-format-of-the-library | staged | about 26 files; may run beside PLAN-05, never beside PLAN-19 |

## Sequencing and Surface Notes

- It touches 31 data files of the mock, so it runs alone between two plans of the mock.
