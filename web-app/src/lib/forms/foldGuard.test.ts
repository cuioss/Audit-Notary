import { cleanup, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { JsonSchema } from './schema';
import SchemaForm from './SchemaForm.svelte';
import { useMessages } from './testkit';

/** The pointers a field asked the form context for the problems of, over every context a test renders. */
const asked = vi.hoisted(() => [] as string[]);

// The context a form provides is wrapped, not replaced: every call of `problemsWithin` is recorded and goes on to the form.
vi.mock('./context', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./context')>();
  return {
    ...actual,
    provideForm(context: import('./context').FormContext): void {
      actual.provideForm(
        new Proxy(context, {
          get(target, key) {
            if (key === 'problemsWithin' && target.problemsWithin) {
              return (pointer: string): string => {
                asked.push(pointer);
                return target.problemsWithin!(pointer);
              };
            }
            return Reflect.get(target, key, target);
          },
        }),
      );
    },
  };
});

const schema: JsonSchema = {
  type: 'object',
  properties: {
    alpha: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        deep: { type: 'object', properties: { inner: { type: 'string' } } },
      },
    },
    beta: { type: 'object', properties: { other: { type: 'string' } } },
    rows: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' } } } },
    plain: { type: 'string' },
  },
};

beforeEach(() => {
  asked.length = 0;
  useMessages('en');
});

afterEach(cleanup);

describe('SchemaField: the problems of a field are asked only where a form folds', () => {
  it('asks the form for no problems when the form folds nothing', () => {
    render(SchemaForm, { schema, category: 'x', kind: 'y', value: {} });
    expect(document.querySelectorAll('[data-pointer]').length).toBeGreaterThan(4);
    expect(asked).toEqual([]);
  });

  it('asks only for the sections that fold when the form folds its sections', () => {
    render(SchemaForm, { schema, category: 'x', kind: 'y', value: {}, foldSections: true });
    // The control: a folded section asks, so that the test above is no vacuous one.
    expect(new Set(asked)).toEqual(new Set(['/alpha', '/beta']));
  });
});
