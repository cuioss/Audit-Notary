import { afterEach, describe, expect, it, vi } from 'vitest';
import { isPeriodField, periodWords } from './period';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Takes `Intl.DurationFormat` away, as a browser without it has none. */
function withoutDurationFormat(): void {
  const others = Object.fromEntries(
    Object.entries(Object.getOwnPropertyDescriptors(Intl)).filter(
      ([name]) => name !== 'DurationFormat',
    ),
  );
  vi.stubGlobal('Intl', Object.create(Object.getPrototypeOf(Intl), others));
}

/** The periods of the configuration in words (rest-api.adoc, The Configuration, the Shape of the Form). */
describe('periodWords', () => {
  it('says a period as people say it, in the language of the person', () => {
    expect(periodWords('P7Y', 'en', 'Without an end')).toBe('7 years');
    expect(periodWords('PT5M', 'en', 'Without an end')).toBe('5 minutes');
    expect(periodWords('P1Y2M3W4DT5H6M7S', 'en', 'x')).toBe(
      '1 year, 2 months, 3 weeks, 4 days, 5 hours, 6 minutes, 7 seconds',
    );
    expect(periodWords('P30D', 'de', 'Ohne Ende')).toBe('30 Tage');
    expect(periodWords('P1DT12H', 'en', 'x')).toBe('1 day, 12 hours');
  });

  it.runIf('DurationFormat' in Intl)(
    'joins the amounts through Intl.DurationFormat where the runtime has it',
    () => {
      expect(periodWords('P1Y2M', 'en', 'x')).toBe('1 year, 2 months');
      expect(periodWords('P1Y2M', 'de', 'x')).toBe('1 Jahr, 2 Monate');
    },
  );

  it('joins the amounts as a list of units without Intl.DurationFormat', () => {
    withoutDurationFormat();
    expect('DurationFormat' in Intl).toBe(false);
    expect(periodWords('P1Y2M', 'en', 'x')).toBe('1 year, 2 months');
    expect(periodWords('P1Y2M', 'de', 'x')).toBe('1 Jahr, 2 Monate');
    expect(periodWords('P30D', 'de', 'Ohne Ende')).toBe('30 Tage');
  });

  it.runIf('DurationFormat' in Intl)(
    'writes out a zero amount the period supplies, through Intl.DurationFormat',
    () => {
      expect(periodWords('P0D', 'en', 'x')).toBe('0 days');
      expect(periodWords('P0D', 'de', 'x')).toBe('0 Tage');
      expect(periodWords('P1Y0M', 'en', 'x')).toBe('1 year, 0 months');
      expect(periodWords('P1Y0M', 'de', 'x')).toBe('1 Jahr, 0 Monate');
    },
  );

  it('writes out a zero amount the period supplies, without Intl.DurationFormat', () => {
    withoutDurationFormat();
    expect('DurationFormat' in Intl).toBe(false);
    expect(periodWords('P0D', 'en', 'x')).toBe('0 days');
    expect(periodWords('P0D', 'de', 'x')).toBe('0 Tage');
    expect(periodWords('P1Y0M', 'en', 'x')).toBe('1 year, 0 months');
    expect(periodWords('P1Y0M', 'de', 'x')).toBe('1 Jahr, 0 Monate');
  });

  it('does not add a unit the period leaves out', () => {
    expect(periodWords('P1Y', 'en', 'x')).toBe('1 year');
    expect(periodWords('PT0S', 'en', 'x')).toBe('0 seconds');
  });

  it('writes a large amount in the number format of the language', () => {
    expect(periodWords('P1234D', 'en', 'x')).toBe('1,234 days');
    expect(periodWords('P1234D', 'de', 'x')).toBe('1.234 Tage');
  });

  it.runIf('DurationFormat' in Intl)(
    'says an amount Intl.DurationFormat cannot hold through the units one by one',
    () => {
      // 2^32 years: the pattern takes it, Intl.DurationFormat refuses it with a RangeError.
      expect(periodWords('P4294967296Y', 'en', 'x')).toBe('4,294,967,296 years');
      expect(periodWords('P4294967296Y', 'de', 'x')).toBe('4.294.967.296 Jahre');
      expect(periodWords('P1Y4294967296M', 'en', 'x')).toBe('1 year, 4,294,967,296 months');
      expect(periodWords('P4294967296W', 'de', 'x')).toBe('4.294.967.296 Wochen');
      // A value the formatter holds stays on its path.
      expect(periodWords('P7Y', 'en', 'x')).toBe(
        new Intl.DurationFormat('en', { style: 'long', yearsDisplay: 'always' }).format({ years: 7 }),
      );
      expect(periodWords('P7Y', 'de', 'x')).toBe(
        new Intl.DurationFormat('de', { style: 'long', yearsDisplay: 'always' }).format({ years: 7 }),
      );
    },
  );

  it('says an amount at or above 2^32 without Intl.DurationFormat', () => {
    withoutDurationFormat();
    expect(periodWords('P4294967296Y', 'en', 'x')).toBe('4,294,967,296 years');
    expect(periodWords('P4294967296Y', 'de', 'x')).toBe('4.294.967.296 Jahre');
  });

  it('hands Intl.DurationFormat every supplied unit to be written, whatever the runtime carries', () => {
    const calls: { locale: string; options: object; duration: object }[] = [];
    vi.stubGlobal(
      'Intl',
      Object.create(Object.getPrototypeOf(Intl), {
        ...Object.getOwnPropertyDescriptors(Intl),
        DurationFormat: {
          value: class {
            constructor(
              private readonly locale: string,
              private readonly options: object,
            ) {}
            format(duration: object): string {
              calls.push({ locale: this.locale, options: this.options, duration });
              return 'formatted';
            }
          },
        },
      }),
    );
    expect(periodWords('P1Y0MT5S', 'de', 'x')).toBe('formatted');
    expect(calls).toEqual([
      {
        locale: 'de',
        options: {
          style: 'long',
          yearsDisplay: 'always',
          monthsDisplay: 'always',
          secondsDisplay: 'always',
        },
        duration: { years: 1, months: 0, seconds: 5 },
      },
    ]);
  });

  it('does not hide an error of Intl.DurationFormat that is no refused amount', () => {
    const others = Object.getOwnPropertyDescriptors(Intl);
    vi.stubGlobal(
      'Intl',
      Object.create(Object.getPrototypeOf(Intl), {
        ...others,
        DurationFormat: {
          value: class {
            format(): string {
              throw new TypeError('broken');
            }
          },
        },
      }),
    );
    expect(() => periodWords('P7Y', 'en', 'x')).toThrow(TypeError);
  });

  it('says that a retention without an end has none', () => {
    expect(periodWords('unlimited', 'en', 'Without an end')).toBe('Without an end');
    expect(periodWords('unlimited', 'de', 'Ohne Ende')).toBe('Ohne Ende');
  });

  it('leaves a text that is no period as it is, as the schema refuses it', () => {
    for (const text of [
      '',
      'P',
      'PT',
      'P1DT',
      '7Y',
      'P7',
      'PT5M1H',
      'P1D1Y',
      'P1YT2H3',
      'P1T2HT3H',
      'soon',
    ]) {
      expect(periodWords(text, 'en', 'x'), text).toBeNull();
    }
  });
});

/** Where a period is read as words: the form of the configuration, by the name of the property. */
describe('isPeriodField', () => {
  it('holds for the periods of the configuration and for nothing else', () => {
    expect(isPeriodField('configuration', 'retention')).toBe(true);
    expect(isPeriodField('configuration', 'max-age')).toBe(true);
    expect(isPeriodField('configuration', 'alias')).toBe(false);
    // A property of a document that happens to be called like one stays as it is.
    expect(isPeriodField('isms', 'interval')).toBe(false);
  });
});
