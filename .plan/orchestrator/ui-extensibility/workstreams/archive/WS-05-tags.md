# WS-05: Tags in the UI

epic: ui-extensibility

> Charter document for one workstream. Lives at `workstreams/WS-05-tags.md` and is tracked in the
> `workstreams[]` field of the epic header, `status.json`.

## Charter

The tags of the libraries (entries of tag catalogs, for example `company:gip`; `libraries-iteration-2` PLAN-18 to
PLAN-20) are maintained in the Catalogs lens, set and removed on persons and on documents, shown as chips, and filter
the lists. Closed when PLAN-07 and PLAN-08 have landed.

## Scope

- In scope: tags on persons (directory views, profile, persons filter) — PLAN-07; tags on documents (the `gdr-tag`
  field of the form kit, chips in lists, filters in the documents lens and the content lenses, search) — PLAN-08; the
  mock and the REST rows they need.
- Out of scope: the tag catalogs themselves as catalogs (PLAN-05 lists and edits every declared catalog, tag catalogs
  included); the library implementation (libraries-iteration-2).

## Plans

| Plan | Status | Notes |
|------|--------|-------|
| PLAN-07-tags-on-persons | staged | Set, remove and filter tags of persons |
| PLAN-08-tags-on-documents | staged | Tag fields in documents, chips, filters, search |
| PLAN-42-web-app-leftovers | shipped (#230) | The leftovers of PLAN-41 in the web app, and three skills that read what CI measures; before PLAN-22 |

## Sequencing and Surface Notes

- Both after PLAN-04 (combobox) and PLAN-05 (declared catalogs); PLAN-08 also after PLAN-06 (same form-kit files).
- The REST rows stay `PROVISIONAL` until the library's PLAN-19 and PLAN-20 land.
