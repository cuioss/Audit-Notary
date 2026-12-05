/**
 * A period of the configuration in words (rest-api.adoc, The Configuration, the Shape of the Form): the shape of ISO 8601 with
 * at least one amount, or `unlimited` for a retention. The form keeps the text the person types; the record of changes shows it
 * as people say it, "7 years", "5 minutes", so that no one reads `P7Y` in a sentence.
 */
import { formatList } from '../format';

/**
 * @param part the date part of a period (after the `P`) or its time part (after the `T`)
 * @param letters the letters of the units the part may hold, in the order they must come
 * @returns the amount of each unit, `undefined` for one the part leaves out; `null` for a part that is not made of amounts
 * in that order
 */
function amountsOf(part: string, letters: string): (string | undefined)[] | null {
  const amounts: (string | undefined)[] = Array.from({ length: letters.length });
  let digits = '';
  let last = -1;
  for (const char of part) {
    if (char >= '0' && char <= '9') {
      digits += char;
      continue;
    }
    const index = letters.indexOf(char);
    if (digits === '' || index <= last) return null;
    amounts[index] = digits;
    last = index;
    digits = '';
  }
  return digits === '' ? amounts : null;
}

/** The units of the date part and then of the time part, in order. */
const UNITS = ['year', 'month', 'week', 'day', 'hour', 'minute', 'second'] as const;

/** The fields of the configuration that hold a period, by the last step of their pointer. */
export const PERIOD_FIELDS: ReadonlySet<string> = new Set([
  'retention',
  'max-age',
  'expiry',
  'interval',
  'checkpoint-interval',
  'idle-timeout',
  'max-lifetime',
  'confirmation-interval',
]);

/**
 * @param category the category of the form a field stands in
 * @param name the name of the property
 * @returns whether the property holds a period of the configuration, which is read as words where it is not typed
 */
export function isPeriodField(category: string, name: string): boolean {
  return category === 'configuration' && PERIOD_FIELDS.has(name);
}

/** An amount of a period with its unit. */
interface Amount {
  unit: (typeof UNITS)[number];
  amount: number;
}

/**
 * @param present the amounts of a period, each with its unit
 * @param locale the language: its words for the units, its number format and how it joins the amounts
 * @returns each amount with its unit, joined as the language joins a list of units
 */
function unitWords(present: readonly Amount[], locale: string): string {
  const parts = present.map(({ unit, amount }) =>
    new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(amount),
  );
  return formatList(parts, locale, 'unit');
}

/**
 * @param value the text of a period field, without `unlimited`
 * @returns the amounts of the period, each with its unit, in the order of {@link UNITS}; `null` when the text is no period
 * of the schema's shape or names no amount
 */
function parsePeriod(value: string): Amount[] | null {
  if (!value.startsWith('P')) return null;
  const [date, time, ...rest] = value.slice(1).split('T');
  if (rest.length > 0) return null;
  const dateAmounts = amountsOf(date, 'YMWD');
  const timeAmounts = time === undefined ? [] : amountsOf(time, 'HMS');
  // At least one amount after the `P` and, when there is a `T`, after it: as the schema's pattern asks.
  if (!dateAmounts || !timeAmounts || (time === undefined ? date === '' : time === '')) return null;
  const amounts = [
    ...dateAmounts,
    ...(time === undefined ? [undefined, undefined, undefined] : timeAmounts),
  ];
  const present = UNITS.flatMap((unit, index) => {
    const amount = amounts[index];
    return amount === undefined ? [] : [{ unit, amount: Number(amount) }];
  });
  return present.length === 0 ? null : present;
}

/**
 * @param present the amounts of a period, each with its unit
 * @param locale the language: its words for the units, its number format and how it joins the amounts
 * @returns the period through `Intl.DurationFormat`, or each amount with its unit where the formatter refuses an amount
 */
function durationWords(present: readonly Amount[], locale: string): string {
  const duration: Partial<Record<Intl.DurationFormatUnit, number>> = {};
  // The automatic display leaves a zero out, so `P0D` would read as nothing: a unit the period supplies is always written.
  const display: Partial<Record<`${Intl.DurationFormatUnit}Display`, 'always'>> = {};
  for (const { unit, amount } of present) {
    duration[`${unit}s` as const] = amount;
    display[`${unit}sDisplay` as const] = 'always';
  }
  const formatter = new Intl.DurationFormat(locale, { style: 'long', ...display });
  try {
    return formatter.format(duration);
  } catch (error) {
    // The pattern takes any number of digits, but the formatter refuses an amount it cannot hold (years, months or weeks
    // at or above 2^32) with a RangeError: such a period is still said, through the units one by one.
    if (!(error instanceof RangeError)) throw error;
    return unitWords(present, locale);
  }
}

/**
 * @param value the text of a period field
 * @param locale the language: its words for the units, its number format and how it joins the amounts
 * @param unlimited the word for a retention without an end
 * @returns the period in words, through `Intl.DurationFormat` where the browser has it and otherwise each amount with its
 * unit joined as a list of units; `null` when the text is none (a text that is no period stays as it is)
 */
export function periodWords(value: string, locale: string, unlimited: string): string | null {
  if (value === 'unlimited') return unlimited;
  const present = parsePeriod(value);
  if (!present) return null;
  // A browser without `Intl.DurationFormat`: each amount with its unit, joined as the language joins a list of units.
  return 'DurationFormat' in Intl ? durationWords(present, locale) : unitWords(present, locale);
}
