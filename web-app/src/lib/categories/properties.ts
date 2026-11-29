/**
 * Reads the text of a `.properties` file into its keys and values, so that the form the editor shows from the typed
 * schema takes its labels from the typed messages (rest-api.adoc, The Definition of a Category). The subset the layout
 * uses: `#` and `!` comments, `=` `:` or a blank as the separator, a trailing backslash continuing a line, and the escapes
 * `\n`, `\t`, `\r`, `\f`, `\uXXXX` and an escaped character.
 */

/**
 * @param text a logical line
 * @returns the key and the value, `null` for a blank line or a comment
 */
function split(text: string): [string, string] | null {
  const line = text.replace(/^[ \t\f]+/, '');
  if (line === '' || line.startsWith('#') || line.startsWith('!')) return null;
  let index = 0;
  while (index < line.length) {
    const char = line[index];
    if (char === '\\') {
      index += 2;
      continue;
    }
    if (char === '=' || char === ':' || char === ' ' || char === '\t' || char === '\f') break;
    index += 1;
  }
  const key = line.slice(0, index);
  let rest = line.slice(index).replace(/^[ \t\f]*/, '');
  if (rest.startsWith('=') || rest.startsWith(':')) rest = rest.slice(1).replace(/^[ \t\f]*/, '');
  return [key, rest];
}

/**
 * @param raw an escaped key or value
 * @returns the text the escapes stand for
 */
function unescape(raw: string): string {
  return raw.replace(/\\(u[0-9a-fA-F]{4}|[\s\S])/g, (_, escape: string) => {
    if (escape.length === 5) return String.fromCharCode(parseInt(escape.slice(1), 16));
    switch (escape) {
      case 'n':
        return '\n';
      case 't':
        return '\t';
      case 'r':
        return '\r';
      case 'f':
        return '\f';
      default:
        return escape;
    }
  });
}

/**
 * @param text the text of a `.properties` file
 * @returns its keys and values; a key that appears twice has its last value
 */
export function parseProperties(text: string): Record<string, string> {
  // No prototype: a key such as `__proto__` is a key like any other.
  const result: Record<string, string> = Object.create(null) as Record<string, string>;
  const lines = text.split(/\r\n|\r|\n/);
  let pending = '';
  for (const physical of lines) {
    // A comment line is a whole line: a trailing backslash does not continue it.
    if (pending === '' && /^[ \t\f]*[#!]/.test(physical)) continue;
    const line = pending === '' ? physical : physical.replace(/^[ \t\f]+/, '');
    // An odd number of trailing backslashes continues the line.
    const slashes = /\\+$/.exec(line)?.[0].length ?? 0;
    if (slashes % 2 === 1) {
      pending += line.slice(0, -1);
      continue;
    }
    const pair = split(pending + line);
    pending = '';
    if (pair) result[unescape(pair[0])] = unescape(pair[1]);
  }
  if (pending !== '') {
    const pair = split(pending);
    if (pair) result[unescape(pair[0])] = unescape(pair[1]);
  }
  return result;
}
