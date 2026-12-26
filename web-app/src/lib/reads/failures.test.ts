import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/errors';
import { ReadFailures } from './failures.svelte';

/** The failed reads of a lens (AUN-WEB-3) without a page: what is kept, what a retry repeats, what a refusal leaves. */
type Load = 'list' | 'form' | 'entry';

const down = new ApiError('GIT_UNAVAILABLE', 503);

function reading() {
  const again = {
    list: vi.fn(() => Promise.resolve()),
    form: vi.fn(() => Promise.resolve()),
    entry: vi.fn(() => Promise.resolve()),
  };
  const reads = new ReadFailures<Load>({
    list: { text: 'read.failed.catalogs.catalogs', again: again.list },
    form: { text: 'read.failed.catalogs.schema', again: again.form },
    entry: { text: 'read.failed.catalogs.entry', again: again.entry },
  });
  return { reads, again };
}

const names = (reads: ReadFailures<Load>) => reads.list.map(({ load }) => load);

describe('ReadFailures', () => {
  it('keeps the failures in the order in which the lens states its reads', () => {
    const { reads } = reading();
    reads.fail('entry', down, () => ({ entry: 'a' }));
    reads.fail('list', down);
    expect(names(reads)).toEqual(['list', 'entry']);
    expect(reads.list[0].values()).toEqual({});
    expect(reads.list[1].values()).toEqual({ entry: 'a' });
  });

  it('takes the failure of the read that succeeded away and no other', () => {
    const { reads } = reading();
    reads.fail('list', down);
    reads.fail('form', down);
    reads.succeed('list');
    reads.succeed('entry');
    expect(names(reads)).toEqual(['form']);
    expect(reads.has('list')).toBe(false);
    expect(reads.has('form')).toBe(true);
  });

  it('repeats the reads that failed and no other', async () => {
    const { reads, again } = reading();
    reads.fail('form', down);
    expect(await reads.retry()).toBe(true);
    expect(again.form).toHaveBeenCalledTimes(1);
    expect(again.list).not.toHaveBeenCalled();
    expect(again.entry).not.toHaveBeenCalled();
  });

  it('tells the end of an older retry from the end of the latest', async () => {
    const { reads, again } = reading();
    let release: () => void = () => undefined;
    again.form.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    reads.fail('form', down);
    const older = reads.retry();
    const latest = reads.retry();
    release();
    expect(await older).toBe(false);
    expect(await latest).toBe(true);
  });

  it('gives the refusal that answered a failed read once, and none for a read that had not failed', () => {
    const { reads } = reading();
    reads.fail('entry', down);
    reads.refuse('entry');
    reads.refuse('form');
    expect(reads.list).toEqual([]);
    expect(reads.takeRefused()).toEqual(['entry']);
    expect(reads.takeRefused()).toEqual([]);
  });

  it('forgets a refusal once its read fails again', () => {
    const { reads } = reading();
    reads.fail('entry', down);
    reads.refuse('entry');
    reads.fail('entry', down);
    expect(reads.takeRefused()).toEqual([]);
  });
});
