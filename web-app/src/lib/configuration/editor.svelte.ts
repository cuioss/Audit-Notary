/**
 * The state of the configuration editor (UC-OPS-1, UC-OPS-6; rest-api.adoc, Reading the Configuration, Saving the
 * Configuration): the configuration as read, the value the person edits, and what the last save came to.
 *
 * The configuration has no draft: what is typed lives in the page until it is saved, and the whole value is saved as one
 * commit that names the head it was typed on (decided provisionally, point 116). The validation comes before the
 * confirmation of the identity, so the request is sent without asking and the step-up handler opens its dialog only when the
 * server asks for it. A save that was overtaken keeps what the person typed and carries it over to the newer state, section
 * by section, so that saving it does not undo the other change.
 */
import { apiClient, type ApiClient } from '../api/client';
import { errorMessageKey, isApiError, readFailureKey, type FieldError } from '../api/errors';
import type {
  ConfigurationHead,
  ConfigurationRead,
  ConfigurationSaved,
  ConfigurationViolation,
  JsonObject,
} from '../api/types';
import { jsonEqual } from '../forms/schema';
import type { StepUpHandler } from '../stepup/stepUp';
import { carryOver, headNeedsRepair, headOf } from './model';
import { takeEdit } from './pending';

/** What a save that did not write anything tells. */
export type Refusal =
  | { kind: 'overtaken'; head: ConfigurationHead | null; replaced: string[]; typed: boolean }
  | { kind: 'no-changes' }
  | { kind: 'git' }
  | { kind: 'other'; key: string };

/** What was found of an edit that waited for the confirmation of the identity. */
export type Waited = 'restored' | 'stale' | null;

/** The editor of the configuration. */
export class ConfigurationEditor {
  // The answers of the server are replaced whole and never changed in place, so they are raw state; only the value the
  // form edits in place is deep state.
  /** The configuration as it was read; `null` until it is. */
  read = $state.raw<ConfigurationRead | null>(null);
  /** The value the form edits. */
  value = $state<JsonObject>({});
  /** What the installation has in force, as far as this page knows: what the form is compared with. */
  baseline = $state.raw<JsonObject>({});
  /** Whether the person typed something the installation does not have in force. */
  dirty = $derived(!jsonEqual(this.value, this.baseline));
  /** The violations of the last save, in words; `null` while there is none. */
  errors = $state<FieldError[] | null>(null);
  /** The value the violations belong to: their pointers are into it. */
  sent = $state<JsonObject>({});
  /** What the last save that wrote nothing tells; `null` for none. */
  refusal = $state<Refusal | null>(null);
  /** The last save that was made. */
  saved = $state.raw<ConfigurationSaved | null>(null);
  /** Whether a save is under way. */
  working = $state(false);
  /** Whether the configuration could not be read: the catalogue key of the reason; `null` while it can. */
  failure = $state<string | null>(null);
  /** Whether the person has no right to read the configuration. */
  forbidden = $state(false);
  /** What was found of an edit that waited for the confirmation of the identity. */
  waited = $state<Waited>(null);
  /** Whether the typed edit is kept in this tab for the return from the confirmation of the identity. */
  kept = $state(false);
  private gone = false;
  private ownCommit: string | null = null;
  /** The number of the latest reread: the answer of an older one is dropped, whatever the order the answers come in. */
  private rereadGeneration = 0;
  /**
   * The commit of the own last save, until the configuration is read again: a save whose follow-up read failed still stands on
   * it, so the next save names it and is not refused as overtaken by the person's own change.
   */
  private savedHead = $state<string | null>(null);

  /**
   * @param word words a violation: the places and the ids it names in the words of the person
   * @param client the client
   * @param person who is signed in, their pseudonym: an edit that waited is given back to its author only
   */
  constructor(
    private readonly word: (violation: ConfigurationViolation, value: JsonObject) => FieldError,
    private readonly client: ApiClient = apiClient,
    private readonly person: () => string = () => '',
  ) {}

  /** @returns whether the head is not in force, so that saving the form as it is repairs it */
  get repairs(): boolean {
    return this.read !== null && this.read.state !== 'EMPTY' && headNeedsRepair(this.read);
  }

  /** @returns whether the person typed something that is kept nowhere: leaving the page would lose it */
  get unkept(): boolean {
    return this.dirty && !this.kept;
  }

  /** @returns whether there is something to save */
  get savable(): boolean {
    return this.dirty || this.repairs;
  }

  /** @returns the commit a save is made on top of */
  get head(): string | null {
    if (this.savedHead !== null) return this.savedHead;
    return this.read ? headOf(this.read) : null;
  }

  /**
   * @param value any value
   * @returns a copy that shares nothing with it
   */
  private static copy(value: JsonObject): JsonObject {
    return JSON.parse(JSON.stringify(value)) as JsonObject;
  }

  /**
   * Takes a configuration that was read as what the installation has in force: the form shows it.
   *
   * @param next the configuration
   */
  private adopt(next: ConfigurationRead): void {
    this.read = next;
    this.savedHead = null;
    this.baseline = ConfigurationEditor.copy(next.value);
    this.value = ConfigurationEditor.copy(next.value);
    this.errors = null;
  }

  /**
   * Reads the configuration for the first time in this visit. An edit that waited for the confirmation of the person's
   * identity is taken back when the configuration is still the one it was typed on.
   */
  async open(): Promise<void> {
    try {
      const next = await this.client.getConfiguration();
      if (this.gone) return;
      this.adopt(next);
      this.failure = null;
      const taken = takeEdit(headOf(next), this.person());
      if (taken.kind === 'restored') {
        this.value = ConfigurationEditor.copy(taken.value);
        this.waited = 'restored';
      } else if (taken.kind === 'stale') {
        this.waited = 'stale';
      }
    } catch (error) {
      if (this.gone) return;
      if (isApiError(error) && error.outcome === 'FORBIDDEN') this.forbidden = true;
      else this.failure = readFailureKey(error, 'page');
    }
  }

  /**
   * Reads the configuration again after another change took effect (or after a save that was overtaken) and shows it: what the
   * person typed stays, section by section where they changed it, and the rest is the newer state's.
   *
   * @returns what the newer state took the place of in the person's edit: the sections both changed
   */
  async reread(): Promise<string[] | null> {
    const generation = ++this.rereadGeneration;
    try {
      const next = await this.client.getConfiguration();
      // A newer reread has started: its answer is the later state, whichever answer comes back last.
      if (this.gone || generation !== this.rereadGeneration) return null;
      if (!this.dirty) {
        this.adopt(next);
        return [];
      }
      const carried = carryOver(this.value, this.baseline, next.value);
      this.read = next;
      this.savedHead = null;
      this.baseline = ConfigurationEditor.copy(next.value);
      this.value = carried.value;
      this.errors = null;
      return carried.replaced;
    } catch {
      // The page keeps what it has: the save that follows names the head it was typed on and is refused if that moved.
      return null;
    }
  }

  /**
   * Reads the configuration after the event stream named a commit of another person; the own save is not told twice.
   *
   * @param commit the commit that took effect
   * @returns what a person who has typed is told, or `null` for nothing to tell
   */
  async followed(commit: string): Promise<Refusal | null> {
    // A server tells the commit when it is made, which is before it answers the save: while the save is under way the event is
    // the save's own, and the answer says whether it was overtaken. The page reads the configuration again when it is saved.
    if (this.working || commit === this.ownCommit || commit === this.head) return null;
    const typed = this.dirty;
    const replaced = await this.reread();
    if (replaced === null) return null;
    this.refusal = { kind: 'overtaken', head: this.read?.head ?? null, replaced, typed };
    return this.refusal;
  }

  /**
   * Saves the whole value; the validation precedes the confirmation of the identity.
   *
   * @param stepUp the step-up handler of the page
   * @returns whether the configuration was saved
   */
  async save(stepUp: StepUpHandler): Promise<boolean> {
    if (this.working || !this.read || !this.savable) return false;
    this.working = true;
    this.errors = null;
    this.refusal = null;
    this.waited = null;
    this.kept = false;
    const head = this.head;
    const sent = ConfigurationEditor.copy(this.value);
    try {
      const result = await stepUp.run((password) =>
        this.client.saveConfiguration(head, sent, password),
      );
      if (this.gone || result.status === 'handled') return false;
      if (result.status === 'done') {
        this.saved = result.value;
        this.ownCommit = result.value.commit;
        const next = await this.client.getConfiguration().catch(() => null);
        if (this.gone) return true;
        if (next) this.adopt(next);
        else {
          this.baseline = sent;
          this.savedHead = result.value.commit;
        }
        return true;
      }
      const error = result.error;
      if (error.outcome === 'VALIDATION') {
        this.sent = sent;
        this.errors = (error.errors as unknown as ConfigurationViolation[]).map((violation) =>
          this.word(violation, sent),
        );
      } else if (error.outcome === 'OVERTAKEN') {
        const typed = this.dirty;
        const replaced = (await this.reread()) ?? [];
        this.refusal = {
          kind: 'overtaken',
          head: (error.details.head as ConfigurationHead | undefined) ?? this.read?.head ?? null,
          replaced,
          typed,
        };
      } else if (error.outcome === 'NO_CHANGES') {
        this.refusal = { kind: 'no-changes' };
      } else if (error.outcome === 'GIT_UNAVAILABLE') {
        this.refusal = { kind: 'git' };
      } else {
        this.refusal = { kind: 'other', key: errorMessageKey(error) };
      }
      return false;
    } finally {
      this.working = false;
    }
  }

  /** The page is gone: a request that returns later changes nothing. */
  dispose(): void {
    this.gone = true;
  }
}
