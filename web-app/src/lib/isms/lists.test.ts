import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import type { DocumentList, DocumentSummary } from '../api/types';
import { emptyTagFilter } from '../catalogs/tags';
import { ReadFailures } from '../reads/failures.svelte';
import { IsmsLists, type ListLoad } from './lists.svelte';
import { DOCUMENTS_REPOSITORY, documentAddress } from './model';
import { NOOR_HADDAD } from '../test/personIds';

/**
 * @param id the id of the document
 * @param tags its tags
 * @returns a row of the list of the ISMS documents
 */
function row(id: string, tags: string[] = []): DocumentSummary {
  return {
    id,
    kind: 'policy',
    title: id,
    state: 'draft',
    version: 1,
    updatedAt: '2026-11-24T10:05:00Z',
    updatedBy: { pseudonym: NOOR_HADDAD, name: 'Noor Haddad' },
    release: null,
    requested: false,
    address: documentAddress('policy', id),
    tags,
  };
}

/**
 * @param documents the rows
 * @param truncated whether the server holds more
 * @returns the answer of `GET /api/v1/documents/isms-core`
 */
function answer(documents: DocumentSummary[], truncated: boolean): DocumentList {
  return { repository: DOCUMENTS_REPOSITORY, documents, truncated };
}

/** @returns the lists and the failed reads they report to, as a lens holds them */
function readLists(): { lists: IsmsLists; reads: ReadFailures<ListLoad> } {
  const reads: ReadFailures<ListLoad> = new ReadFailures<ListLoad>({
    documents: { text: 'read.failed.isms.documents', again: () => lists.readDocuments() },
    filtered: { text: 'read.failed.isms.filtered', again: () => lists.repeatFilteredDocuments() },
    register: { text: 'read.failed.isms.register', again: () => lists.readRegister() },
  });
  const lists: IsmsLists = new IsmsLists(reads);
  return { lists, reads };
}

/** The filter all of `catalogs/company/gip`. */
const GIP = { ...emptyTagFilter(), all: ['catalogs/company/gip'] };

/** The two lists of the lens ISMS: what a failed read leaves behind (rest-api.adoc, Decided Provisionally, point 98). */
afterEach(() => vi.restoreAllMocks());

describe('the register as the lens reads it', () => {
  it('says that the right is missing only while it is, and a failure after it is a failure', async () => {
    const { lists, reads } = readLists();
    const read = vi.spyOn(apiClient, 'getRiskList');
    read.mockRejectedValueOnce(new ApiError('FORBIDDEN', 403, [], {}));
    await lists.readRegister();
    expect(lists.registerForbidden).toBe(true);
    expect(reads.has('register')).toBe(false);

    read.mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    await lists.readRegister();
    expect(lists.registerForbidden).toBe(false);
    expect(reads.list).toMatchObject([
      { load: 'register', reason: 'read.failed.reason.git-unavailable' },
    ]);
  });

  it('words the failure of the documents as a read as well', async () => {
    const { lists, reads } = readLists();
    vi.spyOn(apiClient, 'listDocuments').mockRejectedValueOnce(new ApiError('NETWORK', 0, [], {}));
    await lists.readDocuments();
    expect(reads.list).toMatchObject([{ load: 'documents', reason: 'read.failed.reason.network' }]);
  });
});

describe('the tag filter of the documents (AUN-WEB-12)', () => {
  it('asks the server nothing while the list is complete: the column filters it in the browser', async () => {
    const { lists } = readLists();
    const read = vi
      .spyOn(apiClient, 'listDocuments')
      .mockResolvedValue(answer([row('a', ['catalogs/company/gip']), row('b')], false));
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    expect(lists.documentsTagFilter).toEqual(GIP);
    expect(read).toHaveBeenCalledTimes(1);
    expect(lists.filteredDocuments).toBeNull();
    expect(lists.filteringDocuments).toBe(false);
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['a', 'b']);
  });

  it('reads the documents with the filter while the list is cut, keeping the full list beside them', async () => {
    const { lists } = readLists();
    let answerFiltered: (value: DocumentList) => void = () => {};
    const read = vi
      .spyOn(apiClient, 'listDocuments')
      .mockImplementation((_, filter) =>
        filter
          ? new Promise((resolve) => (answerFiltered = resolve))
          : Promise.resolve(answer([row('b'), row('c')], true)),
      );
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    expect(read).toHaveBeenLastCalledWith(DOCUMENTS_REPOSITORY, GIP);
    // While the read is out, the list shown stays and the count waits.
    expect(lists.filteringDocuments).toBe(true);
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['b', 'c']);

    answerFiltered(answer([row('a', ['catalogs/company/gip'])], false));
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(lists.documentsListed).toEqual({
      list: [row('a', ['catalogs/company/gip'])],
      truncated: false,
    });
    // The first column still counts every document read.
    expect(lists.documents?.list.map((entry) => entry.id)).toEqual(['b', 'c']);
    expect(lists.documentsTagErrors).toEqual({});

    // Without the filter the full list is listed again, and nothing is asked.
    lists.documentsTagFilter = emptyTagFilter();
    expect(lists.filteredDocuments).toBeNull();
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['b', 'c']);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('places a refused tag at its field and keeps the documents shown, never an empty list', async () => {
    const { lists, reads } = readLists();
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((_, filter) =>
      filter
        ? Promise.reject(
            new ApiError('VALIDATION', 422, [
              { pointer: '/tagAll/0', code: 'REFERENCE_NOT_FOUND' },
            ]),
          )
        : Promise.resolve(answer([row('b')], true)),
    );
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(lists.documentsTagErrors).toEqual({ all: 'form.error.reference-not-found' });
    expect(reads.list).toEqual([]);
    expect(lists.filteredDocuments).toBeNull();
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['b']);
  });

  it('says a failure of the read with the filter as a failure of the documents', async () => {
    const { lists, reads } = readLists();
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((_, filter) =>
      filter
        ? Promise.reject(new ApiError('GIT_UNAVAILABLE', 503))
        : Promise.resolve(answer([row('b')], true)),
    );
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(reads.list).toMatchObject([
      { load: 'filtered', reason: 'read.failed.reason.git-unavailable' },
    ]);
    expect(lists.documentsTagErrors).toEqual({});
  });

  it('clears the failure of a read with the filter once a later one succeeds, or the filter is removed', async () => {
    const { lists, reads } = readLists();
    let failing = true;
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((_, filter) => {
      if (!filter) return Promise.resolve(answer([row('b')], true));
      return failing
        ? Promise.reject(new ApiError('GIT_UNAVAILABLE', 503))
        : Promise.resolve(answer([row('a', ['catalogs/company/gip'])], false));
    });
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() =>
      expect(reads.list).toMatchObject([
        { load: 'filtered', reason: 'read.failed.reason.git-unavailable' },
      ]),
    );

    failing = false;
    lists.documentsTagFilter = {
      ...GIP,
      all: ['catalogs/company/gip', 'catalogs/topic/retention'],
    };
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(reads.list).toEqual([]);

    failing = true;
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() =>
      expect(reads.list).toMatchObject([
        { load: 'filtered', reason: 'read.failed.reason.git-unavailable' },
      ]),
    );
    lists.documentsTagFilter = emptyTagFilter();
    expect(reads.list).toEqual([]);
  });

  it('keeps the failure to read the full list when a read with the filter succeeds', async () => {
    const { lists, reads } = readLists();
    const read = vi.spyOn(apiClient, 'listDocuments');
    read.mockResolvedValueOnce(answer([row('b')], true));
    await lists.readDocuments();
    read.mockRejectedValueOnce(new ApiError('NETWORK', 0, [], {}));
    await lists.readDocuments();
    expect(reads.list).toMatchObject([{ load: 'documents', reason: 'read.failed.reason.network' }]);
    read.mockResolvedValueOnce(answer([row('a', ['catalogs/company/gip'])], false));
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(reads.list).toMatchObject([{ load: 'documents', reason: 'read.failed.reason.network' }]);
  });

  it('keeps the failures of the full list and of the read with the filter apart', async () => {
    const { lists, reads } = readLists();
    const read = vi.spyOn(apiClient, 'listDocuments');
    read.mockResolvedValueOnce(answer([row('b')], true));
    await lists.readDocuments();
    read.mockRejectedValue(new ApiError('NETWORK', 0, [], {}));
    lists.documentsTagFilter = GIP;
    await lists.readDocuments();
    await vi.waitFor(() =>
      expect(reads.list.map(({ load }) => load)).toEqual(['documents', 'filtered']),
    );
    // Without the filter only the failure of its own read goes.
    lists.documentsTagFilter = emptyTagFilter();
    expect(reads.list.map(({ load }) => load)).toEqual(['documents']);
  });

  it('repeats the read with the filter for itself when the full list fails again', async () => {
    const { lists, reads } = readLists();
    const read = vi.spyOn(apiClient, 'listDocuments');
    read.mockResolvedValueOnce(answer([row('b')], true));
    await lists.readDocuments();
    read.mockRejectedValue(new ApiError('NETWORK', 0, [], {}));
    lists.documentsTagFilter = GIP;
    await lists.readDocuments();
    await vi.waitFor(() => expect(reads.list).toHaveLength(2));
    read.mockImplementation((_, filter) =>
      filter
        ? Promise.resolve(answer([row('a', ['catalogs/company/gip'])], false))
        : Promise.reject(new ApiError('NETWORK', 0, [], {})),
    );
    await reads.retry();
    expect(reads.list.map(({ load }) => load)).toEqual(['documents']);
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['a']);
  });

  it('repeats the read of the filter without waiting for the read of an earlier one', async () => {
    const { lists, reads } = readLists();
    const asked: string[] = [];
    let broken = true;
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((_, filter) => {
      if (!filter) return Promise.resolve(answer([row('b')], true));
      if (filter.all.length > 0) return new Promise(() => {});
      asked.push(filter.any[0]);
      return broken
        ? Promise.reject(new ApiError('NETWORK', 0, [], {}))
        : Promise.resolve(answer([row('r', ['catalogs/topic/retention'])], false));
    });
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    // The list is read again and asks for the filter once more; that read is never answered.
    void lists.readDocuments();
    await new Promise((resolve) => setTimeout(resolve, 0));
    lists.documentsTagFilter = { ...emptyTagFilter(), any: ['catalogs/topic/retention'] };
    await vi.waitFor(() => expect(reads.list.map(({ load }) => load)).toEqual(['filtered']));
    broken = false;
    void reads.retry();
    await vi.waitFor(() => expect(asked).toHaveLength(2));
    await vi.waitFor(() => expect(reads.list).toEqual([]));
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['r']);
  });

  it('drops the answer of a filter the person has already changed', async () => {
    const { lists } = readLists();
    const pending: ((value: DocumentList) => void)[] = [];
    vi.spyOn(apiClient, 'listDocuments').mockImplementation((_, filter) =>
      filter
        ? new Promise((resolve) => pending.push(resolve))
        : Promise.resolve(answer([row('b')], true)),
    );
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    lists.documentsTagFilter = { ...emptyTagFilter(), any: ['catalogs/topic/retention'] };
    pending[1](answer([row('r', ['catalogs/topic/retention'])], false));
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    pending[0](answer([row('a', ['catalogs/company/gip'])], false));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['r']);
  });

  it('reads the filter again when the documents are read again while it is set', async () => {
    const { lists } = readLists();
    const read = vi
      .spyOn(apiClient, 'listDocuments')
      .mockImplementation((_, filter) =>
        Promise.resolve(
          filter ? answer([row('a', ['catalogs/company/gip'])], false) : answer([row('b')], true),
        ),
      );
    await lists.readDocuments();
    lists.documentsTagFilter = GIP;
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    await lists.readDocuments();
    await vi.waitFor(() => expect(lists.filteringDocuments).toBe(false));
    expect(read.mock.calls.filter(([, filter]) => filter !== undefined)).toHaveLength(2);
    expect(lists.documentsListed?.list.map((entry) => entry.id)).toEqual(['a']);
  });
});
