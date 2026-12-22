/**
 * The one registry of the web app's keyboard shortcuts (doc/specification/web-app.adoc, AUN-WEB-11). Every binding is
 * declared here with its scope, its keys and the catalogue key of its label; the acts and the rules come from the
 * assessment of doc/concepts/visual-design.adoc, Keyboard. A component never tests `event.key` against a shortcut itself:
 * it mounts a scope with `shortcutScope` (or `shortcutAttachment`) and hands in what each binding does.
 *
 * Of overlapping scopes the topmost handles a key, with one exception: a key that completes a sequence belongs to the
 * scope that waits on that sequence, also when a scope above it binds the same key. G then 1 pressed in a sheet whose
 * digits answer is handled by the global scope, which holds the sequence, although the sheet scope is above it; the sheet
 * does not take the 1 as a single stroke (`shortcutScope`, `completesSequence`).
 */
import { writable, type Readable } from 'svelte/store';
import type { Attachment } from 'svelte/attachments';
import { focusAfter } from '../focus';

/**
 * Where a binding holds: the whole shell, one lens, one sheet, one dialog. Of overlapping scopes the topmost acts, except
 * for the key that completes a sequence a lower scope waits on (the header of this file).
 */
export type Scope = 'global' | 'lens' | 'sheet' | 'dialog';

/** The scopes from the bottom to the top: an open dialog over a sheet over a lens over the shell. */
export const SCOPES: readonly Scope[] = ['global', 'lens', 'sheet', 'dialog'];

/**
 * One key pressed with its modifiers. `mod` is Cmd on macOS and Ctrl elsewhere, and either is accepted on every
 * platform, as the save key always was. `key` is a character (`k`, `?`) or a key name of UI Events
 * (https://www.w3.org/TR/uievents-key/), for example `ArrowRight`; `digits` instead of `key` accepts each digit of the range
 * and hands it to the handler.
 */
export interface Stroke {
  key?: string;
  digits?: readonly [number, number];
  mod?: boolean;
  alt?: boolean;
  shift?: boolean;
}

/**
 * How a binding stands under WCAG 2.1 success criterion 2.1.4 (Character Key Shortcuts,
 * https://www.w3.org/TR/WCAG21/#character-key-shortcuts):
 *
 * - `modified`: it carries Cmd/Ctrl or Alt, so it is no character key shortcut and fires in a text field too;
 * - `character`: character keys alone, switched off with the general setting (`characterKeys`);
 * - `sequence`: character keys one after the other, switched off the same way;
 * - `focus`: character or navigation keys that are active only while the focus is in their component.
 */
export type BindingKind = 'modified' | 'character' | 'sequence' | 'focus';

/** A binding of the registry. */
export interface Binding {
  /** The id a component hands its act or handler for. */
  id: string;
  scope: Scope;
  kind: BindingKind;
  /** The catalogue key of what the binding does. */
  labelKey: string;
  /** The alternatives of a single-stroke binding, or the strokes of a sequence one after the other. */
  keys: readonly Stroke[];
}

/**
 * The combinations the browser or the operating system keeps for itself, in the notation of `aria-keyshortcuts`. They
 * were read at the keyboard shortcuts of Chrome (https://support.google.com/chrome/answer/157179, Windows, Linux and Mac)
 * and of macOS (https://support.apple.com/en-us/102650); doc/concepts/visual-design.adoc, Keyboard, The Rules, lists them.
 * Cmd/Ctrl+K and Cmd/Ctrl+S are browser shortcuts too that the web app takes over on purpose.
 */
const RESERVED_MOD_KEYS = [
  'N',
  'Shift+N',
  'T',
  'Shift+T',
  'W',
  'Shift+W',
  'Tab',
  'Shift+Tab',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'L',
  'F',
  'G',
  'P',
  'R',
  'D',
  'H',
  'J',
  'O',
  'U',
  'Plus',
  '-',
  '0',
] as const;

/** Every reserved combination, each modifier written out. */
export const RESERVED_COMBINATIONS: ReadonlySet<string> = new Set([
  ...RESERVED_MOD_KEYS.flatMap((keys) => [`Control+${keys}`, `Meta+${keys}`]),
  'Alt+F4',
  'Alt+ArrowLeft',
  'Alt+ArrowRight',
  'Alt+Home',
  'Meta+M',
  'Meta+Q',
  'Meta+Space',
  'Meta+[',
  'Meta+]',
]);

const LATIN_LETTER = /^[a-z]$/i;

/** @returns the key of a stroke in the notation of `aria-keyshortcuts`: a letter in upper case, `+` as `Plus` */
function ariaKey(key: string): string {
  if (LATIN_LETTER.test(key)) return key.toUpperCase();
  if (key === '+') return 'Plus';
  if (key === ' ') return 'Space';
  return key;
}

/**
 * @param stroke a stroke with a single key
 * @returns its combinations in the notation of `aria-keyshortcuts` (WAI-ARIA 1.2,
 *   https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts): modifiers first, `Meta` and `Control` for Cmd/Ctrl
 */
function strokeCombinations(stroke: Stroke): string[] {
  const keys = strokeKeys(stroke);
  const rest = [stroke.alt ? 'Alt' : '', stroke.shift ? 'Shift' : ''].filter(Boolean);
  return keys.flatMap((key) => {
    const tail = [...rest, key].join('+');
    return stroke.mod ? [`Meta+${tail}`, `Control+${tail}`] : [tail];
  });
}

/** @returns the keys of a stroke without its modifiers: its one key, each digit of its range, or none */
function strokeKeys(stroke: Stroke): string[] {
  if (stroke.key) return [ariaKey(stroke.key)];
  if (stroke.digits) return digitRange(stroke.digits).map(String);
  return [];
}

function digitRange([first, last]: readonly [number, number]): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}

/**
 * Declares a binding, refusing one that takes a reserved combination or that names character keys alone as `modified`.
 *
 * @param binding the binding
 * @returns the binding
 * @throws Error when the binding takes a reserved combination or its kind does not fit its keys
 */
export function declareBinding(binding: Binding): Binding {
  for (const stroke of binding.keys) {
    const reserved = strokeCombinations(stroke).find((combination) =>
      RESERVED_COMBINATIONS.has(combination),
    );
    if (reserved) {
      throw new Error(`The binding ${binding.id} takes ${reserved}, which the browser keeps.`);
    }
    if (binding.kind === 'modified' && !stroke.mod && !stroke.alt) {
      throw new Error(`The binding ${binding.id} is declared as modified but has no modifier.`);
    }
  }
  return binding;
}

/** @returns a declared binding */
function bind(
  id: string,
  scope: Scope,
  kind: BindingKind,
  keys: Stroke[],
  labelKey: string,
): Binding {
  return declareBinding({ id, scope, kind, labelKey, keys });
}

const SAVE_KEY: Stroke = { key: 's', mod: true };

/**
 * The bindings of the web app, the table of doc/concepts/visual-design.adoc, Keyboard. `page-save` only keeps the browser
 * from saving the page outside a sheet and a dialog; the tab bindings hold in a tab list (the ARIA Authoring Practices
 * Guide, Tabs Pattern, https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), bound to its element.
 */
export const BINDINGS: readonly Binding[] = [
  bind('search', 'global', 'modified', [{ key: 'k', mod: true }], 'shortcut.search'),
  bind('help', 'global', 'character', [{ key: '?' }], 'shortcut.help'),
  bind(
    'go-to-lens',
    'global',
    'sequence',
    [{ key: 'g' }, { digits: [1, 9] }],
    'shortcut.go-to-lens',
  ),
  bind('page-save', 'global', 'modified', [SAVE_KEY], 'shortcut.page-save'),
  bind('create', 'lens', 'character', [{ key: 'n' }], 'shortcut.create'),
  bind('save', 'sheet', 'modified', [SAVE_KEY], 'shortcut.save'),
  bind('answer', 'sheet', 'focus', [{ digits: [1, 4] }], 'shortcut.answer'),
  bind('question-next', 'sheet', 'focus', [{ key: 'j' }], 'shortcut.question-next'),
  bind('question-previous', 'sheet', 'focus', [{ key: 'k' }], 'shortcut.question-previous'),
  bind('practice-next', 'sheet', 'focus', [{ key: 'j', shift: true }], 'shortcut.practice-next'),
  bind(
    'practice-previous',
    'sheet',
    'focus',
    [{ key: 'k', shift: true }],
    'shortcut.practice-previous',
  ),
  bind(
    'tab-next',
    'sheet',
    'focus',
    [{ key: 'ArrowRight' }, { key: 'ArrowDown' }],
    'shortcut.tab-next',
  ),
  bind(
    'tab-previous',
    'sheet',
    'focus',
    [{ key: 'ArrowLeft' }, { key: 'ArrowUp' }],
    'shortcut.tab-previous',
  ),
  bind('tab-first', 'sheet', 'focus', [{ key: 'Home' }], 'shortcut.tab-first'),
  bind('tab-last', 'sheet', 'focus', [{ key: 'End' }], 'shortcut.tab-last'),
  bind('dialog-save', 'dialog', 'modified', [SAVE_KEY], 'shortcut.save'),
];

/** The catalogue key of each scope's name, for the groups of the help. */
export const SCOPE_LABEL_KEYS: Readonly<Record<Scope, string>> = {
  global: 'shortcut.scope.global',
  lens: 'shortcut.scope.lens',
  sheet: 'shortcut.scope.sheet',
  dialog: 'shortcut.scope.dialog',
};

/** The catalogue key of the word between the keys of a sequence ("G then 1"). */
export const SEQUENCE_JOIN_KEY = 'shortcut.key.then';

/**
 * @param id the id of a binding
 * @returns the binding
 * @throws Error when no binding has the id
 */
export function binding(id: string): Binding {
  const found = BINDINGS.find((candidate) => candidate.id === id);
  if (!found) throw new Error(`No binding ${id}.`);
  return found;
}

/**
 * @param id the id of a binding
 * @returns the value of its act's `aria-keyshortcuts`, alternatives separated by a space; `null` for a sequence, as the
 *   attribute names keys pressed together (WAI-ARIA 1.2, https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts)
 */
export function ariaKeyshortcuts(id: string): string | null {
  const found = binding(id);
  if (found.kind === 'sequence') return null;
  return found.keys.flatMap(strokeCombinations).join(' ');
}

/** One part of a key as it is shown: a catalogue key for a modifier or a named key, else the character itself. */
export type KeyPart = { labelKey: string } | { text: string };

const NAMED_KEYS: Readonly<Record<string, string>> = {
  ArrowRight: 'shortcut.key.arrow-right',
  ArrowLeft: 'shortcut.key.arrow-left',
  ArrowUp: 'shortcut.key.arrow-up',
  ArrowDown: 'shortcut.key.arrow-down',
  Home: 'shortcut.key.home',
  End: 'shortcut.key.end',
};

/** @returns whether the browser runs on an Apple platform, where Cmd is the shortcut modifier */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    '';
  return /mac|iphone|ipad/i.test(platform);
}

/**
 * @param stroke a stroke of a binding
 * @param apple whether to name the keys of an Apple platform (Cmd, Option) instead of Ctrl and Alt
 * @returns the parts of the stroke as the person's keyboard names them, modifiers first
 */
export function strokeParts(stroke: Stroke, apple = isApplePlatform()): KeyPart[] {
  const parts: KeyPart[] = [];
  if (stroke.mod) parts.push({ labelKey: apple ? 'shortcut.key.cmd' : 'shortcut.key.ctrl' });
  if (stroke.alt) parts.push({ labelKey: apple ? 'shortcut.key.option' : 'shortcut.key.alt' });
  if (stroke.shift) parts.push({ labelKey: 'shortcut.key.shift' });
  const key = stroke.key ?? '';
  if (stroke.digits) parts.push({ text: `${stroke.digits[0]}–${stroke.digits[1]}` });
  else if (Object.hasOwn(NAMED_KEYS, key)) parts.push({ labelKey: NAMED_KEYS[key] });
  else if (key) parts.push({ text: LATIN_LETTER.test(key) ? key.toUpperCase() : key });
  return parts;
}

/**
 * @param stroke a stroke of a binding
 * @param translate the catalogue of the interface's language
 * @param apple whether to name the keys of an Apple platform
 * @returns the stroke as one text, its parts joined by `+` ("Ctrl+K", "Shift+J")
 */
export function strokeText(
  stroke: Stroke,
  translate: (key: string) => string,
  apple = isApplePlatform(),
): string {
  return strokeParts(stroke, apple)
    .map((part) => ('labelKey' in part ? translate(part.labelKey) : part.text))
    .join('+');
}

/** The storage key of the general setting that switches the character and sequence bindings on or off. */
export const CHARACTER_KEYS_KEY = 'audit_notary_character_keys';

/** The storage key of the general setting that shows or hides the key hints at the acts (the practice sheet's numbers). */
export const KEY_HINTS_KEY = 'audit_notary_key_hints';

/** @returns the stored value of a setting of this browser that is on unless it was switched off */
function readSwitch(storageKey: string): boolean {
  try {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(storageKey) !== 'off';
  } catch {
    return true;
  }
}

/** Stores a setting of this browser that is on or off. */
function writeSwitch(storageKey: string, on: boolean): void {
  try {
    window.localStorage.setItem(storageKey, on ? 'on' : 'off');
  } catch {
    // Storage refused: the choice holds for this visit.
  }
}

const characterKeysStore = writable(readSwitch(CHARACTER_KEYS_KEY));

/** Whether the character and sequence bindings are on (WCAG 2.1 success criterion 2.1.4, Turn off). */
export const characterKeys: Readable<boolean> = { subscribe: characterKeysStore.subscribe };

let characterKeysOn = readSwitch(CHARACTER_KEYS_KEY);
characterKeysStore.subscribe((value) => {
  characterKeysOn = value;
});

/** @param on whether the character and sequence bindings are on; stored for this browser */
export function setCharacterKeys(on: boolean): void {
  characterKeysStore.set(on);
  writeSwitch(CHARACTER_KEYS_KEY, on);
}

/** Reads the stored setting again, as after a change in another tab or a reset in a test. */
export function reloadCharacterKeys(): void {
  characterKeysStore.set(readSwitch(CHARACTER_KEYS_KEY));
}

const keyHintsStore = writable(readSwitch(KEY_HINTS_KEY));

/**
 * Whether the key hints are shown at the acts: one general setting of Settings, which the practice sheet's margin
 * toggle writes as well.
 */
export const keyHints: Readable<boolean> = { subscribe: keyHintsStore.subscribe };

/** @param on whether the key hints are shown; stored for this browser */
export function setKeyHints(on: boolean): void {
  keyHintsStore.set(on);
  writeSwitch(KEY_HINTS_KEY, on);
}

/** Reads the stored key-hints setting again, as after a reset in a test. */
export function reloadKeyHints(): void {
  keyHintsStore.set(readSwitch(KEY_HINTS_KEY));
}

/**
 * @param binding a binding
 * @returns whether the general setting switches it: character keys or a sequence that are not bound to a focus
 */
export function isSwitchable(binding: Binding): boolean {
  return binding.kind === 'character' || binding.kind === 'sequence';
}

const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  'date',
  'datetime-local',
  'month',
  'week',
  'time',
]);

/**
 * @param target the target of a key
 * @returns whether it is a field the person types into: a text input, a text area, a select or editable content
 */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(target.type);
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return target.closest('[contenteditable]:not([contenteditable="false"])') !== null;
}

/**
 * @param event a key
 * @param stroke a stroke of a binding
 * @returns the digit of a `digits` stroke the key presses, `true` for another stroke it presses, else `false`
 */
export function matchStroke(event: KeyboardEvent, stroke: Stroke): number | boolean {
  const mod = event.metaKey || event.ctrlKey;
  if (Boolean(stroke.mod) !== mod || Boolean(stroke.alt) !== event.altKey) return false;
  if (stroke.digits) {
    if (!/^\d$/.test(event.key)) return false;
    const digit = Number(event.key);
    return digit >= stroke.digits[0] && digit <= stroke.digits[1] ? digit : false;
  }
  const key = stroke.key ?? '';
  if (!LATIN_LETTER.test(key)) return event.key === key;
  if (Boolean(stroke.shift) !== event.shiftKey) return false;
  if (event.key.toLowerCase() === key.toLowerCase()) return true;
  // A modifier held on a non-Latin layout: `key` is the layout's own character (Cyrillic, Greek), so the physical key
  // decides (UI Events, https://www.w3.org/TR/uievents/#dom-keyboardevent-code).
  const modified = mod || event.altKey;
  return modified && !LATIN_LETTER.test(event.key) && event.code === `Key${key.toUpperCase()}`;
}

/** What a binding does in a scope; it is handed the key and, for a `digits` stroke, the digit. */
export type Handler = (event: KeyboardEvent, digit?: number) => void;

/** The handlers of a scope by binding id. */
export type HandlerMap = Readonly<Record<string, Handler | undefined>>;

/** The handlers of a scope, or a getter that reads them when a key is pressed. */
export type Handlers = HandlerMap | (() => HandlerMap);

/**
 * Whether the help lists a binding of a scope now, read when the help opens. A scope may handle a key it does not list:
 * a dialog without a save act still cancels the browser's save of the page, but its save key acts on nothing.
 */
export type Listed = (id: string) => boolean;

/** A binding a key presses in a scope, with what to run and the digit of a `digits` stroke. */
interface Found {
  binding: Binding;
  handler: Handler;
  digit?: number;
}

interface MountedScope {
  scope: Scope;
  handlers: Handlers;
  /** The element the scope is bound to; a key counts for it only when its target lies inside. */
  element: Element | null;
  /** Which of its bindings with a handler the help lists; without one, all of them. */
  listed: Listed | null;
  /** The first stroke of a sequence pressed, and when. */
  pending: { id: string; at: number } | null;
}

/** How long the second key of a sequence may wait, in milliseconds. */
export const SEQUENCE_TIMEOUT_MS = 1500;

const mounted: MountedScope[] = [];

function handlersOf(entry: MountedScope): HandlerMap {
  return typeof entry.handlers === 'function' ? entry.handlers() : entry.handlers;
}

/** @returns whether a key counts for the scope: no element, or the target inside it but not in a dialog inside it */
function holds(entry: MountedScope, target: EventTarget | null): boolean {
  if (!entry.element) return true;
  if (!(target instanceof Node) || !entry.element.contains(target)) return false;
  if (entry.scope !== 'dialog' || !(target instanceof Element)) return true;
  return target.closest('dialog') === entry.element;
}

/** @returns whether the target lies in an open dialog, where only the dialog's own scope acts on character keys */
function inOpenDialog(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('dialog[open]') !== null;
}

/** @returns the digit of a match, `undefined` for a match without one */
function digitOf(match: number | boolean): number | undefined {
  return typeof match === 'number' ? match : undefined;
}

/**
 * @param entry a mounted scope
 * @param event a key
 * @param candidate a binding of the scope with a handler
 * @returns whether the rules let the binding take the key as a single stroke: no sequence, no character key in a text
 *   field, none while the switch has them off, and none inside a dialog unless the scope is the dialog's
 */
function singleStrokeApplies(
  entry: MountedScope,
  event: KeyboardEvent,
  candidate: Binding,
): boolean {
  if (candidate.kind === 'sequence') return false;
  const unmodified = candidate.kind !== 'modified';
  if (unmodified && isTextField(event.target)) return false;
  if (isSwitchable(candidate) && !characterKeysOn) return false;
  return !(unmodified && entry.scope !== 'dialog' && inOpenDialog(event.target));
}

/**
 * @param entry a mounted scope
 * @param event a key
 * @returns the single-stroke binding of the scope the key presses, under the rules: `isComposing`, the text field, the
 *   switch, and a character key inside a dialog that only the dialog's scope takes
 */
function find(entry: MountedScope, event: KeyboardEvent): Found | null {
  if (event.isComposing || !holds(entry, event.target)) return null;
  const handlers = handlersOf(entry);
  for (const candidate of BINDINGS) {
    const handler = handlers[candidate.id];
    if (
      candidate.scope !== entry.scope ||
      !handler ||
      !singleStrokeApplies(entry, event, candidate)
    ) {
      continue;
    }
    for (const stroke of candidate.keys) {
      const match = matchStroke(event, stroke);
      if (match !== false) return { binding: candidate, handler, digit: digitOf(match) };
    }
  }
  return null;
}

/** @returns the sequence binding the key completes (`complete`) or starts in the scope, or `null` */
function findSequence(
  entry: MountedScope,
  event: KeyboardEvent,
): (Found & { complete: boolean }) | null {
  if (event.isComposing || !characterKeysOn || !holds(entry, event.target)) return null;
  if (isTextField(event.target) || inOpenDialog(event.target)) return null;
  const handlers = handlersOf(entry);
  const pending = entry.pending;
  for (const candidate of BINDINGS) {
    const handler = handlers[candidate.id];
    if (candidate.scope !== entry.scope || candidate.kind !== 'sequence' || !handler) continue;
    const [first, second] = candidate.keys;
    const waiting =
      pending?.id === candidate.id && event.timeStamp - pending.at <= SEQUENCE_TIMEOUT_MS;
    const match = waiting ? matchStroke(event, second) : false;
    if (match !== false) {
      return { binding: candidate, handler, digit: digitOf(match), complete: true };
    }
    if (matchStroke(event, first) !== false) {
      return { binding: candidate, handler, complete: false };
    }
  }
  return null;
}

function rank(scope: Scope): number {
  return SCOPES.indexOf(scope);
}

/** @returns whether a scope above this one also has a binding for the key: then that scope acts and this one does not */
function shadowed(entry: MountedScope, event: KeyboardEvent): boolean {
  return mounted.some(
    (other) =>
      other !== entry && rank(other.scope) > rank(entry.scope) && find(other, event) !== null,
  );
}

/** The keys that completed a sequence, so that no scope takes them as a single stroke after the sequence did. */
const completedSequences = new WeakSet<KeyboardEvent>();

/**
 * @returns whether the key belongs to a sequence of another scope: it completed one already, or it completes the
 *   sequence another scope waits on, whose listener has not seen the key yet
 */
function completesSequence(entry: MountedScope, event: KeyboardEvent): boolean {
  if (completedSequences.has(event)) return true;
  return mounted.some(
    (other) =>
      other !== entry && other.pending !== null && findSequence(other, event)?.complete === true,
  );
}

function listener(entry: MountedScope): (event: Event) => void {
  return (event) => {
    if (!(event instanceof KeyboardEvent)) return;
    const sequence = findSequence(entry, event);
    if (sequence && (sequence.complete || !shadowed(entry, event))) {
      event.preventDefault();
      if (sequence.complete) {
        entry.pending = null;
        completedSequences.add(event);
        sequence.handler(event, sequence.digit);
      } else {
        entry.pending = { id: sequence.binding.id, at: event.timeStamp };
      }
      return;
    }
    entry.pending = null;
    const found = find(entry, event);
    if (!found || shadowed(entry, event) || completesSequence(entry, event)) return;
    event.preventDefault();
    found.handler(event, found.digit);
  };
}

/**
 * Mounts a scope: exactly one keydown listener, on `element` when given (the scope holds only for keys inside it), else
 * on the window. Of overlapping scopes the topmost handles a key (an open dialog, then the sheet, then the lens, then the
 * shell), with one exception: the key that completes a sequence another scope waits on belongs to that sequence, so no
 * scope takes it as a single stroke (G then 1 in a sheet whose digits answer goes to the lens and answers nothing). The
 * first key of a sequence, and a key pressed while no sequence waits, follow the order of the scopes. A key a binding
 * handles has its default prevented. The help lists every binding with a handler, unless `listed` says which of them
 * act on something now.
 *
 * @param scope the scope
 * @param handlers what each binding of the scope does, by binding id
 * @param element the element the scope is bound to, for a dialog, a sheet that holds keys only on focus, a tab list
 * @param listed which of the bindings with a handler the help lists, read when the help opens
 * @returns the cleanup that removes the listener
 */
export function shortcutScope(
  scope: Scope,
  handlers: Handlers,
  element?: Element,
  listed?: Listed,
): () => void {
  const entry: MountedScope = {
    scope,
    handlers,
    element: element ?? null,
    listed: listed ?? null,
    pending: null,
  };
  const target: EventTarget = element ?? window;
  const handle = listener(entry);
  mounted.push(entry);
  target.addEventListener('keydown', handle);
  return () => {
    target.removeEventListener('keydown', handle);
    const index = mounted.indexOf(entry);
    if (index >= 0) mounted.splice(index, 1);
  };
}

/**
 * @param scope the scope
 * @param handlers what each binding of the scope does, by binding id
 * @returns an attachment that binds the scope to its element while the element is mounted
 */
export function shortcutAttachment(scope: Scope, handlers: Handlers): Attachment<Element> {
  return (element) => shortcutScope(scope, handlers, element);
}

const acts = new Map<string, HTMLElement[]>();

/** Adds an act to the acts of a binding. @returns the cleanup that removes it */
function addAct(id: string, element: HTMLElement): () => void {
  binding(id);
  const list = acts.get(id) ?? [];
  list.push(element);
  acts.set(id, list);
  return () => {
    const current = acts.get(id) ?? [];
    const index = current.indexOf(element);
    if (index >= 0) current.splice(index, 1);
    if (current.length === 0) acts.delete(id);
  };
}

/**
 * Registers the act a binding runs, so that `runAct` and a scope's handler find it, and marks it with the binding's
 * `aria-keyshortcuts`.
 *
 * @param id the id of the binding
 * @param element the act, a button or a link
 * @returns the cleanup that removes the registration
 */
export function registerAct(id: string, element: HTMLElement): () => void {
  const remove = addAct(id, element);
  const keys = ariaKeyshortcuts(id);
  if (keys) element.setAttribute('aria-keyshortcuts', keys);
  return remove;
}

/** The scopes `bindAct` mounted, one per binding, with the number of acts that hold it. */
const actScopes = new Map<string, { count: number; cleanup: () => void }>();

/**
 * Binds an act of the kit (a `Button` or a `Link` with `shortcut`) to its binding while it is mounted: the act is
 * registered, and the binding's scope is mounted once for all its acts, with a handler that runs the act registered last
 * (`runAct`), so two acts of one binding never run twice. A `focus` binding mounts no scope here: it acts only while the
 * focus is in its component, whose own scope, bound to the component's element, hands it to `runAct`. The act's
 * `aria-keyshortcuts` is the caller's to set, so that it follows the general switch (`characterKeys`).
 *
 * @param id the id of the binding
 * @param element the act
 * @returns the cleanup that removes the act and, with the last act, the scope
 */
export function bindAct(id: string, element: HTMLElement): () => void {
  const removeAct = addAct(id, element);
  const found = binding(id);
  if (found.kind === 'focus') return removeAct;
  let held = actScopes.get(id);
  if (!held) {
    const scope = shortcutScope(found.scope, {
      [id]: () => {
        runAct(id);
      },
    });
    held = { count: 0, cleanup: scope };
    actScopes.set(id, held);
  }
  held.count += 1;
  const entry = held;
  return () => {
    removeAct();
    entry.count -= 1;
    if (entry.count === 0) {
      entry.cleanup();
      actScopes.delete(id);
    }
  };
}

/**
 * @param id the id of a binding
 * @param on whether the general switch has the character and sequence bindings on
 * @returns whether the binding acts now: always for a binding the switch does not touch, else as the switch says
 */
export function bindingOn(id: string, on: boolean): boolean {
  return on || !isSwitchable(binding(id));
}

/**
 * @param id the id of a binding
 * @param translate the catalogue of the interface's language
 * @param apple whether to name the keys of an Apple platform
 * @returns the binding's keys as one text, the text of an act's tooltip: the alternatives joined by "or", the strokes of
 *   a sequence by "then" ("Ctrl+S", "G then 1–9")
 */
export function bindingText(
  id: string,
  translate: (key: string) => string,
  apple = isApplePlatform(),
): string {
  const found = binding(id);
  const join = translate(found.kind === 'sequence' ? SEQUENCE_JOIN_KEY : 'shortcut.key.or');
  return found.keys.map((stroke) => strokeText(stroke, translate, apple)).join(` ${join} `);
}

/**
 * Runs the act registered last for a binding as a click does; an act that cannot be taken now (`disabled` or
 * `aria-disabled`) only takes the focus, so its reason is read.
 *
 * @param id the id of the binding
 * @returns whether an act was found
 */
export function runAct(id: string): boolean {
  const act = (acts.get(id) ?? []).findLast((element) => element.isConnected);
  if (!act) return false;
  activate(act);
  return true;
}

/** @param act an act: run as a click does, or only focused while it cannot be taken now */
export function activate(act: HTMLElement): void {
  const unavailable =
    act.getAttribute('aria-disabled') === 'true' ||
    (act instanceof HTMLButtonElement && act.disabled);
  if (unavailable) void focusAfter(act);
  else act.click();
}

/**
 * @returns the bindings of the scopes now mounted, from the bottom scope to the top, for the help: each one with a
 *   handler that its scope lists
 */
export function activeBindings(): Binding[] {
  const present = new Set(
    mounted.flatMap((entry) =>
      Object.entries(handlersOf(entry))
        .filter(([id, handler]) => handler && (entry.listed?.(id) ?? true))
        .map(([id]) => `${entry.scope}:${id}`),
    ),
  );
  return BINDINGS.filter((candidate) => present.has(`${candidate.scope}:${candidate.id}`));
}

/** @returns the number of scopes now mounted, one keydown listener each */
export function mountedScopeCount(): number {
  return mounted.length;
}
