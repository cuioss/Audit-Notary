<script lang="ts">
  import Dialog from '../components/Dialog.svelte';
  import StatusLabel from '../components/StatusLabel.svelte';
  import {
    activeBindings,
    characterKeys,
    isSwitchable,
    SCOPE_LABEL_KEYS,
    SCOPES,
    SEQUENCE_JOIN_KEY,
    strokeText,
    type Binding,
    type Scope,
  } from '../components/shortcuts';
  import { t } from '../i18n';

  /**
   * The keyboard shortcuts of the current place (doc/specification/web-app.adoc, AUN-WEB-11): every binding of the
   * scopes mounted when the help opens, read from the registry (`shortcuts.ts`) and grouped by scope from the shell up
   * to a dialog, each with its label and its keys as the person's keyboard names them. While the general setting has
   * switched the single-key shortcuts off (WCAG 2.1 success criterion 2.1.4), they are listed as off. It opens with the
   * help binding of the shell and from the command palette.
   */
  interface Props {
    /** Whether the help is open, bindable. */
    open?: boolean;
  }

  let { open = $bindable(false) }: Props = $props();

  /** One group of the help: a scope and its bindings. */
  interface Group {
    scope: Scope;
    bindings: Binding[];
  }

  // The place is the one the help was opened at: the bindings are read again at every opening.
  let groups: Group[] = $derived.by(() => {
    if (!open) return [];
    const active = activeBindings();
    return SCOPES.map((scope) => ({
      scope,
      bindings: active.filter((candidate) => candidate.scope === scope),
    })).filter((group) => group.bindings.length > 0);
  });

  /** @returns the word between the strokes: "then" for a sequence, "or" between alternatives */
  function joinKey(candidate: Binding): string {
    return candidate.kind === 'sequence' ? SEQUENCE_JOIN_KEY : 'shortcut.key.or';
  }
</script>

<Dialog bind:open title={$t('shortcut.help.title')} closeLabel={$t('common.close')}>
  <div class="help" data-testid="shortcut-help">
    {#if !$characterKeys}
      <p class="help__note" data-testid="shortcut-help-off-note">{$t('shortcut.help.off-note')}</p>
    {/if}
    {#each groups as group (group.scope)}
      <section class="help__group" data-testid="shortcut-help-group-{group.scope}">
        <h3 class="help__heading">{$t(SCOPE_LABEL_KEYS[group.scope])}</h3>
        <dl class="help__list">
          {#each group.bindings as entry (entry.id)}
            {@const off = !$characterKeys && isSwitchable(entry)}
            <div class="help__row" data-testid="shortcut-help-{entry.id}">
              <dt class="help__label">{$t(entry.labelKey)}</dt>
              <dd class="help__keys">
                {#each entry.keys as stroke, index (index)}
                  {#if index > 0}
                    <span class="help__join">{$t(joinKey(entry))}</span>
                  {/if}
                  <kbd class="help__key">{strokeText(stroke, $t)}</kbd>
                {/each}
                {#if off}
                  <StatusLabel label={$t('shortcut.help.off')} testId="shortcut-help-off-{entry.id}" />
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
      </section>
    {/each}
  </div>
</Dialog>

<style>
  .help {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .help__note {
    max-inline-size: var(--measure);
    color: var(--color-text-secondary);
  }

  .help__group {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .help__heading {
    font-size: var(--text-sm);
    line-height: var(--line-height-sm);
    font-weight: var(--weight-semibold);
    color: var(--color-text-secondary);
  }

  .help__list {
    display: flex;
    flex-direction: column;
  }

  /* One binding per line: what it does on the left, its keys on the right; on a narrow dialog the keys go under it. */
  .help__row {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-1) var(--space-4);
    padding-block: var(--space-2);
    border-block-end: 1px solid var(--color-border);
  }

  .help__row:last-child {
    border-block-end: none;
  }

  .help__label {
    flex: 1 1 14rem;
  }

  .help__keys {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: var(--space-1) var(--space-2);
  }

  .help__key {
    padding: 0 var(--space-1);
    border: 1px solid var(--color-border-field);
    border-radius: var(--radius-sm);
    font-family: var(--font-sans);
    font-size: var(--text-sm);
    white-space: nowrap;
  }

  .help__join {
    font-size: var(--text-sm);
    color: var(--color-text-muted);
  }
</style>
