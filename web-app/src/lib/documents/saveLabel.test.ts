import { describe, expect, it } from 'vitest';
import { formatTime } from '../format';
import { translate } from '../i18n';
import { DocumentController } from './controller.svelte';
import { saveLabel } from './saveLabel';

const t = translate;

/** A present for the labels that do not depend on it. */
const NOW = new Date('2026-11-26T15:00:00Z');

/** A controller in a given state of the margin. */
function controllerIn(
  state: DocumentController['saveState'],
  change?: (c: DocumentController) => void,
) {
  const controller = new DocumentController({ repository: 'test-notes' });
  controller.saveState = state;
  change?.(controller);
  return controller;
}

describe('the sentence of the save state', () => {
  it.each([
    ['changed', 'save.changed'],
    ['drafting', 'save.drafting'],
    ['saving', 'save.saving'],
    ['failed', 'save.failed'],
    ['clean', 'save.clean'],
  ] as const)('says %s with the key %s', (state, key) => {
    expect(saveLabel(controllerIn(state), t, 'en', null, NOW)).toBe(t(key));
  });

  it('names the time of a draft and of a save of today, in the language asked', () => {
    const at = new Date('2026-11-26T09:45:00Z');
    const draft = controllerIn('draft', (c) => (c.stampAt = at));
    const saved = controllerIn('saved', (c) => (c.stampAt = at));
    expect(saveLabel(draft, t, 'en', null, NOW)).toBe(t('save.draft', { time: '10:45 AM' }));
    expect(saveLabel(saved, t, 'en', null, NOW)).toBe(t('save.saved', { time: '10:45 AM' }));
    expect(saveLabel(saved, t, 'de', null, NOW)).toBe(t('save.saved', { time: '10:45' }));
    expect(saveLabel(saved, t, 'de', null, NOW)).not.toBe(saveLabel(saved, t, 'en', null, NOW));
  });

  it('names the date with the time of a draft and of a save of an earlier day', () => {
    const later = new Date('2026-11-27T08:00:00Z');
    const at = new Date('2026-11-26T09:45:00Z');
    const draft = controllerIn('draft', (c) => (c.stampAt = at));
    const saved = controllerIn('saved', (c) => (c.stampAt = at));
    expect(saveLabel(draft, t, 'en', null, later)).toBe(
      t('save.draft', { time: 'Nov 26, 2026, 10:45 AM' }),
    );
    expect(saveLabel(saved, t, 'de', null, later)).toBe(
      t('save.saved', { time: '26.11.2026, 10:45' }),
    );
  });

  it('reads the same stamp as time only on the day of the save and with the date after midnight', () => {
    const saved = controllerIn('saved', (c) => (c.stampAt = new Date('2026-11-26T22:30:00Z')));
    // 22:30Z is 23:30 on 26 November in the test zone Europe/Berlin.
    const sameDay = new Date('2026-11-26T22:55:00Z');
    const afterMidnight = new Date('2026-11-26T23:05:00Z');
    expect(saveLabel(saved, t, 'en', null, sameDay)).toBe(t('save.saved', { time: '11:30 PM' }));
    expect(saveLabel(saved, t, 'en', null, afterMidnight)).toBe(
      t('save.saved', { time: 'Nov 26, 2026, 11:30 PM' }),
    );
  });

  it('uses the time of the present when none is known', () => {
    const now = new Date('2026-11-26T14:20:00Z');
    expect(saveLabel(controllerIn('draft'), t, 'en', null, now)).toBe(
      t('save.draft', { time: formatTime(now, 'en') }),
    );
    expect(saveLabel(controllerIn('saved'), t, 'de', null, now)).toBe(
      t('save.saved', { time: formatTime(now, 'de') }),
    );
  });

  it('counts the conflicts still to decide', () => {
    const controller = controllerIn('conflict', (c) => {
      const field = (pointer: string) => ({
        pointer,
        own: 1,
        other: 2,
        by: { pseudonym: 'p', name: 'N' },
      });
      c.conflicts = { '/a': field('/a'), '/b': field('/b') };
    });
    const asked: [string, Record<string, string | number> | undefined][] = [];
    const spy = (key: string, params?: Record<string, string | number>) => {
      asked.push([key, params]);
      return key;
    };
    expect(saveLabel(controller, spy, 'en', null, NOW)).toBe('save.conflict');
    expect(asked).toEqual([['save.conflict', { count: 2 }]]);
    expect(saveLabel(controllerIn('conflict'), t, 'en', null, NOW)).toContain(
      'Decide, then save again.',
    );
  });

  it('tells a refused draft from a draft that could not be kept', () => {
    const refused = controllerIn('failed', (c) => (c.draftRefused = true));
    expect(saveLabel(refused, t, 'en', null, NOW)).toBe(t('save.invalid'));
  });

  it('names a read-only sheet in the words of its document type, and only while nothing was changed', () => {
    expect(saveLabel(controllerIn('clean'), t, 'en', 'Read only.', NOW)).toBe('Read only.');
    expect(saveLabel(controllerIn('changed'), t, 'en', 'Read only.', NOW)).toBe(t('save.changed'));
  });
});
