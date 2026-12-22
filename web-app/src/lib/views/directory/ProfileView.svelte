<script lang="ts">
  import { onMount } from 'svelte';
  import Button from '../../components/Button.svelte';
  import EmptyState from '../../components/EmptyState.svelte';
  import Link from '../../components/Link.svelte';
  import Notice from '../../components/Notice.svelte';
  import TextField from '../../components/TextField.svelte';
  import { apiClient } from '../../api/client';
  import { errorMessageKey, isApiError, type FieldError } from '../../api/errors';
  import type { CatalogEntry, Membership, OwnEntry, OwnEntryChange } from '../../api/types';
  import { guardLeaving } from '../../documents/leave';
  import { loadTagCatalogs, PERSONS, type TagCatalog } from '../../catalogs/tags';
  import {
    errorKeysByPointer,
    loadTeamsAndRoles,
    membershipsComplete,
    PROFILE_ADDRESS,
    sameMemberships,
    sameTags,
    tagErrors,
  } from '../../directory/directory';
  import { focusAfter } from '../../focus';
  import { formatDate } from '../../format';
  import { currentLocale, t } from '../../i18n';
  import { announce } from '../../shell/announcer.svelte';
  import { refreshSession } from '../../stores/app';
  import { breadcrumb } from '../../stores/breadcrumb';
  import WizardPage from '../../templates/WizardPage.svelte';
  import Dialog from '../../components/Dialog.svelte';
  import MembershipsEditor from './MembershipsEditor.svelte';
  import TagsEditor from './TagsEditor.svelte';

  /**
   * The own directory entry (UC-ACC-5, `/settings/profile`): the name, the memberships and the tags of the person,
   * changed here, and the question "Is this still right?" once the server's interval has passed. A saved change is a
   * confirmation, and so is the act "Yes, this is right"; neither needs a step-up, and the notice of the shell goes once
   * the session is read again. The page asks nothing of the person who leaves it with unsaved changes except to confirm
   * leaving. Every person reaches the page, with rights or without: it shows the entry, invites the first login when
   * there is none (an entry an administrator prepared is offered to be taken over there), or says that the entry cannot
   * be read and offers to read it again.
   *
   * The tags have one field per tag catalog that applies to persons (rest-api.adoc, the rows of `GET` and
   * `PUT /api/v1/directory/me`, PROVISIONAL). Tag catalogs that cannot be read cost the tags only: the page says so where
   * the fields would stand, offers to read them again, and a save leaves the tags as they are.
   */
  let entry = $state<OwnEntry | null>(null);
  let informationText = $state('');
  let teams = $state<CatalogEntry[]>([]);
  let roles = $state<CatalogEntry[]>([]);
  let loaded = $state(false);
  /** The entry could not be read: the catalogue key of what is said in its place. */
  let readFailure = $state<string | null>(null);
  let reading = $state(false);
  /** A save or a confirmation was refused. */
  let failure = $state<string | null>(null);

  /** The tag catalogs that apply to persons; `null` while they are not read or could not be read. */
  let tagCatalogs = $state.raw<TagCatalog[] | null>(null);
  /** The tag catalogs could not be read: the catalogue key of what is said in place of the tag fields. */
  let tagFailure = $state<string | null>(null);
  let readingTags = $state(false);
  /**
   * The number of the latest read of the tag catalogs. Not reactive on purpose: a read applies its outcome only while it is
   * the latest one, so that a read that ends late never overwrites the outcome of a newer one.
   */
  let tagReadSequence = 0;

  let name = $state('');
  let memberships = $state<Membership[]>([]);
  let tags = $state<string[]>([]);
  /** The tags as they were sent with the last refused save, to place its refusals at their catalog. */
  let sentTags = $state<string[]>([]);
  let errors = $state<FieldError[] | null>(null);
  /** The person tried to save with a field left empty: the empty ones say so. */
  let showMissing = $state(false);
  let saving = $state(false);
  let confirming = $state(false);
  let announcement = $state('');
  let asking = $state(false);
  let proceed: (() => void) | null = null;

  let byPointer = $derived(errorKeysByPointer(errors ?? []));
  let tagErrorKeys = $derived(tagErrors(errors ?? [], '/tags', sentTags));
  let dirty = $derived(
    entry !== null &&
      (name.trim() !== entry.name ||
        !sameMemberships(memberships, entry.memberships) ||
        !sameTags(tags, entry.tags ?? [])),
  );
  let due = $derived(entry?.confirmationDue === true);
  /** While the entry waits for its confirmation and nothing was changed, the confirmation is the one act. */
  let confirmIsPrimary = $derived(due && !dirty);

  /**
   * Set once the page is left. Not reactive on purpose: it is read only by the focus of a read that was asked for earlier,
   * which must not find the controls of a page that was opened again in the meantime.
   */
  let destroyed = false;

  onMount(() => {
    breadcrumb.set([{ label: $t('profile.title'), href: PROFILE_ADDRESS }]);
    void read();
    return () => {
      destroyed = true;
      breadcrumb.set([]);
    };
  });

  /**
   * @param testId the test id of a control of this page
   * @returns a getter that finds the control once the page is drawn again, and nothing once this page instance is gone
   */
  function control(testId: string): () => HTMLElement | null {
    return () => (destroyed ? null : document.querySelector<HTMLElement>(`[data-testid="${testId}"]`));
  }

  /**
   * Reads the entry with the teams and the roles. A read that fails says so in the place of the entry and offers to read
   * again; while it reads again the notice stays, with its act busy, so the focus stays on it. Once the entry is read the
   * focus goes to its first field, once the read fails again it stays on the act, and once the read finds no entry it goes
   * to the act of the invitation, which now stands where the retry was. The focus stays within this page instance: a read
   * that ends after the person left the page moves no focus, not even to the controls of the page opened again.
   *
   * A read asked again that fails with the same message is said again: the notice announces a change of its text only,
   * and the person who asked must hear that the read failed once more.
   *
   * The tag catalogs are optional and read beside the entry: the entry never waits for them, so that a slow catalog does
   * not keep the name and the memberships from being edited. Until they are read the tag section says that it is loading.
   *
   * @param again whether the person asked to read again after a failed read
   */
  async function read(again = false) {
    reading = true;
    const before = readFailure;
    void readTags();
    try {
      const [me, lists] = await Promise.all([apiClient.getDirectoryMe(), loadTeamsAndRoles()]);
      teams = lists.teams;
      roles = lists.roles;
      informationText = me.informationText;
      if (me.entry) adopt(me.entry);
      readFailure = null;
    } catch (error) {
      readFailure = errorMessageKey(error);
    } finally {
      reading = false;
      loaded = true;
    }
    if (again && readFailure !== null && readFailure === before && !destroyed) {
      announce($t(readFailure), { assertive: true });
    }
    if (again && !destroyed) {
      void focusAfter([
        control('profile-name'),
        control('profile-retry'),
        control('profile-missing-act'),
      ]);
    }
  }

  /**
   * Reads the tag catalogs that apply to persons and their entries. A read that fails says so in place of the tag fields;
   * the rest of the entry stays usable. Only the latest read writes its outcome. Never rejects.
   *
   * @returns whether this read was still the latest when it ended, and so wrote its outcome
   */
  async function readTags(): Promise<boolean> {
    const sequence = ++tagReadSequence;
    readingTags = true;
    try {
      const catalogs = await loadTagCatalogs(PERSONS);
      if (sequence !== tagReadSequence) return false;
      tagCatalogs = catalogs;
      tagFailure = null;
    } catch (error) {
      if (sequence !== tagReadSequence) return false;
      tagFailure = errorMessageKey(error);
    } finally {
      if (sequence === tagReadSequence) readingTags = false;
    }
    return true;
  }

  /**
   * Reads the tag catalogs again after a failed read; the focus goes to the first tag field, else stays on the act. A read
   * that fails with the same message is said again, once it has settled: the notice announces a change of its text only.
   */
  async function readTagsAgain() {
    const before = tagFailure;
    const applied = await readTags();
    if (!destroyed) {
      if (applied && tagFailure !== null && tagFailure === before) {
        announce([$t('profile.tags.failed'), $t(tagFailure)], { assertive: true });
      }
      void focusAfter([
        () =>
          destroyed
            ? null
            : document.querySelector<HTMLElement>('[data-testid^="profile-tags-"][role="combobox"]'),
        control('profile-tags-retry'),
      ]);
    }
  }

  /**
   * Takes the entry as the server holds it: the form shows it and nothing is changed.
   *
   * @param read the entry
   */
  function adopt(read: OwnEntry) {
    entry = read;
    name = read.name;
    memberships = read.memberships.map((membership) => ({ ...membership }));
    tags = [...(read.tags ?? [])];
    errors = null;
    showMissing = false;
  }

  guardLeaving(
    () => dirty,
    (go) => {
      proceed = go;
      asking = true;
    },
  );

  function leave() {
    asking = false;
    proceed?.();
    proceed = null;
  }

  /**
   * @param index the position of a membership
   * @param field its field
   * @returns the catalogue key of the error of the field: the server's, or that the field is empty after a save was tried
   */
  function membershipError(index: number, field: 'team' | 'role'): string | null {
    const server = byPointer[`/memberships/${index}/${field}`];
    if (server) return server;
    return showMissing && memberships[index]?.[field] === '' ? 'form.error.required' : null;
  }

  let nameError = $derived(
    byPointer['/name'] ?? (showMissing && name.trim() === '' ? 'form.error.required' : null),
  );

  /** Refreshes what the shell shows once the entry is confirmed: the session says the confirmation is no longer due. */
  async function confirmed(day: string, key: string) {
    if (entry) entry = { ...entry, confirmedAt: day, confirmationDue: false };
    announcement = $t(key, { date: formatDate(day, $currentLocale) });
    // The confirmation stays visible; the announcer says it once, as the end state of the act.
    announce(announcement);
    await refreshSession();
  }

  async function save() {
    if (saving || confirming || !dirty) return;
    if (name.trim() === '' || !membershipsComplete(memberships)) {
      showMissing = true;
      return;
    }
    saving = true;
    failure = null;
    errors = null;
    announcement = '';
    try {
      // What is sent is kept apart: the baseline of the saved entry is this, whatever is typed while the request waits.
      // The tags are sent only when their fields stand: left out, the server keeps them as they are.
      const sent: OwnEntryChange = {
        name: name.trim(),
        memberships: memberships.map((m) => ({ ...m })),
        ...(tagCatalogs === null ? {} : { tags: [...tags] }),
      };
      sentTags = sent.tags ?? [];
      const answer = await apiClient.putDirectoryMe(sent);
      const day = answer.confirmedAt ?? new Date().toISOString().slice(0, 10);
      if (entry) {
        const saved = { ...entry, ...sent };
        if (
          name.trim() === sent.name &&
          sameMemberships(memberships, sent.memberships) &&
          sameTags(tags, saved.tags ?? [])
        ) {
          adopt(saved);
        } else {
          // Changed while the request waited: those changes are not saved, the form stays unsaved with them.
          entry = saved;
          errors = null;
        }
      }
      await confirmed(day, 'profile.saved');
    } catch (error) {
      if (isApiError(error) && error.outcome === 'VALIDATION') errors = error.errors;
      failure = errorMessageKey(error);
    } finally {
      saving = false;
    }
  }

  async function confirm() {
    if (saving || confirming || dirty) return;
    confirming = true;
    failure = null;
    announcement = '';
    try {
      const answer = await apiClient.confirmDirectoryMe();
      await confirmed(answer.confirmedAt, 'profile.confirmed');
    } catch (error) {
      failure = errorMessageKey(error);
    } finally {
      confirming = false;
    }
  }
</script>

<WizardPage title={$t('profile.title')} intro={$t('profile.intro')} testId="profile-view">
  {#if failure}
    <Notice tone="danger" title={$t(failure)} live />
  {/if}
  {#if !loaded}
    <p class="profile__loading">{$t('common.loading')}</p>
  {:else if readFailure}
    <div data-testid="profile-read-failed">
      <Notice tone="danger" title={$t(readFailure)} live>
        {#snippet actions()}
          <Button busy={reading} onclick={() => void read(true)} data-testid="profile-retry">
            {$t('common.retry')}
          </Button>
        {/snippet}
      </Notice>
    </div>
  {:else if entry === null}
    <EmptyState
      icon="state.person"
      title={$t('profile.missing.title')}
      body={$t('profile.missing.body')}
    >
      {#snippet actions()}
        <Link href="/welcome" data-testid="profile-missing-act">{$t('profile.missing.act')}</Link>
      {/snippet}
    </EmptyState>
  {:else}
    {#if due}
      <div data-testid="profile-confirm">
        <Notice
          tone="info"
          title={$t('profile.confirm.title')}
          body={$t('profile.confirm.body', {
            date: formatDate(entry.confirmedAt, $currentLocale),
          })}
        >
          {#snippet actions()}
            <Button
              variant={confirmIsPrimary ? 'primary' : 'secondary'}
              busy={confirming}
              disabledReason={dirty ? $t('profile.confirm.unsaved') : null}
              onclick={() => void confirm()}
              data-testid="profile-confirm-act"
            >
              {$t('profile.confirm')}
            </Button>
          {/snippet}
        </Notice>
      </div>
    {/if}
    <form
      class="profile__form"
      onsubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      novalidate
    >
      <TextField
        label={$t('profile.name')}
        bind:value={name}
        required
        autocomplete="name"
        error={nameError ? $t(nameError) : null}
        testId="profile-name"
      />
      <section class="profile__memberships">
        <h2 class="profile__heading">{$t('profile.memberships')}</h2>
        <MembershipsEditor
          bind:memberships
          {teams}
          {roles}
          errorFor={membershipError}
          testId="profile-membership"
        />
      </section>
      {#if tagFailure}
        <section class="profile__memberships">
          <h2 class="profile__heading">{$t('profile.tags')}</h2>
          <div data-testid="profile-tags-failed">
            <Notice tone="danger" title={$t('profile.tags.failed')} body={$t(tagFailure)} live>
              {#snippet actions()}
                <Button
                  busy={readingTags}
                  onclick={() => void readTagsAgain()}
                  data-testid="profile-tags-retry"
                >
                  {$t('common.retry')}
                </Button>
              {/snippet}
            </Notice>
          </div>
        </section>
      {:else if tagCatalogs && tagCatalogs.length > 0}
        <section class="profile__memberships">
          <h2 class="profile__heading">{$t('profile.tags')}</h2>
          <TagsEditor
            bind:tags
            catalogs={tagCatalogs}
            errors={tagErrorKeys}
            testId="profile-tags"
          />
        </section>
      {:else if readingTags && tagCatalogs === null}
        <section class="profile__memberships">
          <h2 class="profile__heading">{$t('profile.tags')}</h2>
          <p class="profile__loading" data-testid="profile-tags-loading">{$t('common.loading')}</p>
        </section>
      {/if}
      <section class="profile__information" data-testid="profile-information">
        <h2 class="profile__information-title">{$t('welcome.information')}</h2>
        <p>{informationText}</p>
      </section>
      {#if !due}
        <p class="profile__last" data-testid="profile-last-confirmed">
          {$t('profile.last-confirmed', { date: formatDate(entry.confirmedAt, $currentLocale) })}
        </p>
      {/if}
      <div class="profile__actions">
        <Button
          type="submit"
          variant={confirmIsPrimary ? 'secondary' : 'primary'}
          icon="act.save"
          busy={saving}
          disabledReason={dirty ? null : $t('profile.save.nothing')}
          data-testid="profile-save"
        >
          {$t('profile.save')}
        </Button>
      </div>
    </form>
    <p class="profile__done" data-testid="profile-done">
      {announcement}
    </p>
  {/if}
</WizardPage>

<Dialog
  bind:open={asking}
  title={$t('documents.new.leave.title')}
  closeLabel={$t('common.close')}
  onclose={() => (proceed = null)}
>
  <p>{$t('documents.new.leave.body')}</p>
  <div class="dialog__acts">
    <Button onclick={() => (asking = false)} data-testid="leave-stay">
      {$t('documents.new.leave.stay')}
    </Button>
    <Button variant="danger" onclick={leave} data-testid="leave-confirm">
      {$t('documents.new.leave.confirm')}
    </Button>
  </div>
</Dialog>

<style>
  .profile__form {
    display: flex;
    flex-direction: column;
    gap: var(--space-5);
  }

  .profile__memberships {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .profile__heading {
    font-size: var(--text-lg);
  }

  .profile__information {
    padding: var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background-color: var(--color-bg-subtle);
    color: var(--color-text-secondary);
  }

  .profile__information-title {
    font-size: var(--text-base);
    color: var(--color-text-primary);
    margin-block-end: var(--space-2);
  }

  .profile__last,
  .profile__loading {
    color: var(--color-text-muted);
  }

  .profile__done {
    color: var(--color-text-secondary);
  }

  .profile__done:empty {
    display: none;
  }

  .profile__actions {
    display: flex;
    justify-content: flex-end;
  }

  .dialog__acts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-block-start: var(--space-5);
  }
</style>
