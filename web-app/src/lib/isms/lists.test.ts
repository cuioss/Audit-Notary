import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../api/client';
import { ApiError } from '../api/errors';
import { IsmsLists } from './lists.svelte';

/** The two lists of the lens ISMS: what a failed read leaves behind (rest-api.adoc, Decided Provisionally, point 98). */
afterEach(() => vi.restoreAllMocks());

describe('the register as the lens reads it', () => {
  it('says that the right is missing only while it is, and a failure after it is a failure', async () => {
    const lists = new IsmsLists();
    const read = vi.spyOn(apiClient, 'getRiskList');
    read.mockRejectedValueOnce(new ApiError('FORBIDDEN', 403, [], {}));
    await lists.readRegister();
    expect(lists.registerForbidden).toBe(true);
    expect(lists.registerFailure).toBeNull();

    read.mockRejectedValueOnce(new ApiError('GIT_UNAVAILABLE', 503, [], {}));
    await lists.readRegister();
    expect(lists.registerForbidden).toBe(false);
    expect(lists.registerFailure).toBe('error.read.git-unavailable');
  });

  it('words the failure of the documents as a read as well', async () => {
    const lists = new IsmsLists();
    vi.spyOn(apiClient, 'listDocuments').mockRejectedValueOnce(new ApiError('NETWORK', 0, [], {}));
    await lists.readDocuments();
    expect(lists.documentsFailure).toBe('error.read.network');
  });
});
