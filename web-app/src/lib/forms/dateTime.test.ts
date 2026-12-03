import { describe, expect, it } from 'vitest';
import { browserTimeZone, localInputStatus, localInputToInstant } from './dateTime';

/**
 * What an entry of a date and time names, read in the browser's time zone. The tests run in Europe/Berlin
 * (vite.config.ts sets TZ), where the clocks go from 02:00 to 03:00 on 28 March 2027.
 */
describe('an entry of a date and time', () => {
  it('runs in the pinned test zone', () => {
    expect(browserTimeZone()).toBe('Europe/Berlin');
  });

  it('names an instant for a local time that exists', () => {
    expect(localInputStatus('2027-03-28T01:30')).toEqual({
      kind: 'instant',
      instant: '2027-03-28T00:30:00Z',
    });
    expect(localInputStatus('2027-03-28T03:30:15')).toEqual({
      kind: 'instant',
      instant: '2027-03-28T01:30:15Z',
    });
  });

  it('names a local time the clocks skip as non-existent', () => {
    expect(localInputStatus('2027-03-28T02:30')).toEqual({ kind: 'nonexistent' });
    expect(localInputStatus('2027-03-28T02:00:00')).toEqual({ kind: 'nonexistent' });
    expect(localInputToInstant('2027-03-28T02:30')).toBeNull();
  });

  it('names a half-typed or impossible entry as incomplete', () => {
    expect(localInputStatus('')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-02-30T10:00')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28T24:30')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28T10:61')).toEqual({ kind: 'incomplete' });
  });
});
