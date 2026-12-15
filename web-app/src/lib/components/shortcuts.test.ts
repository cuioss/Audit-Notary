import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { get } from 'svelte/store';
import {
  activeBindings,
  ariaKeyshortcuts,
  BINDINGS,
  binding,
  CHARACTER_KEYS_KEY,
  characterKeys,
  declareBinding,
  isApplePlatform,
  isTextField,
  matchStroke,
  mountedScopeCount,
  registerAct,
  reloadCharacterKeys,
  RESERVED_COMBINATIONS,
  runAct,
  SEQUENCE_TIMEOUT_MS,
  setCharacterKeys,
  shortcutAttachment,
  shortcutScope,
  strokeParts,
} from './shortcuts';

/** @returns a keydown that bubbles from the target, cancelable as a real one is */
function press(target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  return event;
}

const cleanups: (() => void)[] = [];

function mount(...args: Parameters<typeof shortcutScope>): void {
  cleanups.push(shortcutScope(...args));
}

beforeEach(() => {
  localStorage.removeItem(CHARACTER_KEYS_KEY);
  reloadCharacterKeys();
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('the registry', () => {
  it('declares every binding of the keyboard table with its scope, its keys and a label key', () => {
    const ids = BINDINGS.map((entry) => entry.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'search',
        'help',
        'go-to-lens',
        'create',
        'save',
        'answer',
        'question-next',
        'question-previous',
        'practice-next',
        'practice-previous',
        'tab-next',
        'tab-previous',
        'tab-first',
        'tab-last',
        'dialog-save',
      ]),
    );
    for (const entry of BINDINGS) {
      expect(entry.labelKey).toMatch(/^shortcut\./);
      expect(entry.keys.length).toBeGreaterThan(0);
    }
    expect(binding('create').scope).toBe('lens');
    expect(binding('dialog-save').scope).toBe('dialog');
  });

  it('takes no reserved combination', () => {
    for (const entry of BINDINGS) {
      for (const keys of (ariaKeyshortcuts(entry.id) ?? '').split(' ').filter(Boolean)) {
        expect(RESERVED_COMBINATIONS.has(keys), `${entry.id}: ${keys}`).toBe(false);
      }
    }
  });

  it('refuses a binding on a reserved combination at its declaration', () => {
    expect(() =>
      declareBinding({
        id: 'new-tab',
        scope: 'global',
        kind: 'modified',
        labelKey: 'shortcut.search',
        keys: [{ key: 't', mod: true }],
      }),
    ).toThrow(/Meta\+T|Control\+T/);
    expect(() =>
      declareBinding({
        id: 'quit',
        scope: 'global',
        kind: 'modified',
        labelKey: 'shortcut.search',
        keys: [{ key: 'q', mod: true }],
      }),
    ).toThrow(/Meta\+Q/);
  });

  it('refuses a binding declared as modified that has no modifier', () => {
    expect(() =>
      declareBinding({
        id: 'plain',
        scope: 'global',
        kind: 'modified',
        labelKey: 'shortcut.search',
        keys: [{ key: 'x' }],
      }),
    ).toThrow(/no modifier/);
  });

  it('writes aria-keyshortcuts in the notation of WAI-ARIA 1.2', () => {
    expect(ariaKeyshortcuts('save')).toBe('Meta+S Control+S');
    expect(ariaKeyshortcuts('search')).toBe('Meta+K Control+K');
    expect(ariaKeyshortcuts('help')).toBe('?');
    expect(ariaKeyshortcuts('practice-next')).toBe('Shift+J');
    expect(ariaKeyshortcuts('answer')).toBe('1 2 3 4');
    expect(ariaKeyshortcuts('tab-next')).toBe('ArrowRight ArrowDown');
    expect(ariaKeyshortcuts('go-to-lens')).toBeNull();
  });

  it('names Cmd on an Apple platform and Ctrl elsewhere', () => {
    const save = binding('save').keys[0];
    expect(strokeParts(save, true)).toEqual([{ labelKey: 'shortcut.key.cmd' }, { text: 'S' }]);
    expect(strokeParts(save, false)).toEqual([{ labelKey: 'shortcut.key.ctrl' }, { text: 'S' }]);
    expect(strokeParts(binding('practice-next').keys[0], false)).toEqual([
      { labelKey: 'shortcut.key.shift' },
      { text: 'J' },
    ]);
    expect(strokeParts(binding('tab-first').keys[0])).toEqual([{ labelKey: 'shortcut.key.home' }]);
    expect(strokeParts(binding('go-to-lens').keys[1])).toEqual([{ text: '1–9' }]);
  });

  it('reads the platform from the browser', () => {
    vi.stubGlobal('navigator', { platform: 'MacIntel' });
    expect(isApplePlatform()).toBe(true);
    expect(strokeParts(binding('search').keys[0])[0]).toEqual({ labelKey: 'shortcut.key.cmd' });
    vi.stubGlobal('navigator', { platform: 'Win32' });
    expect(isApplePlatform()).toBe(false);
    expect(strokeParts(binding('search').keys[0])[0]).toEqual({ labelKey: 'shortcut.key.ctrl' });
    vi.unstubAllGlobals();
  });

  it('throws for an unknown binding', () => {
    expect(() => binding('nothing')).toThrow();
  });
});

describe('matching a key', () => {
  const save = { key: 's', mod: true };

  it('takes Cmd or Ctrl for the modifier, and no other modifier', () => {
    expect(matchStroke(new KeyboardEvent('keydown', { key: 's', metaKey: true }), save)).toBe(true);
    expect(matchStroke(new KeyboardEvent('keydown', { key: 'S', ctrlKey: true }), save)).toBe(true);
    expect(matchStroke(new KeyboardEvent('keydown', { key: 's' }), save)).toBe(false);
    expect(
      matchStroke(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, altKey: true }), save),
    ).toBe(false);
    expect(
      matchStroke(new KeyboardEvent('keydown', { key: 'S', ctrlKey: true, shiftKey: true }), save),
    ).toBe(false);
  });

  it('falls back to the physical key with a modifier on a non-Latin layout', () => {
    // A Russian layout gives the Cyrillic letter on the S key.
    const cyrillic = new KeyboardEvent('keydown', { key: 'ы', code: 'KeyS', ctrlKey: true });
    expect(matchStroke(cyrillic, save)).toBe(true);
    // Without a modifier the letter typed counts, never the physical key.
    expect(matchStroke(new KeyboardEvent('keydown', { key: 'т', code: 'KeyN' }), { key: 'n' })).toBe(
      false,
    );
    // On a Latin layout that moves the letters (AZERTY) the printed letter counts, not the place.
    expect(
      matchStroke(new KeyboardEvent('keydown', { key: 'q', code: 'KeyA', ctrlKey: true }), {
        key: 'a',
        mod: true,
      }),
    ).toBe(false);
  });

  it('hands over the digit of a digit range', () => {
    const answer = binding('answer').keys[0];
    expect(matchStroke(new KeyboardEvent('keydown', { key: '3' }), answer)).toBe(3);
    expect(matchStroke(new KeyboardEvent('keydown', { key: '5' }), answer)).toBe(false);
  });

  it('knows a text field', () => {
    const text = Object.assign(document.createElement('input'), { type: 'text' });
    const radio = Object.assign(document.createElement('input'), { type: 'radio' });
    const editable = document.createElement('div');
    editable.setAttribute('contenteditable', 'true');
    const inside = document.createElement('span');
    editable.append(inside);
    expect(isTextField(text)).toBe(true);
    expect(isTextField(document.createElement('textarea'))).toBe(true);
    expect(isTextField(document.createElement('select'))).toBe(true);
    expect(isTextField(inside)).toBe(true);
    expect(isTextField(radio)).toBe(false);
    expect(isTextField(document.createElement('button'))).toBe(false);
    expect(isTextField(null)).toBe(false);
  });
});

describe('a scope', () => {
  it('adds exactly one listener when it is mounted and removes it when it goes', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const before = mountedScopeCount();
    const cleanup = shortcutScope('global', { help: () => {} });
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    expect(mountedScopeCount()).toBe(before + 1);
    cleanup();
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    expect(mountedScopeCount()).toBe(before);
    add.mockRestore();
    remove.mockRestore();
  });

  it('runs a binding and keeps the browser from its own default for the key', () => {
    const search = vi.fn();
    mount('global', { search });
    const event = press(document.body, 'k', { ctrlKey: true });
    expect(search).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    expect(press(document.body, 'x', { ctrlKey: true }).defaultPrevented).toBe(false);
  });

  it('lets the topmost scope act: a dialog shadows the sheet, the sheet the shell', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    const field = document.createElement('button');
    dialog.append(field);
    document.body.append(dialog);
    const pageSave = vi.fn();
    const sheetSave = vi.fn();
    const dialogSave = vi.fn();
    mount('global', { 'page-save': pageSave });
    mount('sheet', { save: sheetSave });
    mount('dialog', { 'dialog-save': dialogSave }, dialog);

    press(field, 's', { metaKey: true });
    expect(dialogSave).toHaveBeenCalledTimes(1);
    expect(sheetSave).not.toHaveBeenCalled();
    expect(pageSave).not.toHaveBeenCalled();

    press(document.body, 's', { metaKey: true });
    expect(sheetSave).toHaveBeenCalledTimes(1);
    expect(pageSave).not.toHaveBeenCalled();
  });

  it('acts in a dialog only for its own dialog, not for one stacked inside it', () => {
    const outer = document.createElement('dialog');
    const inner = document.createElement('dialog');
    outer.setAttribute('open', '');
    inner.setAttribute('open', '');
    const button = document.createElement('button');
    inner.append(button);
    outer.append(inner);
    document.body.append(outer);
    const outerSave = vi.fn();
    const innerSave = vi.fn();
    mount('dialog', { 'dialog-save': outerSave }, outer);
    mount('dialog', { 'dialog-save': innerSave }, inner);
    press(button, 's', { ctrlKey: true });
    expect(innerSave).toHaveBeenCalledTimes(1);
    expect(outerSave).not.toHaveBeenCalled();
  });

  it('fires no character key while the focus is in a text field, and a modified one all the same', () => {
    const help = vi.fn();
    const search = vi.fn();
    mount('global', { help, search });
    const field = Object.assign(document.createElement('input'), { type: 'text' });
    document.body.append(field);
    const typed = press(field, '?', { shiftKey: true });
    expect(help).not.toHaveBeenCalled();
    expect(typed.defaultPrevented).toBe(false);
    press(field, 'k', { metaKey: true });
    expect(search).toHaveBeenCalledTimes(1);
    press(document.body, '?', { shiftKey: true });
    expect(help).toHaveBeenCalledTimes(1);
  });

  it('fires no character key of the shell inside an open dialog', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    const button = document.createElement('button');
    dialog.append(button);
    document.body.append(dialog);
    const help = vi.fn();
    mount('global', { help });
    press(button, '?');
    expect(help).not.toHaveBeenCalled();
  });

  it('ignores a key while an input method composes', () => {
    const search = vi.fn();
    mount('global', { search });
    press(document.body, 'k', { ctrlKey: true, isComposing: true });
    expect(search).not.toHaveBeenCalled();
  });

  it('holds a scope bound to an element only for keys inside it', () => {
    const list = document.createElement('div');
    const tab = document.createElement('button');
    list.append(tab);
    const outside = document.createElement('button');
    document.body.append(list, outside);
    const next = vi.fn();
    cleanups.push(shortcutAttachment('sheet', { 'tab-next': next })(list) as () => void);
    press(outside, 'ArrowRight');
    expect(next).not.toHaveBeenCalled();
    press(tab, 'ArrowRight');
    press(tab, 'ArrowDown');
    expect(next).toHaveBeenCalledTimes(2);
  });

  it('hands the digit of a digit binding to its handler', () => {
    const answer = vi.fn();
    mount('sheet', { answer });
    press(document.body, '2');
    expect(answer).toHaveBeenCalledWith(expect.any(KeyboardEvent), 2);
  });

  it('reads handlers from a getter when a key is pressed', () => {
    const current: { create?: () => void } = {};
    mount('lens', () => ({ create: current.create }));
    press(document.body, 'n');
    const create = vi.fn();
    current.create = create;
    press(document.body, 'n');
    expect(create).toHaveBeenCalledTimes(1);
  });
});

describe('a sequence', () => {
  it('goes to a lens with g then the digit of its place', () => {
    const go = vi.fn();
    mount('global', { 'go-to-lens': go });
    press(document.body, 'g', {});
    press(document.body, '3', {});
    expect(go).toHaveBeenCalledWith(expect.any(KeyboardEvent), 3);
  });

  it('does nothing for the digit alone, nor after the wait has passed', () => {
    const go = vi.fn();
    mount('global', { 'go-to-lens': go });
    press(document.body, '3');
    expect(go).not.toHaveBeenCalled();
    const lead = new KeyboardEvent('keydown', { key: 'g', bubbles: true, cancelable: true });
    document.body.dispatchEvent(lead);
    const late = new KeyboardEvent('keydown', { key: '3', bubbles: true, cancelable: true });
    Object.defineProperty(late, 'timeStamp', { value: lead.timeStamp + SEQUENCE_TIMEOUT_MS + 1 });
    document.body.dispatchEvent(late);
    expect(go).not.toHaveBeenCalled();
  });

  it('ends when another key comes between', () => {
    const go = vi.fn();
    mount('global', { 'go-to-lens': go });
    press(document.body, 'g');
    press(document.body, 'x');
    press(document.body, '1');
    expect(go).not.toHaveBeenCalled();
  });
});

describe('a sequence over a sheet whose digits answer', () => {
  /** @returns a control inside a sheet bound to the sheet scope, with `answer`, under the global `go-to-lens` */
  function practiceSheet(go: () => void, answer: () => void): HTMLElement {
    const sheet = document.createElement('div');
    const control = document.createElement('button');
    sheet.append(control);
    document.body.append(sheet);
    mount('global', { 'go-to-lens': go });
    mount('sheet', { answer }, sheet);
    return control;
  }

  it('goes to the lens with g then 1 from inside the sheet and answers nothing', () => {
    const go = vi.fn();
    const answer = vi.fn();
    const control = practiceSheet(go, answer);
    press(control, 'g');
    const digit = press(control, '1');
    expect(go).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent), 1);
    expect(answer).not.toHaveBeenCalled();
    expect(digit.defaultPrevented).toBe(true);
  });

  it('answers with a digit pressed alone inside the sheet', () => {
    const go = vi.fn();
    const answer = vi.fn();
    const control = practiceSheet(go, answer);
    press(control, '1');
    expect(answer).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent), 1);
    expect(go).not.toHaveBeenCalled();
  });

  it('goes to the lens with g then 5 from inside the sheet', () => {
    const go = vi.fn();
    const answer = vi.fn();
    const control = practiceSheet(go, answer);
    press(control, 'g');
    press(control, '5');
    expect(go).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent), 5);
    expect(answer).not.toHaveBeenCalled();
  });

  it('answers a digit once the wait after g has passed', () => {
    const go = vi.fn();
    const answer = vi.fn();
    const control = practiceSheet(go, answer);
    const lead = press(control, 'g');
    const late = new KeyboardEvent('keydown', { key: '2', bubbles: true, cancelable: true });
    Object.defineProperty(late, 'timeStamp', { value: lead.timeStamp + SEQUENCE_TIMEOUT_MS + 1 });
    control.dispatchEvent(late);
    expect(answer).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent), 2);
    expect(go).not.toHaveBeenCalled();
  });

  it('runs the sequence alone when the sequence sees the completing key first', () => {
    const go = vi.fn();
    const answer = vi.fn();
    mount('global', { 'go-to-lens': go });
    mount('sheet', { answer });
    press(document.body, 'g');
    press(document.body, '1');
    expect(go).toHaveBeenCalledExactlyOnceWith(expect.any(KeyboardEvent), 1);
    expect(answer).not.toHaveBeenCalled();
  });
});

describe('the switch of the character keys (WCAG 2.1 SC 2.1.4)', () => {
  it('silences the character and sequence bindings and leaves the modified and focus ones', () => {
    const help = vi.fn();
    const go = vi.fn();
    const search = vi.fn();
    const answer = vi.fn();
    mount('global', { help, 'go-to-lens': go, search });
    mount('sheet', { answer });
    setCharacterKeys(false);
    expect(get(characterKeys)).toBe(false);
    expect(localStorage.getItem(CHARACTER_KEYS_KEY)).toBe('off');
    press(document.body, '?');
    press(document.body, 'g');
    // 9 lies outside the answers of the sheet, so only the sequence could take it.
    press(document.body, '9');
    expect(help).not.toHaveBeenCalled();
    expect(go).not.toHaveBeenCalled();
    press(document.body, 'k', { ctrlKey: true });
    expect(search).toHaveBeenCalledTimes(1);
    press(document.body, '3');
    expect(answer).toHaveBeenCalledTimes(1);
    setCharacterKeys(true);
    press(document.body, '?');
    expect(help).toHaveBeenCalledTimes(1);
  });

  it('reads the stored setting', () => {
    localStorage.setItem(CHARACTER_KEYS_KEY, 'off');
    reloadCharacterKeys();
    expect(get(characterKeys)).toBe(false);
  });
});

describe('an act registered for a binding', () => {
  it('carries aria-keyshortcuts and runs as a click does', () => {
    const button = document.createElement('button');
    const click = vi.fn();
    button.addEventListener('click', click);
    document.body.append(button);
    cleanups.push(registerAct('save', button));
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Meta+S Control+S');
    expect(runAct('save')).toBe(true);
    expect(click).toHaveBeenCalledTimes(1);
  });

  it('only takes the focus while it cannot be taken now', async () => {
    const button = document.createElement('button');
    button.setAttribute('aria-disabled', 'true');
    const click = vi.fn();
    button.addEventListener('click', click);
    document.body.append(button);
    cleanups.push(registerAct('save', button));
    runAct('save');
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(click).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button);
  });

  it('is found no more once it is gone', () => {
    const button = document.createElement('button');
    document.body.append(button);
    const cleanup = registerAct('create', button);
    cleanup();
    expect(runAct('create')).toBe(false);
  });
});

describe('the bindings of the current place', () => {
  it('lists the bindings of the mounted scopes that have a handler', () => {
    mount('global', { search: () => {}, help: () => {} });
    mount('lens', { create: () => {} });
    expect(activeBindings().map((entry) => entry.id)).toEqual(['search', 'help', 'create']);
  });

  it('leaves out a binding its scope does not list now, and lists it once the scope does', () => {
    let hasAct = false;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    document.body.append(dialog);
    mount('global', { search: () => {} });
    mount('dialog', { 'dialog-save': () => {} }, dialog, () => hasAct);
    expect(activeBindings().map((entry) => entry.id)).toEqual(['search']);
    hasAct = true;
    expect(activeBindings().map((entry) => entry.id)).toEqual(['search', 'dialog-save']);
  });

  it('still handles a key it does not list: the default of the key is prevented', () => {
    const save = vi.fn();
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    const field = document.createElement('input');
    dialog.append(field);
    document.body.append(dialog);
    mount('dialog', { 'dialog-save': save }, dialog, () => false);
    expect(activeBindings()).toEqual([]);
    const event = press(field, 's', { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
  });
});
