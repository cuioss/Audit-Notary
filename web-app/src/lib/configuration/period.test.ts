import { describe, expect, it } from 'vitest';
import { isPeriodField, periodWords } from './period';

/** The periods of the configuration in words (rest-api.adoc, The Configuration, the Shape of the Form). */
describe('periodWords', () => {
  it('says a period as people say it, in the language of the person', () => {
    expect(periodWords('P7Y', 'en', 'Without an end')).toBe('7 years');
    expect(periodWords('PT5M', 'en', 'Without an end')).toBe('5 minutes');
    expect(periodWords('P1Y2M3W4DT5H6M7S', 'en', 'x')).toBe(
      '1 year 2 months 3 weeks 4 days 5 hours 6 minutes 7 seconds',
    );
    expect(periodWords('P30D', 'de', 'Ohne Ende')).toBe('30 Tage');
    expect(periodWords('P1DT12H', 'en', 'x')).toBe('1 day 12 hours');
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
