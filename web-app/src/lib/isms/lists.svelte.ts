/**
 * The two lists the lens ISMS reads for its first column (rest-api.adoc, ISMS Requests): the documents of `isms-core`
 * (`GET /api/v1/documents/isms-core`) and the risk register as it is worked on (`GET /api/v1/isms/register`).
 *
 * The documents lens and the register lens both draw the first column, so both read both lists the same way: an answer that
 * was overtaken by a newer read is dropped, a refusal for want of the right is no failure but the person's rights, and the
 * lists are read again when the event stream names a document of either repository, so a list follows what others do within
 * the 5 seconds of AUN-WEB-5.
 *
 * The column of the documents filters them by tags in the browser while their list is complete; while the server cut it at
 * its limit, the tag filter is asked of the server (`GET /api/v1/documents/isms-core` with `tagAll`, `tagAny`, `tagNone`),
 * and the documents it finds are kept beside the full list, which the first column counts. A tag the server refuses is
 * placed at the filter's field, never read as an empty list.
 */
import { apiClient } from '../api/client';
import { isApiError, readFailureKey } from '../api/errors';
import {
  LIFECYCLE_EVENTS,
  type DocumentSavedEvent,
  type DocumentSummary,
  type RiskList,
} from '../api/types';
import {
  emptyTagFilter,
  tagFilterErrors,
  tagFilterSet,
  type TagFilterField,
  type TagFilterState,
} from '../catalogs/tags';
import { DOCUMENTS_REPOSITORY, REGISTER_REPOSITORY } from './model';

/** A list of documents and whether the server holds more. */
type DocumentList = { list: DocumentSummary[]; truncated: boolean };

/** The lists of the lens ISMS. */
export class IsmsLists {
  /** The documents of `isms-core` and whether the server holds more; `null` while they are read. */
  documents = $state.raw<DocumentList | null>(null);
  /** Whether the person may not read the documents. */
  documentsForbidden = $state(false);
  /** The catalogue key of the failure to read the full list, `null` for none. */
  #listFailure = $state<string | null>(null);
  /** The catalogue key of the failure to read the documents with the tag filter, `null` for none. */
  #filteredFailure = $state<string | null>(null);

  /**
   * The catalogue key of the failure to read the documents, `null` for none: that of the filtered read, which a later
   * success or the removal of the filter clears, else that of the full list, which a successful read of it clears.
   */
  get documentsFailure(): string | null {
    return this.#filteredFailure ?? this.#listFailure;
  }

  /** The tag filter of the column of the documents. */
  #tagFilter = $state.raw<TagFilterState>(emptyTagFilter());
  /** The documents read with the tag filter while the full list is cut at its limit; `null` while none is asked. */
  filteredDocuments = $state.raw<DocumentList | null>(null);
  /** The server's refusals of the tag filter, by field. */
  documentsTagErrors = $state.raw<Partial<Record<TagFilterField, string>>>({});
  /** Whether the documents are being read with the tag filter. */
  filteringDocuments = $state(false);

  /** The register as it is worked on; `null` while it is read. */
  register = $state.raw<RiskList | null>(null);
  /** Whether the person may not read the register. */
  registerForbidden = $state(false);
  /** The catalogue key of the failure to read it, `null` for none. */
  registerFailure = $state<string | null>(null);

  private latestDocuments = 0;
  private latestFiltered = 0;
  private latestRegister = 0;

  /** The tag filter of the column of the documents. */
  get documentsTagFilter(): TagFilterState {
    return this.#tagFilter;
  }

  /** Sets the tag filter: while the list of the documents is cut at its limit, the server is asked for it. */
  set documentsTagFilter(filter: TagFilterState) {
    this.#tagFilter = filter;
    this.applyTagFilter();
  }

  /** The documents the column of the documents lists: those read with the tag filter, else every document read. */
  get documentsListed(): DocumentList | null {
    return this.filteredDocuments ?? this.documents;
  }

  /** Asks the server for the tag filter while the list is cut, else drops what an earlier filter read. */
  private applyTagFilter(): void {
    if (tagFilterSet(this.#tagFilter) && this.documents?.truncated === true) {
      void this.readFilteredDocuments();
      return;
    }
    this.latestFiltered += 1;
    this.filteredDocuments = null;
    this.documentsTagErrors = {};
    this.#filteredFailure = null;
    this.filteringDocuments = false;
  }

  /** Reads the documents with the tag filter; a refused tag is placed at its field, the documents shown stay. */
  private async readFilteredDocuments(): Promise<void> {
    const read = ++this.latestFiltered;
    this.filteringDocuments = true;
    try {
      const answer = await apiClient.listDocuments(DOCUMENTS_REPOSITORY, this.#tagFilter);
      if (read !== this.latestFiltered) return;
      this.filteredDocuments = { list: answer.documents, truncated: answer.truncated };
      this.documentsTagErrors = {};
      this.#filteredFailure = null;
    } catch (error) {
      if (read !== this.latestFiltered) return;
      const placed =
        isApiError(error) && error.outcome === 'VALIDATION' ? tagFilterErrors(error.errors) : {};
      this.documentsTagErrors = placed;
      this.#filteredFailure = Object.keys(placed).length === 0 ? readFailureKey(error) : null;
    } finally {
      if (read === this.latestFiltered) this.filteringDocuments = false;
    }
  }

  /** Reads the documents again, without dropping the list shown: after a creation, a save, a step, here or elsewhere. */
  async readDocuments(): Promise<void> {
    const read = ++this.latestDocuments;
    try {
      const answer = await apiClient.listDocuments(DOCUMENTS_REPOSITORY);
      if (read !== this.latestDocuments) return;
      this.documents = { list: answer.documents, truncated: answer.truncated };
      this.documentsForbidden = false;
      this.#listFailure = null;
      if (tagFilterSet(this.#tagFilter)) this.applyTagFilter();
    } catch (error) {
      if (read !== this.latestDocuments) return;
      if (isApiError(error) && error.outcome === 'FORBIDDEN') {
        this.documents = null;
        this.documentsForbidden = true;
        this.#listFailure = null;
      } else {
        this.documentsForbidden = false;
        this.#listFailure = readFailureKey(error);
      }
    }
  }

  /** Reads the register again, without dropping the list shown. */
  async readRegister(): Promise<void> {
    const read = ++this.latestRegister;
    try {
      const answer = await apiClient.getRiskList();
      if (read !== this.latestRegister) return;
      this.register = answer;
      this.registerForbidden = false;
      this.registerFailure = null;
    } catch (error) {
      if (read !== this.latestRegister) return;
      if (isApiError(error) && error.outcome === 'FORBIDDEN') {
        this.register = null;
        this.registerForbidden = true;
        this.registerFailure = null;
      } else {
        this.registerForbidden = false;
        this.registerFailure = readFailureKey(error);
      }
    }
  }

  /** Reads both lists again, after a read failed and the person asked for it. */
  retry(): void {
    void this.readDocuments();
    void this.readRegister();
  }

  /**
   * Reads both lists and keeps them current: a document of either repository that is created, saved or moved along its
   * workflow changes the list it belongs to.
   *
   * @returns the act that stops following
   */
  watch(): () => void {
    void this.readDocuments();
    void this.readRegister();
    const stop = apiClient.subscribeEvents((event, data) => {
      const named = data as DocumentSavedEvent | null;
      if (!(LIFECYCLE_EVENTS as readonly string[]).includes(event) || !named) return;
      if (named.repository === DOCUMENTS_REPOSITORY) void this.readDocuments();
      else if (named.repository === REGISTER_REPOSITORY) void this.readRegister();
    });
    return () => {
      stop();
      this.latestDocuments += 1;
      this.latestFiltered += 1;
      this.latestRegister += 1;
    };
  }
}
