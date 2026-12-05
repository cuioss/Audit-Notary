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

  it('names the earlier of the two instants of a local time the clocks show twice', () => {
    // On 31 October 2027 the clocks go back from 03:00 to 02:00: 02:30 is 00:30Z, and an hour later 01:30Z.
    expect(localInputStatus('2027-10-31T02:30')).toEqual({
      kind: 'instant',
      instant: '2027-10-31T00:30:00Z',
    });
    expect(localInputStatus('2027-10-31T02:30', '2027-10-31T00:30:00Z')).toEqual({
      kind: 'instant',
      instant: '2027-10-31T00:30:00Z',
    });
  });

  it('keeps the later instant of the hour shown twice when the entry still names its wall time', () => {
    const held = '2027-10-31T01:30:00Z';
    expect(localInputToInstant('2027-10-31T02:30:00', held)).toBe(held);
    expect(localInputToInstant('2027-10-31T02:30', '2027-10-31T02:30:00+01:00')).toBe(held);
    // Retyped away and back: the entry names the held wall time again, and the held instant stays.
    expect(localInputToInstant('2027-10-31T04:00', held)).toBe('2027-10-31T03:00:00Z');
    expect(localInputToInstant('2027-10-31T02:30', held)).toBe(held);
    // Another wall time is no reason to keep the held instant.
    expect(localInputToInstant('2027-10-31T02:31', held)).toBe('2027-10-31T00:31:00Z');
  });

  it('names a half-typed or impossible entry as incomplete', () => {
    expect(localInputStatus('')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-02-30T10:00')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28T24:30')).toEqual({ kind: 'incomplete' });
    expect(localInputStatus('2027-03-28T10:61')).toEqual({ kind: 'incomplete' });
  });
});
