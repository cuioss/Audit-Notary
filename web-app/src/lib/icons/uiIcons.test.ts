import { describe, expect, it } from 'vitest';
import iconNames from '../../main/resources/META-INF/audit-notary/icon-names.json';
import { ICON_URLS } from './uiIcons';

describe('icon-names.json', () => {
  it('lists exactly the names of the icon set, because the server reads them from there', () => {
    expect([...iconNames.icons].sort()).toEqual(Object.keys(ICON_URLS).sort());
  });

  it('has no two names that a display descriptor writes the same way', () => {
    const written = iconNames.icons.map((name) => name.replaceAll('.', '-'));

    expect(new Set(written).size).toBe(written.length);
  });
});
