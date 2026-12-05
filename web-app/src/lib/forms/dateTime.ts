/**
 * The conversions of the `DateTimeField` (AUN-WEB-4, Values): a `date-time` is an RFC 3339 instant in UTC to the
 * second (`2026-11-24T09:30:00Z`), shown and entered in the time zone of the browser; a `date` is a calendar date
 * `YYYY-MM-DD` and is not converted at all.
 */
import { isDateTime } from './validate';

const pad = (value: number, width = 2): string => String(value).padStart(width, '0');

/**
 * @param instant an RFC 3339 date and time, with any offset
 * @returns the same instant as the value of an `<input type="datetime-local">` in the browser's time zone, or `null`
 * when the text is no date and time
 */
export function instantToLocalInput(instant: string): string | null {
  if (!isDateTime(instant)) return null;
  const date = new Date(instant);
  if (Number.isNaN(date.getTime())) return null;
  return (
    `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/**
 * What an entry of an `<input type="datetime-local">` names: nothing yet (`incomplete`, also an impossible calendar
 * date or clock time), a local time that does not exist in the browser's time zone (`nonexistent`, a time in the
 * gap the clocks skip when they are put forward), or an instant.
 */
export type LocalInputStatus =
  | { kind: 'incomplete' }
  | { kind: 'nonexistent' }
  | { kind: 'instant'; instant: string };

/** @returns the instant in UTC to the second, as a `date-time` is stored */
function utcToTheSecond(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/**
 * A wall time that the clocks show twice, in the hour they are put back, names two instants. The earlier one is taken,
 * unless the held value is the later one and the entry still names its wall time: then the held instant is kept, so that
 * retyping the field does not move a stored time an hour earlier.
 *
 * @param local the value of an `<input type="datetime-local">`, read in the browser's time zone
 * @param held the value the field holds, if any: kept when the entry names its wall time
 * @returns what the entry names
 */
export function localInputStatus(local: string, held?: string): LocalInputStatus {
  const incomplete: LocalInputStatus = { kind: 'incomplete' };
  const [day, clock, ...extra] = local.split('T');
  if (clock === undefined || extra.length > 0 || !/^\d{4}-\d{2}-\d{2}$/.test(day))
    return incomplete;
  const time = clock.split(':').map(Number);
  if (time.length < 2 || time.length > 3 || time.some((part) => !Number.isInteger(part)))
    return incomplete;
  const [year, month, date] = day.split('-').map(Number);
  const [hour, minute, second = 0] = time;
  // The calendar date and the clock time are judged without a time zone: what fails here is no time anywhere.
  const wall = new Date(Date.UTC(year, month - 1, date, hour, minute, second));
  const possible =
    wall.getUTCFullYear() === year &&
    wall.getUTCMonth() === month - 1 &&
    wall.getUTCDate() === date &&
    wall.getUTCHours() === hour &&
    wall.getUTCMinutes() === minute &&
    wall.getUTCSeconds() === second;
  if (!possible) return incomplete;
  // A possible time the browser's zone moves to another clock time is one its clocks skip.
  const moment = new Date(year, month - 1, date, hour, minute, second);
  const same =
    moment.getFullYear() === year &&
    moment.getMonth() === month - 1 &&
    moment.getDate() === date &&
    moment.getHours() === hour &&
    moment.getMinutes() === minute &&
    moment.getSeconds() === second;
  if (!same) return { kind: 'nonexistent' };
  const named = `${pad(year, 4)}-${pad(month)}-${pad(date)}T${pad(hour)}:${pad(minute)}:${pad(second)}`;
  if (held !== undefined && instantToLocalInput(held) === named) {
    return { kind: 'instant', instant: utcToTheSecond(new Date(held)) };
  }
  return { kind: 'instant', instant: utcToTheSecond(moment) };
}

/**
 * @param local the value of an `<input type="datetime-local">`, read in the browser's time zone
 * @param held the value the field holds, if any: kept when the entry names its wall time ({@link localInputStatus})
 * @returns the instant in UTC to the second, or `null` for an incomplete, impossible or non-existent entry
 */
export function localInputToInstant(local: string, held?: string): string | null {
  const status = localInputStatus(local, held);
  return status.kind === 'instant' ? status.instant : null;
}

/**
 * @returns the browser's time zone (for example `Europe/Berlin`), the zone a `date-time` is shown and entered in
 */
export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}
