/**
 * A period of the configuration in words (rest-api.adoc, The Configuration, the Shape of the Form): the shape of ISO 8601 with
 * at least one amount, or `unlimited` for a retention. The form keeps the text the person types; the record of changes shows it
 * as people say it, "7 years", "5 minutes", so that no one reads `P7Y` in a sentence.
 */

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

/**
 * @param value the text of a period field
 * @param locale the language
 * @param unlimited the word for a retention without an end
 * @returns the period in words; `null` when the text is none (a text that is no period stays as it is)
 */
export function periodWords(value: string, locale: string, unlimited: string): string | null {
  if (value === 'unlimited') return unlimited;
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
  const parts = UNITS.flatMap((unit, index) => {
    const amount = amounts[index];
    if (amount === undefined) return [];
    return [
      new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(
        Number(amount),
      ),
    ];
  });
  return parts.length === 0 ? null : parts.join(' ');
}
