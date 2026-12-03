import fs from 'node:fs';
import path from 'node:path';

/**
 * The style of a component as written, for the unit tests of a rule that jsdom does not apply (it computes no cascade of
 * a component's scoped style): which declarations a selector carries, and in which order the rules stand.
 */

const LIB = path.resolve(__dirname, '..');

/**
 * @param file the component's path below `src/lib`, such as `components/Chip.svelte`
 * @returns the text of its `<style>` block, comments removed
 */
export function styleOf(file: string): string {
  const source = fs.readFileSync(path.join(LIB, file), 'utf8');
  const match = /<style>([\s\S]*?)<\/style>/.exec(source);
  if (!match) throw new Error(`${file} has no style block`);
  return match[1].replace(/\/\*[\s\S]*?\*\//g, '');
}

/** One rule of a style block: its selector list as written, whitespace collapsed, and its declarations. */
export interface StyleRule {
  selector: string;
  declarations: Record<string, string>;
  /** The at-rule the rule stands in, such as `@media (forced-colors: active)`, or `null` at the top. */
  within: string | null;
}

/**
 * Reads the rules of a style block in their order. Enough for the flat rules and the one level of at-rules a component
 * writes; not a CSS parser.
 *
 * @param style the text of a style block
 * @returns the rules in the order they stand
 */
export function rulesOf(style: string): StyleRule[] {
  const rules: StyleRule[] = [];
  const blocks: string[] = [];
  let depth = 0;
  let head = '';
  let body = '';
  let within: string | null = null;
  for (const char of style) {
    if (char === '{') {
      depth += 1;
      if (depth === 1 && head.trim().startsWith('@')) {
        within = head.replace(/\s+/g, ' ').trim();
        head = '';
        continue;
      }
      blocks.push(head);
      head = '';
      body = '';
      continue;
    }
    if (char === '}') {
      depth -= 1;
      if (blocks.length > 0 && (depth === 0 || (depth === 1 && within !== null))) {
        const selector = (blocks.pop() ?? '').replace(/\s+/g, ' ').trim();
        const declarations: Record<string, string> = {};
        for (const line of body.split(';')) {
          const at = line.indexOf(':');
          if (at > 0)
            declarations[line.slice(0, at).trim()] = line
              .slice(at + 1)
              .replace(/\s+/g, ' ')
              .trim();
        }
        rules.push({ selector, declarations, within });
        body = '';
      } else if (depth === 0) {
        within = null;
      }
      continue;
    }
    if (blocks.length > 0) body += char;
    else head += char;
  }
  return rules;
}

/**
 * @param file the component's path below `src/lib`
 * @param selector the selector list as written, whitespace collapsed
 * @param within the at-rule the rule stands in, or `null` for a rule at the top
 * @returns the declarations of the first rule with that selector, or `undefined`
 */
export function declarationsOf(
  file: string,
  selector: string,
  within: string | null = null,
): Record<string, string> | undefined {
  return rulesOf(styleOf(file)).find((rule) => rule.selector === selector && rule.within === within)
    ?.declarations;
}
