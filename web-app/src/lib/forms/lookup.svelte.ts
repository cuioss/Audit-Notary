/**
 * A reactive reading of what a component asks the server for (a catalog, a person, a reference): `idle` while there is
 * nothing to ask, `loading` while the answer is on its way, then the answer. An answer that a later question has
 * overtaken is dropped.
 */
import type { Lookup } from './services';

/** The state of a reading. */
export type LookupState<T> = Lookup<T> | { state: 'loading' } | { state: 'idle' };

/**
 * @param load starts the reading; read reactive values inside it, and return `null` when there is nothing to ask
 * @returns the state, which follows the reactive values `load` reads
 */
export function useLookup<T>(load: () => Promise<Lookup<T>> | null): {
  readonly current: LookupState<T>;
} {
  let current = $state<LookupState<T>>({ state: 'idle' });
  $effect(() => {
    const pending = load();
    if (pending === null) {
      current = { state: 'idle' };
      return;
    }
    let live = true;
    current = { state: 'loading' };
    void pending.then((answer) => {
      if (live) current = answer;
    });
    return () => {
      live = false;
    };
  });
  return {
    get current() {
      return current;
    },
  };
}
