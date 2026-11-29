import { describe, expect, it } from 'vitest';
import { parseProperties } from './properties';

/** The texts of a draft as a person types them: the subset of `.properties` the layout uses. */
describe('parseProperties', () => {
  it('reads keys and values, whatever separates them', () => {
    expect(parseProperties('a=1\nb: two\nc three\n  d =  four  ')).toEqual({
      a: '1',
      b: 'two',
      c: 'three',
      d: 'four  ',
    });
  });

  it('skips comments and blank lines and takes the last value of a key', () => {
    expect(parseProperties('# comment\n! another\n\na=1\na=2\r\nb=3\rc=4')).toEqual({
      a: '2',
      b: '3',
      c: '4',
    });
  });

  it('does not continue a comment that ends in a backslash', () => {
    expect(parseProperties('# see C:\\temp\\\na=1\n  ! also\\\nb=2')).toEqual({ a: '1', b: '2' });
  });

  it('reads the escapes and the continuation of a line', () => {
    expect(parseProperties('a=line\\none\\ttab \\u00e4 \\\\ \\=')).toEqual({
      a: 'line\none\ttab ä \\ =',
    });
    expect(parseProperties('long=first \\\n    second\\\nthird')).toEqual({
      long: 'first secondthird',
    });
    // An even number of backslashes at the end is no continuation.
    expect(parseProperties('a=x\\\\\nb=y')).toEqual({ a: 'x\\', b: 'y' });
    // A key with an escaped separator, and \r \f.
    expect(parseProperties('a\\=b=c\nr=\\r\\f')).toEqual({ 'a=b': 'c', r: '\r\f' });
  });

  it('ends a continuation at the end of the text and holds a key `__proto__` as a key', () => {
    expect(parseProperties('a=b\\')).toEqual({ a: 'b' });
    const parsed = parseProperties('__proto__=x');
    expect(Object.hasOwn(parsed, '__proto__')).toBe(true);
    expect(({} as Record<string, string>).x).toBeUndefined();
  });

  it('reads the keys of a category as the catalogue of the form', () => {
    const text =
      'category.test-note.note.field.status=Status\ncategory.test-note.note.field.status.option.open=Open\n';
    expect(Object.keys(parseProperties(text))).toEqual([
      'category.test-note.note.field.status',
      'category.test-note.note.field.status.option.open',
    ]);
  });
});
