import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';

/**
 * A choice offers what the server serves: the `enum` of a schema with its served labels, the entries of a catalog or the
 * workflow states of a document type, never a list held in the web app's own code (concept _Choices, Catalogs and
 * Tags_, _The Rule_). This source guard reads every `.svelte` file below `src/lib` with the Svelte parser and fails when a
 * choice component of the kit is given its options as an array literal, or as a module constant that holds one, also
 * through a `.map` of it, a `$derived` or an import. What the concept names under _What Is Not a Choice_ and the numeric
 * scales the guard admits by name, each with its reason.
 */

/** The choice components of the kit and the prop each one takes its options in. */
const CHOICE_PROPS: Record<string, string> = {
  Select: 'options',
  ChoiceGroup: 'choices',
  CheckboxGroup: 'options',
  SegmentedControl: 'options',
  Combobox: 'options',
};

/**
 * The literal option lists the rule admits, each by the finding the guard reports for it and the reason it is no
 * choice of a document. A finding is `<file below src/lib>: <component> "<test id>" <- <where the list comes from>`.
 *
 * The numeric scale of the SAMM targets (steps of 0.5 from 0 to 3) needs no entry: the targets editor computes the steps
 * from the scale of the pinned model and writes no list out, so the guard finds nothing there. A numeric scale that is
 * written out as a list would be named here with the scale it follows.
 */
const EXEMPT: { finding: string; reason: string }[] = [
  {
    finding:
      'views/SettingsView.svelte: ChoiceGroup "theme" <- array literal in views/SettingsView.svelte',
    reason:
      'The theme is a setting of the user’s interface, not a value of a document (What Is Not a Choice).',
  },
  {
    finding:
      'views/SettingsView.svelte: ChoiceGroup "language" <- array literal in views/SettingsView.svelte',
    reason:
      'The user language is a setting of the user’s interface, the languages the interface is written in (What Is Not a Choice).',
  },
  {
    finding:
      'views/WelcomeView.svelte: ChoiceGroup "welcome-choice" <- array literal in views/WelcomeView.svelte',
    reason:
      'The binding candidates of the first login are served; the one option written out is the act of making a new entry, which stores no value (Choices Already Served).',
  },
  {
    finding:
      'views/reports/ThreatEvaluationTable.svelte: Select <- THREAT_SORTS -> array literal in reports/reports.ts',
    reason:
      'The sort order of the threat evaluation is how a view is shown, not a value of a document (What Is Not a Choice).',
  },
  {
    finding:
      'views/samm/AssessmentSheet.svelte: SegmentedControl "maturity-view" <- array literal in views/samm/AssessmentSheet.svelte',
    reason:
      'The switch between seal and table of an assessment is how a view is shown, not a value of a document (What Is Not a Choice).',
  },
];

/** A node of the tree the Svelte parser builds: its scripts are ESTree, its markup the Svelte nodes. */
type Node = { type: string } & Record<string, unknown>;

/** Reads a file by its absolute path; `null` when there is none. */
type Reader = (file: string) => string | null;

/** What a name of a module stands for: the expression it is declared with, or what it imports. */
interface Binding {
  init?: unknown;
  source?: string;
  imported?: string;
}

/** A module as the guard reads it: its names, and the markup of a component. */
interface Module {
  file: string;
  bindings: Map<string, Binding>;
  fragment: unknown;
}

/** A literal option list passed to a choice component. */
interface Finding {
  file: string;
  component: string;
  origin: string;
}

/**
 * The wrappers TypeScript sets around an expression without changing its value: `x as T`, `x satisfies T`, `x!` and
 * `<T>x`. The parser keeps them in the tree.
 */
const TS_WRAPPERS = new Set([
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSNonNullExpression',
  'TSTypeAssertion',
]);

/** The runes whose first argument is the value of what they declare. */
const VALUE_RUNES = new Set(['$derived', '$state']);

/** @returns whether the value is a node of the tree */
function isNode(value: unknown): value is Node {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof (value as { type?: unknown }).type === 'string'
  );
}

/** @returns the expression inside every TypeScript wrapper around it */
function unwrapped(expression: unknown): unknown {
  let node = expression;
  while (isNode(node) && TS_WRAPPERS.has(node.type)) node = node.expression;
  return node;
}

/**
 * Visits every node at or below the given one.
 *
 * @param node a node, or a list of them
 * @param visit called with every node
 * @param seen the nodes already visited, so that a reference back up the tree ends the walk
 */
function walk(node: unknown, visit: (node: Node) => void, seen = new WeakSet<object>()): void {
  if (node === null || typeof node !== 'object' || seen.has(node)) return;
  seen.add(node);
  if (isNode(node)) visit(node);
  for (const child of Object.values(node)) walk(child, visit, seen);
}

/** @returns whether the expression is a value written out: a string or a number, or a template without a placeholder */
function isLiteralValue(expression: unknown): boolean {
  const node = unwrapped(expression);
  if (!isNode(node)) return false;
  if (node.type === 'Literal')
    return typeof node.value === 'string' || typeof node.value === 'number';
  return node.type === 'TemplateLiteral' && (node.expressions as unknown[]).length === 0;
}

/**
 * @param element an element of an array literal
 * @returns whether it is an option written out: a value, or an object whose `value` is one
 */
function isLiteralChoice(element: unknown): boolean {
  const node = unwrapped(element);
  if (!isNode(node)) return false;
  if (node.type !== 'ObjectExpression') return isLiteralValue(node);
  return (node.properties as Node[]).some(
    (property) =>
      property.type === 'Property' &&
      nameOf(property.key) === 'value' &&
      isLiteralValue(property.value),
  );
}

/**
 * @param fn a function expression
 * @returns the expressions the function returns: the body of an arrow without braces, otherwise the arguments of its
 *   `return` statements, not those of a function nested in it
 */
function returnedValues(fn: unknown): unknown[] {
  if (!isNode(fn) || !['ArrowFunctionExpression', 'FunctionExpression'].includes(fn.type)) {
    return [];
  }
  if (isNode(fn.body) && fn.body.type !== 'BlockStatement') return [fn.body];
  const values: unknown[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (
      !isNode(node) ||
      node.type.endsWith('FunctionExpression') ||
      node.type === 'FunctionDeclaration'
    ) {
      return;
    }
    if (node.type === 'ReturnStatement') values.push(node.argument);
    for (const child of Object.values(node)) if (child && typeof child === 'object') visit(child);
  };
  visit((fn.body as Node).body);
  return values;
}

/** @returns the name of an identifier or of a string literal (`import { 'x' as y }`) */
function nameOf(node: unknown): string | null {
  if (!isNode(node)) return null;
  if (node.type === 'Identifier' && typeof node.name === 'string') return node.name;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  return null;
}

/**
 * Adds the names a variable declaration declares to the bindings.
 *
 * @param declaration a `VariableDeclaration`
 * @param bindings the bindings to add to
 */
function declare(declaration: Node, bindings: Map<string, Binding>): void {
  for (const declarator of declaration.declarations as Node[]) {
    const name = nameOf(declarator.id);
    if (name !== null) bindings.set(name, { init: declarator.init });
  }
}

/**
 * Adds the top-level names of a script to the bindings: its imports, its variables and what it exports or re-exports.
 *
 * @param program the `Program` of a script, or nothing
 * @param bindings the bindings to add to
 */
function bindScript(program: unknown, bindings: Map<string, Binding>): void {
  if (!isNode(program)) return;
  for (const statement of program.body as Node[]) {
    if (statement.type === 'ImportDeclaration') {
      const source = (statement.source as Node).value as string;
      for (const specifier of statement.specifiers as Node[]) {
        const local = nameOf(specifier.local);
        if (local === null) continue;
        if (specifier.type === 'ImportSpecifier') {
          bindings.set(local, { source, imported: nameOf(specifier.imported) ?? local });
        } else if (specifier.type === 'ImportDefaultSpecifier') {
          bindings.set(local, { source, imported: 'default' });
        }
      }
    } else if (statement.type === 'VariableDeclaration') {
      declare(statement, bindings);
    } else if (statement.type === 'ExportNamedDeclaration') {
      if (isNode(statement.declaration) && statement.declaration.type === 'VariableDeclaration') {
        declare(statement.declaration, bindings);
      }
      if (isNode(statement.source)) {
        const source = statement.source.value as string;
        for (const specifier of statement.specifiers as Node[]) {
          const exported = nameOf(specifier.exported);
          const local = nameOf(specifier.local);
          if (exported !== null && local !== null) {
            bindings.set(exported, { source, imported: local });
          }
        }
      }
    }
  }
}

/**
 * The reading of the modules one scan needs: the files below `src/lib`, each parsed once.
 */
class Sources {
  private readonly modules = new Map<string, Module>();

  /**
   * @param lib the absolute path of `src/lib`, against which a finding names its file
   * @param read how a file is read
   */
  constructor(
    readonly lib: string,
    private readonly read: Reader,
  ) {}

  /** @returns the file below `src/lib`, as a finding names it */
  name(file: string): string {
    return path.relative(this.lib, file).split(path.sep).join('/');
  }

  /**
   * @param file the absolute path of a `.svelte` component or of a script module
   * @returns the module, or `null` when the file cannot be read
   */
  module(file: string): Module | null {
    const known = this.modules.get(file);
    if (known) return known;
    const source = this.read(file);
    if (source === null) return null;
    const bindings = new Map<string, Binding>();
    let fragment: unknown = null;
    if (file.endsWith('.svelte')) {
      const tree = parse(source, { modern: true });
      bindScript(tree.module?.content, bindings);
      bindScript(tree.instance?.content, bindings);
      fragment = tree.fragment;
      // `{@const name = ...}` declares a name of the markup.
      walk(fragment, (node) => {
        if (node.type === 'ConstTag' && isNode(node.declaration))
          declare(node.declaration, bindings);
      });
    } else {
      // A script module is read as the module script of a component: the parser of Svelte reads its TypeScript.
      const tree = parse(`<script lang="ts" module>\n${source}\n</script>`, { modern: true });
      bindScript(tree.module?.content, bindings);
    }
    const module = { file, bindings, fragment };
    this.modules.set(file, module);
    return module;
  }

  /**
   * @param from the absolute path of the importing file
   * @param source the module specifier of the import
   * @returns the absolute path of the imported file, or `null` for a package or a file that is not there
   */
  resolve(from: string, source: string): string | null {
    if (!source.startsWith('.')) return null;
    const base = path.resolve(path.dirname(from), source);
    const candidates = [base, `${base}.ts`, `${base}.svelte.ts`, `${base}.js`, `${base}/index.ts`];
    return candidates.find((file) => this.read(file) !== null) ?? null;
  }
}

/**
 * @param expression the expression a choice component takes its options from
 * @param module the module the expression stands in
 * @param sources the reading of the modules
 * @param depth how many names were followed to get here, so that a cycle ends
 * @returns where the literal list the expression yields comes from, or `null` when it yields none
 */
function literalOrigin(
  expression: unknown,
  module: Module,
  sources: Sources,
  depth = 0,
): string | null {
  if (depth > 20) return null;
  const node = unwrapped(expression);
  if (!isNode(node)) return null;
  const follow = (next: unknown) => literalOrigin(next, module, sources, depth + 1);
  switch (node.type) {
    case 'ArrayExpression':
      // A list is literal when one of its options is written out; a list that only wraps what was read is not.
      return (node.elements as unknown[]).some((element) => {
        const item = unwrapped(element);
        return isNode(item) && item.type === 'SpreadElement'
          ? follow(item.argument) !== null
          : isLiteralChoice(item);
      })
        ? `array literal in ${sources.name(module.file)}`
        : null;
    case 'ObjectExpression':
      // Reached only as the argument of `Object.keys`, `Object.values` or `Object.entries`.
      return (node.properties as unknown[]).length > 0
        ? `object literal in ${sources.name(module.file)}`
        : null;
    case 'ConditionalExpression':
      return follow(node.consequent) ?? follow(node.alternate);
    case 'LogicalExpression':
      return follow(node.left) ?? follow(node.right);
    case 'CallExpression': {
      const callee = unwrapped(node.callee);
      const args = node.arguments as unknown[];
      if (!isNode(callee)) return null;
      // `$derived(list)`, `$state(list)`: the value is the argument.
      if (callee.type === 'Identifier' && VALUE_RUNES.has(callee.name as string)) {
        return follow(args[0]);
      }
      if (callee.type !== 'MemberExpression') return null;
      const owner = nameOf(callee.object);
      const method = nameOf(callee.property);
      // `$derived.by(() => list)`: the value is what the function returns.
      if (owner === '$derived' && method === 'by') {
        return returnedValues(unwrapped(args[0]))
          .map(follow)
          .reduce<string | null>((found, next) => found ?? next, null);
      }
      // `Object.keys(table)` and its siblings: the list is the keys or the values of the table.
      if (owner === 'Object') return follow(args[0]);
      // `list.map(...)`, `list.filter(...)`, `list.slice(...)`: the list stays the one it was made from.
      return follow(callee.object);
    }
    case 'Identifier': {
      const name = node.name as string;
      const binding = module.bindings.get(name);
      if (!binding) return null;
      if (binding.source === undefined) {
        const found = follow(binding.init);
        return found && `${name} -> ${found}`;
      }
      if (binding.imported === undefined || binding.imported === 'default') return null;
      const target = sources.resolve(module.file, binding.source);
      const other = target === null ? null : sources.module(target);
      if (other === null) return null;
      const found = literalOrigin(
        { type: 'Identifier', name: binding.imported },
        other,
        sources,
        depth + 1,
      );
      return found && (binding.imported === name ? found : `${name} -> ${found}`);
    }
    default:
      return null;
  }
}

/** @returns the expression of an attribute's value: `{x}`, `options={x}` or a value of one expression tag */
function valueExpression(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.length === 1 && isNode(value[0]) && value[0].type === 'ExpressionTag'
      ? value[0].expression
      : null;
  }
  return isNode(value) && value.type === 'ExpressionTag' ? value.expression : null;
}

/**
 * @param file the absolute path of a `.svelte` file
 * @param sources the reading of the modules
 * @returns the literal option lists the file passes to a choice component of the kit
 */
function literalOptions(file: string, sources: Sources): Finding[] {
  const module = sources.module(file);
  if (module === null) return [];
  // The local names of the choice components, by what the file imports: an import under another name counts too.
  const components = new Map<string, string>();
  for (const [local, binding] of module.bindings) {
    if (binding.imported !== 'default' || binding.source === undefined) continue;
    const component = Object.keys(CHOICE_PROPS).find((name) =>
      binding.source?.endsWith(`/${name}.svelte`),
    );
    if (component) components.set(local, component);
  }
  const findings: Finding[] = [];
  walk(module.fragment, (node) => {
    if (node.type !== 'Component') return;
    const component = components.get(node.name as string);
    if (!component) return;
    const attributes = (node.attributes as Node[]).filter((entry) => entry.type === 'Attribute');
    // The test id written out names the use, where one file holds several.
    const testId = attributes.find((entry) => entry.name === 'testId')?.value;
    const named =
      Array.isArray(testId) && testId.length === 1 && isNode(testId[0]) && testId[0].type === 'Text'
        ? ` "${testId[0].data as string}"`
        : '';
    for (const attribute of attributes) {
      if (attribute.name !== CHOICE_PROPS[component]) continue;
      const origin = literalOrigin(valueExpression(attribute.value), module, sources);
      if (origin !== null) {
        findings.push({ file: sources.name(file), component: `${component}${named}`, origin });
      }
    }
  });
  return findings;
}

/** @returns the finding as the exemptions name it */
const named = (finding: Finding) => `${finding.file}: ${finding.component} <- ${finding.origin}`;

/** @returns the file's content, or `null` when there is no such file */
const readDisk: Reader = (file) => {
  try {
    return fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : null;
  } catch {
    return null;
  }
};

describe('the options of the choice components', () => {
  const lib = path.resolve(__dirname, '..');

  /**
   * @param files the planted files, by their path below `src/lib`
   * @param scanned the planted component to scan
   * @returns the findings of the planted component, read from the planted files only
   */
  const plant = (files: Record<string, string>, scanned: string) => {
    const planted = new Map(
      Object.entries(files).map(([name, text]) => [path.join(lib, name), text]),
    );
    const sources = new Sources(lib, (file) => planted.get(file) ?? null);
    return literalOptions(path.join(lib, scanned), sources).map(named);
  };

  const component = (script: string, markup: string) =>
    `<script lang="ts">\n${script}\n</script>\n${markup}`;

  it('knows an array literal passed as the choices of a ChoiceGroup', () => {
    expect(
      plant(
        {
          'views/samm/Planted.svelte': component(
            "  import ChoiceGroup from '../../components/ChoiceGroup.svelte';",
            `<ChoiceGroup legend="Subject" value="team" onchange={() => {}} choices={[
  { value: 'team', label: 'Team' },
  { value: 'organisation', label: 'Organisation' },
]} />`,
          ),
        },
        'views/samm/Planted.svelte',
      ),
    ).toEqual([
      'views/samm/Planted.svelte: ChoiceGroup <- array literal in views/samm/Planted.svelte',
    ]);
  });

  it('knows an imported constant mapped to the options of a Select', () => {
    expect(
      plant(
        {
          'api/types.ts': "export const RISK_RATINGS = ['low', 'medium', 'high'] as const;\n",
          'views/isms/Planted.svelte': component(
            [
              "  import Select from '../../components/Select.svelte';",
              "  import { RISK_RATINGS } from '../../api/types';",
            ].join('\n'),
            '<Select label="Rating" placeholder="All" options={RISK_RATINGS.map((value) => ({ value, label: value }))} />',
          ),
        },
        'views/isms/Planted.svelte',
      ),
    ).toEqual([
      'views/isms/Planted.svelte: Select <- RISK_RATINGS -> array literal in api/types.ts',
    ]);
  });

  it('follows a constant through $derived, a re-export and an import under another name', () => {
    expect(
      plant(
        {
          'threats/statuses.ts': "export const THREAT_TREATMENTS = ['open', 'mitigated'];\n",
          'threats/model.ts': "export { THREAT_TREATMENTS as TREATMENTS } from './statuses';\n",
          'views/threats/Planted.svelte': component(
            [
              "  import Pick from '../../components/Select.svelte';",
              "  import Boxes from '../../components/CheckboxGroup.svelte';",
              "  import { TREATMENTS } from '../../threats/model';",
              "  const KINDS = ['Spoofing', 'Tampering'];",
              '  let options = $derived(TREATMENTS.map((value) => ({ value, label: value })));',
              "  let views = $derived.by(() => [{ value: 'seal', label: 'Seal' }]);",
            ].join('\n'),
            [
              '<Pick label="Status" placeholder="Choose" {options} />',
              '<Boxes legend="Kinds" values={[]} onchange={() => {}} options={KINDS.map((value) => ({ value, label: value }))} />',
              '<Pick label="View" placeholder="Choose" options={views} />',
            ].join('\n'),
          ),
        },
        'views/threats/Planted.svelte',
      ),
    ).toEqual([
      'views/threats/Planted.svelte: Select <- options -> TREATMENTS -> THREAT_TREATMENTS -> array literal in threats/statuses.ts',
      'views/threats/Planted.svelte: CheckboxGroup <- KINDS -> array literal in views/threats/Planted.svelte',
      'views/threats/Planted.svelte: Select <- views -> array literal in views/threats/Planted.svelte',
    ]);
  });

  it('knows a literal option among read ones, and names the use by its test id', () => {
    expect(
      plant(
        {
          'views/Planted.svelte': component(
            [
              "  import ChoiceGroup from '../components/ChoiceGroup.svelte';",
              '  let { candidates } = $props();',
            ].join('\n'),
            `<ChoiceGroup legend="Who" value="" onchange={() => {}} testId="who" choices={[
  ...candidates,
  { value: 'new', label: 'Someone new' },
]} />`,
          ),
        },
        'views/Planted.svelte',
      ),
    ).toEqual(['views/Planted.svelte: ChoiceGroup "who" <- array literal in views/Planted.svelte']);
  });

  it('leaves served options alone: a schema enum, a call that builds them, a list of read values', () => {
    expect(
      plant(
        {
          'choices/choices.ts':
            'export function enumOptions(values: string[]) { return values; }\n',
          'views/threats/Served.svelte': component(
            [
              "  import Select from '../../components/Select.svelte';",
              "  import SegmentedControl from '../../components/SegmentedControl.svelte';",
              "  import Combobox from '../../components/Combobox.svelte';",
              "  import { enumOptions } from '../../choices/choices';",
              '  let { schema, served, value } = $props();',
              '  let statuses = $derived(enumOptions(schema.enum));',
              '  let kinds = $derived(served ?? []);',
              '  let held = $derived.by(() => {',
              '    if (!value) return served;',
              '    return [{ value, label: value }, ...served];',
              '  });',
            ].join('\n'),
            [
              '<Select label="Status" placeholder="Choose" options={statuses} />',
              '<SegmentedControl label="Kinds" value="" onchange={() => {}} options={kinds.map((value) => ({ value, label: value }))} />',
              '<Combobox label="Person" options={held} />',
            ].join('\n'),
          ),
        },
        'views/threats/Served.svelte',
      ),
    ).toEqual([]);
  });

  it('passes no literal option list to a choice component below src/lib, save the named exemptions', () => {
    const files = (fs.readdirSync(lib, { recursive: true }) as string[])
      .filter((name) => name.endsWith('.svelte'))
      .map((name) => path.join(lib, name))
      .sort();
    expect(files.length).toBeGreaterThan(0);
    const sources = new Sources(lib, readDisk);
    const findings = files.flatMap((file) => literalOptions(file, sources)).map(named);
    const exempt = new Set(EXEMPT.map((entry) => entry.finding));
    expect(findings.filter((finding) => !exempt.has(finding))).toEqual([]);
    // An exemption whose list is gone goes from the list too.
    expect(
      EXEMPT.map((entry) => entry.finding).filter((finding) => !findings.includes(finding)),
    ).toEqual([]);
  });

  it('names a reason for every exemption', () => {
    for (const entry of EXEMPT) expect(entry.reason.trim()).not.toBe('');
  });
});
