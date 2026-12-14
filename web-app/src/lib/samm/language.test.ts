import { describe, expect, it } from 'vitest';
import { bindingLang } from './language';

describe('bindingLang', () => {
  it('draws no attribute when the text is in the language of the interface', () => {
    expect(bindingLang('en', 'en')).toBeUndefined();
    expect(bindingLang('de', 'de')).toBeUndefined();
  });

  it('gives the language of the text when it differs from the interface', () => {
    expect(bindingLang('de', 'en')).toBe('de');
    expect(bindingLang('en', 'de')).toBe('en');
  });

  it('draws no attribute when the text names no language', () => {
    expect(bindingLang('', 'en')).toBeUndefined();
  });
});
