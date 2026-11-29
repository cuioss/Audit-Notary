/**
 * The edit that waits for the confirmation of the person's identity (UC-OPS-6; PROVISIONAL, as `StepUpHandler`: to be replaced
 * by the pending action of Token Sheriff, SESSION-8). The identity provider keeps nothing of the page, so an edit that was typed
 * is kept in this tab's storage while the app leaves for the confirmation and taken back on the return, if the configuration
 * is still the one it was typed on and the person who comes back is the one who typed it.
 */
import type { JsonObject, Session } from '../api/types';

/**
 * The key under which the edit is kept (PROVISIONAL: to be replaced by the pending action of Token Sheriff
 * `token-sheriff-session`, SESSION-8, ADR-0004).
 */
export const PENDING_KEY = 'audit_notary_configuration_pending';

/** An edit that waits. */
interface Pending {
  /** The commit the edit was typed on; the empty text for an installation without a commit. */
  head: string;
  /** The person who typed it: their pseudonym. */
  person: string;
  /** What was typed. */
  value: JsonObject;
}

/**
 * Keeps an edit while the app leaves for the confirmation of the identity.
 *
 * @param head the commit the edit was typed on, `null` for none
 * @param value what was typed
 * @param person who typed it, as {@link personOf} names them; the empty text is no one, and nothing is kept for no one
 * @returns whether the edit is kept: a storage that refuses leaves the person to type it again after the return
 */
export function rememberEdit(head: string | null, value: JsonObject, person: string): boolean {
  // Fails closed: an edit that cannot be bound to a person is kept for no one.
  if (person === '') return false;
  try {
    const pending: Pending = { head: head ?? '', person, value };
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    return true;
  } catch {
    return false;
  }
}

/** What taking the kept edit back found. */
export type Taken = { kind: 'none' } | { kind: 'restored'; value: JsonObject } | { kind: 'stale' };

/**
 * Takes the kept edit back, once: the note is used up.
 *
 * @param head the commit the configuration stands on now, `null` for none
 * @param person who is signed in now, as {@link personOf} names them
 * @returns nothing, the edit when it was typed on the commit that is the head now by the person who is signed in, or that an
 * edit was kept but the configuration moved since; the edit of another person is never given back
 */
export function takeEdit(head: string | null, person: string): Taken {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    window.sessionStorage.removeItem(PENDING_KEY);
    if (raw === null) return { kind: 'none' };
    const pending = JSON.parse(raw) as Partial<Pending>;
    if (
      typeof pending.head !== 'string' ||
      typeof pending.person !== 'string' ||
      pending.value === null ||
      typeof pending.value !== 'object' ||
      Array.isArray(pending.value)
    ) {
      return { kind: 'none' };
    }
    // What another person typed is not this person's to save: the note is used up and nothing is told of it. A person who
    // cannot be named (no pseudonym) is no one: a name is not an identity, two people may share one.
    if (person === '' || pending.person !== person) return { kind: 'none' };
    return pending.head === (head ?? '')
      ? { kind: 'restored', value: pending.value }
      : { kind: 'stale' };
  } catch {
    return { kind: 'none' };
  }
}

/**
 * @param session the session of the person who is signed in
 * @returns who they are for the note: their pseudonym; the empty text for a session without one or without a session, which no
 * note is kept for and none is given back to (a name is no identity: two people may share one)
 */
export function personOf(session: Session | null): string {
  return session?.user.pseudonym ?? '';
}
