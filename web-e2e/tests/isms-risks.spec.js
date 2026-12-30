import { expect, test } from '@playwright/test';
import { expectNoSeriousViolations } from './helpers/a11y.js';
import { field, sentTo, useLanguage } from './helpers/documents.js';
import { DANGER_NOTICE, noticeText } from './helpers/notices.js';
import { changes, refuseRead } from './helpers/incidents.js';
import { loginToIsms, REGISTER_ADDRESS } from './helpers/isms.js';
import {
  COMPARED,
  CREATED,
  CREATE_RISK_PATH,
  DRAFT,
  DRAFT_PATH,
  FROM_GAP,
  FROM_THREAT,
  GAP_SM,
  GAP_ST,
  IN_REVIEW,
  LABELS_PATH,
  OVERDUE,
  RATING_WORDS,
  REGISTER_PATH,
  RISKS,
  riskById,
  STATES_PATH,
  STATE_WORDS,
  THREAT_T02,
  THREAT_T07,
  TREATMENT_WORDS,
  fillNewRisk,
  followAddRisk,
  listedRisks,
  loginTo,
  loginToNewRisk,
  loginToRegister,
  loginToRisk,
  loginToRiskCompare,
  loginToRiskRelease,
  newRiskAddress,
  riskAddress,
  riskCompareAddress,
  riskDiffPath,
  riskPath,
  riskReleaseAddress,
  riskReleasePath,
  riskSavePath,
  riskSubmitPath,
} from './helpers/isms-risks.js';
import { acts, clearActs, gotoState, useScenario } from './helpers/mock.js';
import { patchRead } from './helpers/samm.js';
import * as threatAddresses from './helpers/threats.js';
import * as riskAddresses from './helpers/isms-risks.js';
import {
  PAYMENTS,
  PAYMENTS_2026_Q2,
  IDENTITY,
  ORGANISATION,
  ORGANISATION_2026_H1,
} from './helpers/samm-ids.js';

/**
 * The risk register of the lens ISMS (UC-ISMS-2, UC-ISMS-3, UC-SAMM-6, UC-TM-3, AUN-WEB-3, AUN-WEB-4, AUN-WEB-6,
 * rest-api.adoc, ISMS Requests): the list with its filters, the sheet of a risk and an earlier state of it, the save and the
 * transitions, the review and release, the comparison of two releases, a new risk (alone, from a gap of a SAMM scope and from
 * a threat) and the gaps section of the scope sheet. They run against the profiles `workshop`, `read-only`, `release` and
 * `empty` of the mock and its `risk-*` states (web-mock/README.adoc, ISMS). Every page is pinned to the instant the mock
 * reads at (2026-11-26T10:00:00Z), and the suite pins the zone to Europe/Berlin.
 *
 * The options of a select carry the index of the choice as their value: a test chooses by the text of the option. At 1440
 * px the register column is hidden while a risk is open, so the rows of the list are asserted on the register only.
 */

/** @returns the line of the release page that a refusal or a success is announced in */
function notices(page) {
  return page.getByTestId('release-view').getByTestId('notice');
}

test.describe('the fixtures of this spec', () => {
  test('the words the filters are picked by are the labels and the states the mock serves', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    const read = async (path) => {
      const answer = await page.request.get(path);
      expect(answer.status(), path).toBe(200);
      return answer.json();
    };
    // The ratings and the treatments: the labels of the `enum`s of a risk, in their declared order.
    const labels = (await read(LABELS_PATH)).labels;
    for (const [key, words] of [
      ['risk.rating', RATING_WORDS],
      ['risk.treatment', TREATMENT_WORDS],
    ]) {
      expect(
        labels[key].map((label) => [label.id, label.name.en]),
        key,
      ).toEqual(Object.entries(words));
    }
    // The states: the workflow states of the document type `risk`, in the order of its workflow.
    const risk = (await read(STATES_PATH)).kinds.find((kind) => kind.id === 'risk');
    expect(risk.states.map((state) => [state.id, state.name.en])).toEqual(
      Object.entries(STATE_WORDS),
    );
    // What a row says of a risk is a word of the filters.
    for (const entry of RISKS) {
      expect(Object.values(RATING_WORDS), entry.id).toContain(entry.rating);
      if (entry.treatment) {
        expect(Object.values(TREATMENT_WORDS), entry.id).toContain(entry.treatment);
      }
    }
  });
});

test.describe('the list of the risk register (UC-ISMS-2)', () => {
  test('lists the eight risks by number, each with its rating, its state in words and its review date', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await expect(page.getByTestId('view-title')).toHaveText('ISMS');
    expect(await listedRisks(page)).toEqual(RISKS.map((risk) => risk.id));
    await expect(page.getByTestId('risks-column')).toContainText('Risk register');
    await expect(page.getByTestId('risks-column')).toContainText('8 risks');
    for (const risk of RISKS) {
      const row = page.getByTestId(`risk-${risk.entry}`);
      await expect(row).toContainText(risk.title);
      await expect(row).toContainText(risk.id);
      await expect(row).toHaveAttribute('href', riskAddress(risk));
      // The rating is a word beside its dot, never the dot alone.
      await expect(page.getByTestId(`risk-rating-${risk.entry}`)).toHaveText(risk.rating);
      // Where the risk stands is said in words.
      await expect(page.getByTestId(`risk-state-${risk.entry}`)).toHaveText(risk.row);
      if (risk.review) {
        await expect(page.getByTestId(`risk-review-${risk.entry}`)).toHaveText(risk.review);
      } else {
        await expect(page.getByTestId(`risk-review-${risk.entry}`)).toHaveCount(0);
      }
    }
    // A risk that was made from a gap or a threat names it; the others name nothing.
    await expect(page.getByTestId('risk-r-009')).toContainText(
      'Made from: Payment API, checkout flow: T-07',
    );
    await expect(page.getByTestId('risk-r-015')).toContainText(
      'Made from: Payments 2026 Q2, Security Testing',
    );
    await expect(page.getByTestId('risk-r-004')).not.toContainText('Made from');
    // A draft says that no treatment is chosen yet.
    await expect(page.getByTestId('risk-r-042')).toContainText('No treatment chosen yet');
    await expect(page.getByTestId('risk-r-004')).toContainText('Treatment: Mitigate');
    await expect(page.getByTestId('risk-r-004')).toContainText('Responsible: Security Office');
    // The review date is a fact in words: overdue and due soon say how far.
    await expect(page.getByTestId('risk-review-r-007')).toContainText('8 days overdue');
    await expect(page.getByTestId('risk-review-r-012')).toContainText('in 19 days');
    await expectNoSeriousViolations(page, 'risk register');
  });

  test('a risk number is never broken after its hyphen, even in a box too narrow for it (UA-051)', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    const chip = page.getByTestId('risk-r-004').locator('.chip');
    await expect(chip).toContainText('R-004');
    // The chip as drawn, copied into a box of 1 px beside it: the lines its number takes, by default and breakable.
    const lines = await chip.evaluate((drawn) => {
      const linesOf = (breakable) => {
        const box = document.createElement('div');
        box.style.setProperty('inline-size', '1px');
        const copy = drawn.cloneNode(true);
        if (breakable) copy.classList.add('chip--breakable');
        box.append(copy);
        drawn.parentElement.append(box);
        // The lines the text of the number is drawn on: one box per line it takes.
        const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
        let number = null;
        while (!number && walker.nextNode()) {
          if (walker.currentNode.textContent.includes('R-004')) number = walker.currentNode;
        }
        const range = document.createRange();
        range.selectNodeContents(number);
        const count = range.getClientRects().length;
        box.remove();
        return count;
      };
      return { whole: linesOf(false), breakable: linesOf(true) };
    });
    expect(lines.whole).toBe(1);
    expect(lines.breakable).toBeGreaterThan(1);
  });

  test('the first column keeps the register selected, counts it and leads back to the documents', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await expect(page.getByTestId('register-link')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('register-link')).toContainText('Risk register');
    await expect(page.getByTestId('register-count')).toContainText('8 risks');
    await expect(page.getByTestId('register-link')).toContainText('1 in review');
    await page.getByTestId('type-policy').click();
    await expect(page).toHaveURL('/isms/policy');
    await expect(page.getByTestId('document-list')).toBeVisible();
  });

  test('a row opens the risk at its address, and a reload restores it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await page.getByTestId('risk-r-018').click();
    await expect(page).toHaveURL(riskAddress(IN_REVIEW));
    await expect(page.getByTestId('document-sheet')).toContainText(IN_REVIEW.title);
    await page.reload();
    await expect(page).toHaveURL(riskAddress(IN_REVIEW));
    await expect(page.getByTestId('document-sheet')).toContainText(IN_REVIEW.title);
  });

  test('the filters by rating, treatment and state narrow the list; the count says how many of how many', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await expect(page.getByTestId('risk-filters')).toBeVisible();
    // The filters offer the served words: the ratings and treatments of the schema, the states of a risk.
    await page.getByTestId('filter-rating').selectOption({ label: RATING_WORDS.high });
    expect(await listedRisks(page)).toEqual(['R-004', 'R-012', 'R-018', 'R-042']);
    await expect(page.getByTestId('risks-column')).toContainText('4 of 8 risks');
    await page.getByTestId('filter-treatment').selectOption({ label: TREATMENT_WORDS.mitigate });
    expect(await listedRisks(page)).toEqual(['R-004', 'R-012', 'R-018']);
    await page.getByTestId('filter-state').selectOption({ label: STATE_WORDS['in-review'] });
    expect(await listedRisks(page)).toEqual(['R-018']);
    await expect(page.getByTestId('risks-column')).toContainText('1 of 8 risks');
    await page.getByTestId('filter-rating').selectOption({ label: 'All' });
    await page.getByTestId('filter-treatment').selectOption({ label: 'All' });
    await page.getByTestId('filter-state').selectOption({ label: STATE_WORDS.released });
    expect(await listedRisks(page)).toEqual(['R-004', 'R-007', 'R-009', 'R-012', 'R-015', 'R-021']);
    await page.getByTestId('filter-state').selectOption({ label: STATE_WORDS.draft });
    expect(await listedRisks(page)).toEqual(['R-042']);
    await expectNoSeriousViolations(page, 'risk register filtered');
  });

  test('filters that match nothing say so, and one act clears them', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await page.getByTestId('filter-rating').selectOption({ label: RATING_WORDS.low });
    await page.getByTestId('filter-treatment').selectOption({ label: TREATMENT_WORDS.mitigate });
    await expect(page.getByTestId('register-none-match')).toContainText('No risk matches');
    await expect(page.getByTestId('register-none-match')).toContainText(
      'Change the filters to see more.',
    );
    await expect(page.getByTestId('risk-list')).toHaveCount(0);
    await expect(page.getByTestId('risks-column')).toContainText('0 of 8 risks');
    await expectNoSeriousViolations(page, 'risk register none match');
    await page.getByTestId('filter-clear').click();
    expect(await listedRisks(page)).toHaveLength(8);
    await expect(page.getByTestId('register-none-match')).toHaveCount(0);
    await expect(page.getByTestId('filter-rating')).toHaveValue('');
    await expect(page.getByTestId('filter-treatment')).toHaveValue('');
    await expect(page.getByTestId('risks-column')).toContainText('8 risks');
  });

  test('a person who may edit starts a risk from the list', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await expect(page.getByTestId('new-risk')).toHaveText('New risk');
    await expect(page.getByTestId('new-risk')).toHaveAttribute('href', newRiskAddress());
    await page.getByTestId('new-risk').click();
    await expect(page).toHaveURL(newRiskAddress());
    await expect(page.getByTestId('new-document-sheet')).toBeVisible();
  });

  test('a register without a risk says so and offers the first one', async ({ page, request }) => {
    await useScenario(request, 'empty');
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await expect(page.getByTestId('register-empty')).toContainText('No risk recorded yet');
    await expect(page.getByTestId('register-empty')).toContainText('Record the first risk');
    await expect(page.getByTestId('risk-list')).toHaveCount(0);
    await expect(page.getByTestId('risk-filters')).toHaveCount(0);
    await expect(page.getByTestId('new-risk')).toBeVisible();
    await expect(page.getByTestId('register-link')).toContainText('Risk register');
    await expectNoSeriousViolations(page, 'risk register empty');
  });

  test('a person who may only read cannot start a risk, and the list says why', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginToRegister(page);
    expect(await listedRisks(page)).toHaveLength(8);
    await expect(page.getByTestId('new-risk')).toHaveCount(0);
    await expect(page.getByTestId('risk-new')).toContainText(
      'Recording a risk needs the edit right in the risk register.',
    );
    await expect(page.getByTestId('risk-new').getByRole('button')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await expectNoSeriousViolations(page, 'risk register read only');
  });

  test('a person who holds the read right of the register only reads the eight risks', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'release');
    await loginToRegister(page);
    expect(await listedRisks(page)).toHaveLength(8);
    await expect(page.getByTestId('new-risk')).toHaveCount(0);
    await expect(page.getByTestId('risk-new').getByRole('button')).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  test('a register that the person may not read says so, and offers no list', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await refuseRead(page, `**${REGISTER_PATH}**`, 403, { outcome: 'FORBIDDEN' });
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await expect(page.getByTestId('register-forbidden')).toContainText(
      'You may not read the risk register',
    );
    await expect(page.getByTestId('risk-list')).toHaveCount(0);
    await expect(page.getByTestId('risk-filters')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'risk register forbidden');
  });

  test('a register that holds more than the list says that it is cut off', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await patchRead(page, `**${REGISTER_PATH}**`, (body) => ({ ...body, truncated: true }));
    await loginToRegister(page);
    await expect(page.getByTestId('register-truncated')).toContainText(
      'The register holds more risks than the 8 listed here.',
    );
    await expect(page.getByTestId('risks-column')).toContainText('At least 8 risks');
    await expectNoSeriousViolations(page, 'risk register truncated');
  });

  test('a Git server that cannot be reached is told in words, and the list stays out', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await refuseRead(page, `**${REGISTER_PATH}**`, 503, { outcome: 'GIT_UNAVAILABLE' });
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached');
    await expect(page.getByTestId('risk-list')).toHaveCount(0);
  });

  test('is written in German: the list, the states, the filters and the review dates', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('risks-column')).toContainText('Risikoregister');
    await expect(page.getByTestId('risks-column')).toContainText('8 Risiken');
    await expect(page.getByTestId('new-risk')).toHaveText('Neues Risiko');
    await expect(page.getByTestId('risk-state-r-004')).toHaveText('Freigegeben als v3, 21.10.2026');
    await expect(page.getByTestId('risk-state-r-018')).toHaveText(
      'In Prüfung, Version 2, geändert am 25.11.2026 von Jordan Weber',
    );
    await expect(page.getByTestId('risk-state-r-042')).toHaveText(
      'Entwurf, Version 1, geändert am 24.11.2026 von Jordan Weber',
    );
    await expect(page.getByTestId('risk-rating-r-009')).toHaveText('Kritisch');
    await expect(page.getByTestId('risk-review-r-007')).toHaveText(
      'Nächste Überprüfung 18.11.2026, seit 8 Tagen überfällig',
    );
    await expect(page.getByTestId('risk-r-042')).toContainText('Noch keine Behandlung gewählt');
    await expect(page.getByTestId('risk-r-009')).toContainText('Entstanden aus:');
    await expect(page.getByTestId('filter-rating')).toBeVisible();
    await page.getByTestId('filter-rating').selectOption({ label: 'Niedrig' });
    await page.getByTestId('filter-treatment').selectOption({ label: 'Mindern' });
    await expect(page.getByTestId('register-none-match')).toContainText('Kein Risiko passt');
    await expect(page.getByTestId('filter-clear')).toHaveText('Alle Risiken zeigen');
    await expectNoSeriousViolations(page, 'risk register none match (de)');
    await page.getByTestId('filter-clear').click();
    await expectNoSeriousViolations(page, 'risk register (de)');
  });
});

test.describe('the sheet of a risk (UC-ISMS-2)', () => {
  test('shows the risk in review with its facts, the way to its release, and no comparison yet', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, IN_REVIEW);
    const sheet = page.getByTestId('document-sheet');
    await expect(sheet).toContainText(IN_REVIEW.title);
    await expect(page.getByTestId('document-state')).toContainText('In review');
    await expect(sheet).toContainText('Review due');
    await expect(sheet).toContainText('May 5, 2027');
    await expect(sheet).not.toContainText('overdue');
    await expect(page.getByTestId('release-block')).toContainText('Released by Noor Haddad');
    await expect(page.getByTestId('release-block')).toContainText('risks/R-018/v1');
    // One release only: nothing to compare yet.
    await expect(page.getByTestId('compare-none')).toBeVisible();
    await expect(page.getByTestId('compare-link')).toHaveCount(0);
    // The risk is in review: the way on is its release, at the address of the register.
    await expect(page.getByTestId('transition-isms.release')).toHaveAttribute(
      'href',
      riskReleaseAddress(IN_REVIEW),
    );
    await expect(page.getByTestId('save-everyone')).toBeVisible();
    // The way up leads to the register.
    await expect(page.getByRole('link', { name: 'Up to Risk register' })).toHaveAttribute(
      'href',
      REGISTER_ADDRESS,
    );
    await expectNoSeriousViolations(page, 'risk sheet');
  });

  test('a released risk offers to compare its last two releases', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, COMPARED);
    await expect(page.getByTestId('document-state')).toContainText('Released as v3');
    await expect(page.getByTestId('compare-block')).toContainText('Compare releases');
    const link = page.getByTestId('compare-link');
    await expect(link).toHaveText('Compare v2 and v3');
    await expect(link).toHaveAttribute('href', riskCompareAddress(COMPARED, 'v2', 'v3'));
    await expect(page.getByTestId('transition-isms.release')).toHaveCount(0);
    await link.click();
    await expect(page).toHaveURL(riskCompareAddress(COMPARED, 'v2', 'v3'));
    await expect(page.getByTestId('compare-result')).toBeVisible();
  });

  test('says in words that the review of a risk is overdue or due soon, as of today', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, OVERDUE);
    await expect(page.getByTestId('document-sheet')).toContainText('Nov 18, 2026, 8 days overdue');
    await page.goto(riskAddress(riskById('R-012')));
    await expect(page.getByTestId('document-sheet')).toContainText('Dec 15, 2026, in 19 days');
  });

  test('an earlier state is read only, as it was', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, COMPARED, 'v1');
    await expect(page.getByTestId('revision-notice')).toContainText(
      'You are reading an earlier state',
    );
    await expect(page.getByTestId('revision-notice')).toContainText('Released as v1');
    await expect(page.getByTestId('save-everyone')).toHaveCount(0);
    await expect(page.getByTestId('release-block')).toContainText('risks/R-004/v1');
    await expect(page.getByTestId('compare-link')).toHaveText('Compare v2 and v3');
    await expectNoSeriousViolations(page, 'risk earlier state');
  });

  test('a risk or an earlier release that does not exist is not found', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRegister(page);
    await page.goto(riskAddresses.riskAddress({ id: 'R-999' }));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
    await page.goto(riskAddress(COMPARED, 'v9'));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
  });

  test('a person who may not read the register is told so on the sheet', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await refuseRead(page, `**${riskPath(IN_REVIEW)}`, 403, {
      outcome: 'FORBIDDEN',
    });
    await loginToIsms(page, riskAddress(IN_REVIEW), 'risks-view');
    await expect(page.getByTestId('risks-forbidden')).toContainText(
      'You may not read the risk register',
    );
    await expect(page.getByTestId('document-sheet')).toHaveCount(0);
  });

  test('is read in German with its review date, release and comparison', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, OVERDUE);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('document-sheet')).toContainText('Nächste Überprüfung');
    await expect(page.getByTestId('document-sheet')).toContainText(
      '18.11.2026, seit 8 Tagen überfällig',
    );
    await page.goto(riskAddress(COMPARED));
    await expect(page.getByTestId('compare-block')).toContainText('Freigaben vergleichen');
    await expect(page.getByTestId('compare-link')).toHaveText('v2 und v3 vergleichen');
    await expectNoSeriousViolations(page, 'risk sheet (de)');
  });
});

test.describe('the save and the transitions of a risk (UC-ISMS-2, UC-DOC-4)', () => {
  test('a change is kept as a draft for the person, then saved for everyone', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToRisk(page, IN_REVIEW);
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'clean');
    await field(page, '/title').getByRole('textbox').fill('No tested restore of the customer data');
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'draft');
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'saved');
    expect(sentTo(await acts(request), riskSavePath(IN_REVIEW), 'POST')).toHaveLength(1);
  });

  test('a save by another person is decided per field: both versions stand side by side', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-saved-by-other');
    await loginToRisk(page, IN_REVIEW);
    await field(page, '/description')
      .getByRole('textbox')
      .first()
      .fill('Backups are taken every night; the restore is tested once a quarter.');
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('conflict-panel')).toBeVisible();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'conflict');
    await expect(page.getByTestId('conflict-/description')).toContainText(
      'Version of Jordan Weber',
    );
    await expect(page.getByTestId('conflict-/review-due')).toBeVisible();
    await expect(page.getByTestId('save-everyone')).toHaveAttribute('aria-disabled', 'true');
    await expectNoSeriousViolations(page, 'risk conflict');
  });

  test('the server verdict shows at the fields and the text stays', async ({ page, request }) => {
    await useScenario(request, 'workshop#risk-invalid');
    await loginToRisk(page, IN_REVIEW);
    await field(page, '/title').getByRole('textbox').fill('No tested restore, 2027');
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('save-state')).toContainText('Some entries need a correction');
    await expect(field(page, '/owner')).toContainText('This reference leads nowhere');
    await expect(page.getByTestId('failure-notice')).toContainText('Some entries are not valid');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue('No tested restore, 2027');
    await expectNoSeriousViolations(page, 'risk invalid');
  });

  test('an unreachable Git server keeps the work and says so', async ({ page, request }) => {
    await useScenario(request, 'workshop#isms-git-unavailable');
    await clearActs(request);
    await loginToRisk(page, IN_REVIEW);
    await field(page, '/title').getByRole('textbox').fill('No tested restore, 2027');
    await page.getByTestId('save-everyone').click();
    await expect(noticeText(page, 'The Git server cannot be reached')).toBeVisible();
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue('No tested restore, 2027');
    expect(sentTo(await acts(request), riskSavePath(IN_REVIEW), 'POST').length).toBeGreaterThan(0);
  });

  test('the submit of a draft without a treatment lists what is missing and leads to the field', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRisk(page, DRAFT);
    await page.getByTestId('transition-isms.submit').click();
    const missing = page.getByTestId('missing-fields');
    await expect(missing).toBeVisible();
    await expect(missing).toContainText('Go to Treatment');
    await expectNoSeriousViolations(page, 'risk missing fields');
    await expect(field(page, '/treatment')).toContainText('Fill in this field before you go on.');
    await missing.getByRole('button', { name: 'Go to Treatment' }).click();
    await expect(field(page, '/treatment').getByRole('combobox')).toBeFocused();
    await page.getByTestId('back-to-editing').click();
    await expect(page.getByTestId('missing-fields')).toHaveCount(0);
  });

  test('a draft is completed with its treatment, and then submitted for review', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToRisk(page, DRAFT);
    await expect(page.getByTestId('document-state')).toContainText('Draft');
    await field(page, '/treatment').getByRole('combobox').selectOption({ label: 'Mitigate' });
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'saved');
    expect(sentTo(await acts(request), riskSavePath(DRAFT), 'POST')).toHaveLength(1);
    await expect(page.getByTestId('transition-isms.submit')).toBeVisible();
    await page.getByTestId('transition-isms.submit').click();
    await expect(page.getByTestId('document-state')).toContainText('In review');
    expect(sentTo(await acts(request), riskSubmitPath(DRAFT), 'POST')).toHaveLength(1);
    // In review, the way on is the release at the address of the register.
    await expect(page.getByTestId('transition-isms.release')).toHaveAttribute(
      'href',
      riskReleaseAddress(DRAFT),
    );
    await expectNoSeriousViolations(page, 'risk submitted');
  });

  test('the state that the mock walks to after a completed save offers the submit, and after it the release', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-completed');
    await loginToRisk(page, DRAFT);
    await expect(page.getByTestId('transition-isms.submit')).toBeVisible();
    await expect(page.getByTestId('document-state')).toContainText('Draft');
    await useScenario(request, 'workshop#risk-submitted');
    await page.goto(riskAddress(DRAFT));
    await expect(page.getByTestId('document-state')).toContainText('In review');
    await expect(page.getByTestId('transition-isms.release')).toBeVisible();
  });

  test('a risk that was made from a gap cannot change its origin: the server says the field is read only', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-read-only');
    await loginToRisk(page, FROM_GAP);
    await field(page, '/title').getByRole('textbox').fill('Security Testing is below its target');
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('failure-notice')).toBeVisible();
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue(
      'Security Testing is below its target',
    );
    await expectNoSeriousViolations(page, 'risk origin read only');
  });
});

test.describe('the review and release of a risk (UC-ISMS-2, AUN-WEB-6)', () => {
  test('shows what is released: the facts, the diff against the last release in the words of the form, and the checks', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToRiskRelease(page, IN_REVIEW);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Release No tested restore of the customer database',
    );
    await expect(page.getByTestId('release-facts')).toContainText(IN_REVIEW.title);
    await expect(page.getByTestId('release-facts')).toContainText('Jordan Weber');
    await expect(page.getByTestId('release-facts')).toContainText('Risk');
    await expect(page.getByText('Changes since v1.')).toBeVisible();
    await expect(page.getByTestId('record-description')).toContainText('Description');
    await expect(page.getByTestId('record-issues')).toContainText('Measures');
    await expect(page.getByTestId('record-review-due')).toContainText('Review due');
    await expect(page.getByText('Every mandatory field is filled in')).toBeVisible();
    // The act is the word of the act only; no control names how the person is confirmed.
    await expect(page.getByTestId('release-act')).toHaveText('Release');
    await expect(page.getByTestId('release-act')).not.toHaveAttribute('aria-disabled', 'true');
    for (const text of await page
      .getByTestId('release-view')
      .locator('button, a[href]')
      .allInnerTexts()) {
      expect(text).not.toMatch(/password|step|MFA|token|tag|sign/i);
    }
    await expect(page.getByTestId('release-back')).toHaveText('Back to the risk');
    expect(changes(await acts(request))).toEqual([]);
    await expectNoSeriousViolations(page, 'risk release: review');
  });

  test('the way back is the sheet of the risk, and nothing is written', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToRiskRelease(page, IN_REVIEW);
    await page.getByTestId('release-back').click();
    await expect(page).toHaveURL(riskAddress(IN_REVIEW));
    await expect(page.getByTestId('document-sheet')).toBeVisible();
    expect(await acts(request)).toEqual([]);
  });

  test('releases after the fresh login, as the next version, and the sheet then reads it released', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-release-step-up');
    await clearActs(request);
    await loginToRiskRelease(page, IN_REVIEW);
    const demanded = page.waitForResponse(
      (response) => response.url().includes('/api/v1/releases/') && response.status() === 403,
    );
    await page.getByTestId('release-act').click();
    await demanded;
    // The step-up returns to the release; the act is chosen again.
    await expect(page).toHaveURL(riskReleaseAddress(IN_REVIEW));
    await expect(page.getByTestId('release-act')).not.toHaveAttribute('data-busy', 'true');
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-done')).toContainText('Released as v2');
    await expect(page.getByTestId('release-seal')).toHaveAttribute('data-sealed', 'v2');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'No tested restore of the customer database is released',
    );
    await expect(page.getByTestId('release-tag')).toContainText('risks/R-018/v2');
    expect(sentTo(await acts(request), riskReleasePath(IN_REVIEW), 'POST')).toHaveLength(2);
    await expectNoSeriousViolations(page, 'risk release: done');
    await page.getByTestId('release-open').click();
    await expect(page).toHaveURL(riskAddress(IN_REVIEW));
    await expect(page.getByTestId('document-state')).toContainText('Released as v2');
    // The release made a second one: the sheet now offers to compare it with the first.
    await expect(page.getByTestId('compare-link')).toHaveText('Compare v1 and v2');
  });

  test('releases at once when no fresh login is asked', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRiskRelease(page, IN_REVIEW);
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-done')).toContainText('Released as v2');
    await expect(page.getByTestId('release-seal')).toHaveAttribute('data-sealed', 'v2');
  });

  test('a change saved since the review is refused, shown, and released after it was read again', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-release-changed');
    await clearActs(request);
    await loginToRiskRelease(page, IN_REVIEW);
    await page.getByTestId('release-act').click();
    await expect(notices(page).first()).toBeVisible();
    await expect(page.getByTestId('release-done')).toHaveCount(0);
    await expect(page.getByTestId('release-view')).toContainText(
      'Someone saved after you opened the release. Check the changes again.',
    );
    // The diff is read again, with the change of the other person; the release then goes through.
    await expect(page.getByTestId('record-issues')).toContainText('OPS-213');
    await expectNoSeriousViolations(page, 'risk release: changed since review');
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-done')).toContainText('Released as v2');
  });

  test('a risk that someone else released meanwhile is told, and nothing is changed', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskRelease(page, IN_REVIEW);
    await gotoState(request, 'risk-release-released-meanwhile');
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-view')).toContainText(
      'Someone released this risk while you were reviewing it. Nothing was changed.',
    );
    await expect(page.getByTestId('release-done')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'risk release: released meanwhile');
  });

  test('a risk whose threat model does not name it yet is not released, and says why', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-release-transfer-pending');
    await loginToIsms(page, riskAddresses.riskReleaseAddress({ id: 'R-043' }), 'release-view');
    await expect(page.getByTestId('release-record')).toBeVisible();
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-view')).toContainText(
      'The threat model does not name this risk yet',
    );
    await expect(page.getByTestId('release-view')).toContainText('Nothing was released.');
    await expect(page.getByTestId('release-done')).toHaveCount(0);
    await expect(page.getByTestId('release-act')).toBeEnabled();
    await expectNoSeriousViolations(page, 'risk release: transfer pending');
  });

  test('an unreachable Git server stops the release and keeps the review', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#isms-git-unavailable');
    await loginToRiskRelease(page, IN_REVIEW);
    await page.getByTestId('release-act').click();
    await expect(page.locator(DANGER_NOTICE)).toContainText('The Git server cannot be reached.');
    await expect(page.getByTestId('release-done')).toHaveCount(0);
    await expect(page.getByTestId('release-record')).toBeVisible();
    await expect(page.getByTestId('release-act')).toBeEnabled();
  });

  test('a person who may only read is told why the release is out of reach', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginToRiskRelease(page, IN_REVIEW);
    await expect(page.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByText('Releasing needs the approve right.')).toBeVisible();
  });

  test('a risk that is a draft asks for the submit first', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, riskReleaseAddress(DRAFT), 'release-view');
    await expect(page.getByText('Submit the document for review first.')).toBeVisible();
    await expect(page.getByTestId('release-act')).toHaveAttribute('aria-disabled', 'true');
  });

  test('an address of a risk that does not exist is not found', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await page.goto(riskAddresses.riskReleaseAddress({ id: 'R-999' }));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
  });

  test('is written in German: the act is "Freigeben" and no mechanism stands on a control', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskRelease(page, IN_REVIEW);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('release-record')).toBeVisible();
    await expect(page.getByTestId('release-act')).toHaveText('Freigeben');
    await expect(page.getByTestId('release-back')).toHaveText('Zurück zum Risiko');
    for (const text of await page
      .getByTestId('release-view')
      .locator('button, a[href]')
      .allInnerTexts()) {
      expect(text).not.toMatch(/Passwort|Schritt|MFA|Token|Tag|signier/i);
    }
    await expectNoSeriousViolations(page, 'risk release: review (de)');
    await page.getByTestId('release-act').click();
    await expect(page.getByTestId('release-done')).toContainText('Freigegeben als v2');
    await expect(page.getByTestId('release-open')).toHaveText('Freigegebenes Risiko öffnen');
  });
});

test.describe('the comparison of two releases of a risk (UC-ISMS-2)', () => {
  test('without a pair it offers the pickers and the pairs of neighbouring releases', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Compare releases of Build agents run unpatched images',
    );
    await expect(page.getByTestId('compare-from').locator('option')).toHaveText([
      'Choose a release',
      'v3, Oct 21, 2026, Noor Haddad',
      'v2, May 12, 2026, Noor Haddad',
      'v1, Nov 6, 2025, Noor Haddad',
    ]);
    const pairs = page.getByTestId('compare-pairs').getByRole('link');
    await expect(pairs).toHaveText([
      'v2 and v3, released Oct 21, 2026',
      'v1 and v2, released May 12, 2026',
    ]);
    await expect(pairs.first()).toHaveAttribute('href', riskCompareAddress(COMPARED, 'v2', 'v3'));
    await expect(page.getByTestId('compare-show')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('compare-result')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'risk compare pairs');
  });

  test('every pair of the risk reads: the changes field by field, the value before struck out and the value after marked', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToRiskCompare(page, COMPARED, 'v1', 'v2');
    const result = page.getByTestId('compare-result');
    await expect(result).toContainText('What changed');
    await expect(result).toContainText('5 changes');
    await expect(page.getByTestId('compare-side-from')).toContainText('v1, Nov 6, 2025');
    await expect(page.getByTestId('compare-side-to')).toContainText('v2, May 12, 2026');
    await expect(page.getByTestId('compare-side-to').getByRole('link')).toHaveAttribute(
      'href',
      riskAddress(COMPARED, 'v2'),
    );
    const rating = page.getByTestId('record-rating');
    await expect(rating).toContainText('Rating');
    await expect(rating.locator('del')).toContainText('Medium');
    await expect(rating.locator('ins')).toContainText('High');
    await expect(page.getByTestId('record-review-due').locator('del')).toContainText('May 6, 2026');
    await expect(page.getByTestId('record-review-due').locator('ins')).toContainText(
      'Nov 12, 2026',
    );
    await expect(page.getByTestId('record-issues')).toContainText('SEC-377');
    await expectNoSeriousViolations(page, 'risk compare v1 v2');
    await page.goto(riskCompareAddress(COMPARED, 'v2', 'v3'));
    await expect(page.getByTestId('compare-result')).toContainText('2 changes');
    await expect(page.getByTestId('compare-side-from')).toContainText('v2, May 12, 2026');
    await page.goto(riskCompareAddress(COMPARED, 'v1', 'v3'));
    await expect(page.getByTestId('compare-result')).toContainText('changes');
    await expect(page.getByTestId('compare-side-from')).toContainText('v1, Nov 6, 2025');
    await expect(page.getByTestId('compare-side-to')).toContainText('v3, Oct 21, 2026');
    // Looking writes nothing.
    expect(changes(await acts(request))).toEqual([]);
    await expectNoSeriousViolations(page, 'risk compare v1 v3');
  });

  test('the pickers choose two releases, and the act leads to the comparison', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED);
    await page.getByTestId('compare-from').selectOption('v1');
    await page.getByTestId('compare-to').selectOption('v3');
    await expect(page.getByTestId('compare-show')).toHaveAttribute(
      'href',
      riskCompareAddress(COMPARED, 'v1', 'v3'),
    );
    await page.getByTestId('compare-show').click();
    await expect(page).toHaveURL(riskCompareAddress(COMPARED, 'v1', 'v3'));
    await expect(page.getByTestId('compare-result')).toBeVisible();
    await expect(page.getByTestId('compare-pairs')).toHaveCount(0);
  });

  test('the same version on both sides is refused at the pickers and at the address, with no request', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED);
    await page.getByTestId('compare-from').selectOption('v2');
    await page.getByTestId('compare-to').selectOption('v2');
    await expect(page.getByTestId('compare-show')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('document-compare-view')).toContainText(
      'Choose two different versions.',
    );
    let reads = 0;
    page.on('request', (sent) => {
      if (sent.method() === 'GET' && new URL(sent.url()).pathname.endsWith('/diff')) reads += 1;
    });
    await page.goto(riskCompareAddress(COMPARED, 'v1', 'v1'));
    await expect(page.getByTestId('compare-same')).toContainText('Choose two different versions.');
    await expect(page.getByTestId('compare-result')).toHaveCount(0);
    expect(reads).toBe(0);
    await expectNoSeriousViolations(page, 'risk compare same');
  });

  test('a version that does not exist is refused in words, and a pair the server does not know is told', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED, 'v9', 'v3');
    await expect(page.getByTestId('compare-refused')).toContainText(
      'One of the two versions does not exist for this document.',
    );
    await expect(page.getByTestId('compare-result')).toHaveCount(0);
    // The diff of another risk is not routed: the server says it knows no such pair, in the words of a pair.
    await page.goto(riskCompareAddress(FROM_THREAT, 'v1', 'v2'));
    await expect(page.getByTestId('compare-refused')).toBeVisible();
    await expect(page.getByTestId('compare-result')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'risk compare refused');
  });

  test('a risk with fewer than two releases says that it cannot be compared yet', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, OVERDUE);
    await expect(page.getByTestId('compare-too-few')).toContainText('Not two releases yet');
    await expect(page.getByTestId('compare-from')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'risk compare too few');
  });

  test('an address of a risk that does not exist is not found', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await page.goto(riskAddresses.riskCompareAddress({ id: 'R-999' }));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
  });

  test('the breadcrumb leads back to the register and to the risk', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED, 'v2', 'v3');
    const crumbs = page.getByRole('navigation', { name: 'You are here' });
    await expect(crumbs.getByRole('link', { name: 'Risk register' })).toHaveAttribute(
      'href',
      REGISTER_ADDRESS,
    );
    await expect(crumbs).toContainText(COMPARED.title);
    await expect(crumbs).toContainText('Compare');
    await crumbs.getByRole('link', { name: COMPARED.title }).click();
    await expect(page).toHaveURL(riskAddress(COMPARED));
    await expect(page.getByTestId('document-sheet')).toBeVisible();
  });

  test('is written in German: the pickers, the pairs and the result', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToRiskCompare(page, COMPARED);
    await useLanguage(page, 'de');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Freigaben von Build agents run unpatched images vergleichen',
    );
    await expect(page.getByTestId('compare-show')).toHaveText('Änderungen anzeigen');
    await expect(page.getByTestId('compare-pairs').getByRole('link').first()).toHaveText(
      'v2 und v3, freigegeben am 21.10.2026',
    );
    await expectNoSeriousViolations(page, 'risk compare pairs (de)');
    await page.getByTestId('compare-pairs').getByRole('link').first().click();
    await expect(page.getByTestId('compare-result')).toContainText('Was sich geändert hat');
    await expect(page.getByTestId('compare-side-from').getByRole('link')).toHaveText('v2 lesen');
    await expectNoSeriousViolations(page, 'risk compare result (de)');
  });
});

test.describe('a new risk (UC-ISMS-2)', () => {
  test('the form shows no number before the first save; the first save numbers the risk and opens it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await clearActs(request);
    await loginToNewRisk(page);
    await expect(page).toHaveURL(newRiskAddress());
    await expect(page.getByTestId('new-document-sheet')).toContainText('The risk gets its number');
    await expect(page.getByTestId('new-document-sheet')).not.toContainText(/R-\d{3}\b/);
    await expect(page.getByTestId('save-state')).toContainText('Not saved yet');
    await expect(page.getByTestId('save-everyone')).toHaveAttribute('aria-disabled', 'true');
    // The chain is the register, then the new risk; the way up leads to the register.
    await expect(page.getByRole('link', { name: 'Up to Risk register' })).toHaveAttribute(
      'href',
      REGISTER_ADDRESS,
    );
    await fillNewRisk(page);
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress(CREATED));
    await expect(page.getByTestId('document-sheet')).toContainText(
      'Signing keys of the release pipeline are not rotated',
    );
    await expect(page.getByTestId('document-state')).toContainText('Draft');
    const created = sentTo(await acts(request), CREATE_RISK_PATH, 'POST');
    expect(created).toHaveLength(1);
    expect(created[0].body).toMatchObject({
      kind: 'risk',
      parts: { data: { fields: { '/rating': 'high', '/treatment': 'mitigate' } } },
    });
    expect(created[0].body.origin).toBeUndefined();
    // The register knows the risk at once.
    await page.getByRole('link', { name: 'Up to Risk register' }).click();
    await expect(page).toHaveURL(REGISTER_ADDRESS);
    await expect(page.getByTestId(`risk-${CREATED.entry}`)).toBeVisible();
    expect(await listedRisks(page)).toHaveLength(9);
  });

  test('is written in German', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginToNewRisk(page);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('new-document-sheet')).toContainText(
      'Das Risiko erhält seine Nummer',
    );
    await expect(page.getByTestId('new-document-sheet')).toContainText('Titel');
    await expect(page.getByTestId('save-state')).toContainText('Noch nicht gespeichert');
    await expectNoSeriousViolations(page, 'new risk (de)');
  });

  test('a number taken meanwhile is told by the number the risk gets', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-number-taken');
    await loginToNewRisk(page);
    await fillNewRisk(page);
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress({ id: 'R-044' }));
    // The risk of the person is R-044; R-043 is the one that the other person recorded first, and the register lists both.
    await expect(page.getByTestId('document-sheet')).toContainText(
      'Signing keys of the release pipeline are not rotated',
    );
    await page.getByRole('link', { name: 'Up to Risk register' }).click();
    await expect(page.getByTestId('risk-r-043')).toContainText(
      'Quarterly access review is not documented',
    );
    await expect(page.getByTestId('risk-r-044')).toContainText(
      'Signing keys of the release pipeline are not rotated',
    );
    expect(await listedRisks(page)).toHaveLength(10);
  });

  test('the server verdict of a create shows at the fields and the text stays', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-create-invalid');
    await loginToNewRisk(page);
    await fillNewRisk(page, 'Kept title');
    await page.getByTestId('save-everyone').click();
    await expect(page.getByTestId('save-state')).toHaveAttribute('data-state', 'failed');
    await expect(page.getByTestId('save-state')).toContainText('Some entries need a correction');
    await expect(field(page, '/owner')).toContainText('This reference leads nowhere');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue('Kept title');
    await expect(page).toHaveURL(newRiskAddress());
    await expectNoSeriousViolations(page, 'new risk invalid');
  });

  test('an unreachable Git server keeps what was typed, and says so', async ({ page, request }) => {
    await useScenario(request, 'workshop#isms-git-unavailable');
    await loginToNewRisk(page);
    await fillNewRisk(page, 'Kept text');
    await page.getByTestId('save-everyone').click();
    await expect(noticeText(page, 'The Git server cannot be reached')).toBeVisible();
    await expect(page.getByTestId('save-state')).toContainText('Your text stays');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue('Kept text');
    await expect(page).toHaveURL(newRiskAddress());
  });

  test('the first risk of an empty register is R-001', async ({ page, request }) => {
    await useScenario(request, 'empty');
    await loginToNewRisk(page);
    await fillNewRisk(page);
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress({ id: 'R-001' }));
    await expect(page.getByTestId('document-sheet')).toContainText(
      'Signing keys of the release pipeline are not rotated',
    );
  });

  test('a person who may only read is told that a risk needs the edit right, and the way back is the register', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginToIsms(page, newRiskAddress(), 'risks-view');
    await expect(page.getByTestId('new-document-sheet')).toContainText(
      'Recording a risk needs the edit right in the risk register.',
    );
    await expect(page.getByTestId('save-everyone')).toHaveCount(0);
  });
});

test.describe('a new risk from a gap of a SAMM scope (UC-SAMM-6)', () => {
  test('the form starts from the gap: the prefill, its origin and the way to the practice, and nothing is stored', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-gap');
    await clearActs(request);
    await loginToNewRisk(page, GAP_SM);
    await expect(page.getByTestId('new-risk-origin')).toContainText('Made from');
    await expect(page.getByTestId('new-risk-origin')).toContainText(
      'A gap of a SAMM scope: Payments 2026 Q2, Strategy and Metrics',
    );
    await expect(page.getByTestId('new-risk-origin-open')).toHaveAttribute(
      'href',
      `/samm/scope/${PAYMENTS}/assessment/${PAYMENTS_2026_Q2}/practice/sm`,
    );
    await expect(page.getByTestId('new-document-sheet')).toContainText('Not saved yet.');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue(
      'Strategy and Metrics of the Payments scope is below its target',
    );
    await expect(field(page, '/treatment').getByRole('combobox')).toHaveValue(/.+/);
    // The rating is the person's to choose: nothing is derived from the score.
    await expect(field(page, '/rating').getByRole('combobox')).toHaveValue('');
    // Reading the draft stores nothing: the preview of the description is the only request that is not a read.
    expect(
      changes(await acts(request)).filter((sent) => !sent.endsWith('/render/asciidoc')),
    ).toEqual([]);
    await expectNoSeriousViolations(page, 'new risk from a gap');
  });

  test('the first save carries the origin, numbers the risk and opens it', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-gap');
    await clearActs(request);
    await loginToNewRisk(page, GAP_SM);
    await field(page, '/rating').getByRole('combobox').selectOption({ label: 'Medium' });
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress(CREATED));
    await expect(page.getByTestId('document-sheet')).toContainText(
      'Strategy and Metrics of the Payments scope is below its target',
    );
    const created = sentTo(await acts(request), CREATE_RISK_PATH, 'POST');
    expect(created).toHaveLength(1);
    expect(created[0].body.origin).toBe(GAP_SM);
  });

  test('the scope sheet offers Create risk for a gap that no risk names, and names the risk of the others', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await expect(page.getByTestId('gaps-section')).toBeVisible();
    await expect(page.getByTestId('gaps-section')).toContainText('Gaps');
    await expect(page.getByTestId('gaps-table')).toBeVisible();
    await expect(page.getByTestId('gap-sm')).toContainText('Strategy');
    await expect(page.getByTestId('gap-create-sm')).toHaveText('Create risk');
    await expect(page.getByTestId('gap-create-sm')).toHaveAttribute('href', newRiskAddress(GAP_SM));
    // Fifteen gaps fold to the first five; `st` has its risk: it is named, a link, and no second one is offered.
    await expect(page.getByTestId('gap-st')).toHaveCount(0);
    await page.getByTestId('gaps-toggle').click();
    await expect(page.getByTestId('gap-st')).toContainText('R-015');
    await expect(page.getByTestId('gap-risk-st')).toHaveAttribute('href', riskAddress(FROM_GAP));
    await expect(page.getByTestId('gap-create-st')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'scope sheet gaps');
    await page.getByTestId('gap-create-sm').click();
    await expect(page).toHaveURL(newRiskAddress(GAP_SM));
    await expect(page.getByTestId('new-document-sheet')).toBeVisible();
  });

  test('Create risk on a gap of another scope opens the form prefilled from that gap, not a page that is not found', async ({
    page,
    request,
  }) => {
    // The gap sm of the organisation's assessment: no fixed draft of the mock names it, the draft is built from the gap.
    const gap = `samm/scope/${ORGANISATION}/assessment/${ORGANISATION_2026_H1}/practice/sm`;
    await useScenario(request, 'workshop');
    await loginTo(page, `/samm/scope/${ORGANISATION}`, 'samm-view');
    await expect(page.getByTestId('gap-create-sm')).toHaveAttribute('href', newRiskAddress(gap));
    expect(await followAddRisk(page, page.getByTestId('gap-create-sm'))).toBe('form');
    await expect(page).toHaveURL(newRiskAddress(gap));
    await expect(page.getByTestId('not-found-view')).toHaveCount(0);
    await expect(page.getByTestId('new-risk-origin')).toContainText('A gap of a SAMM scope');
    await expect(page.getByTestId('new-risk-origin')).toContainText('Strategy and Metrics');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue(/.+/);
  });

  test('the link of a gap that has a risk opens that risk', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await page.getByTestId('gaps-toggle').click();
    await page.getByTestId('gap-risk-st').click();
    await expect(page).toHaveURL(riskAddress(FROM_GAP));
    await expect(page.getByTestId('document-sheet')).toContainText(FROM_GAP.title);
  });

  test('a gap that is a risk already is told in place of the form, with the way to that risk', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, newRiskAddress(GAP_ST), 'risks-view');
    await expect(page.getByTestId('risk-origin-refused')).toContainText(
      'This origin is a risk already',
    );
    await expect(page.getByTestId('risk-origin-refused')).toContainText(
      'The risk R-015 is made from it.',
    );
    await expect(page.getByTestId('origin-open-risk')).toHaveText('Open the risk R-015');
    await expect(page.getByTestId('origin-open-risk')).toHaveAttribute(
      'href',
      riskAddress(FROM_GAP),
    );
    await expect(page.getByTestId('origin-back')).toHaveAttribute('href', REGISTER_ADDRESS);
    await expect(page.getByTestId('new-document-sheet')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'new risk origin refused');
    await page.getByTestId('origin-open-risk').click();
    await expect(page).toHaveURL(riskAddress(FROM_GAP));
  });

  test('an origin the server does not know is not found, and one the address does not admit is a failure of the page', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, REGISTER_ADDRESS, 'risks-view');
    await page.goto(newRiskAddress('samm/scope/nowhere/assessment/2026-q1/practice/sm'));
    await expect(page.getByTestId('not-found-view')).toBeVisible();
  });

  test('a person who may only read gets no Create risk, and the reason is said', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await expect(page.getByTestId('gaps-section')).toBeVisible();
    await expect(page.getByTestId('gap-create-sm')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('gaps-section')).toContainText(
      'Creating a risk needs the edit right in the risk register.',
    );
    await page.getByTestId('gaps-toggle').click();
    await expect(page.getByTestId('gap-risk-st')).toBeVisible();
    await expectNoSeriousViolations(page, 'scope sheet gaps read only');
  });

  test('a person who may only read, with an address of a new risk from a gap, is told the right is missing', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginToIsms(page, newRiskAddress(GAP_SM), 'risks-view');
    await expect(page.getByTestId('new-document-sheet')).toContainText(
      'Recording a risk needs the edit right in the risk register.',
    );
    await expect(page.getByTestId('save-everyone')).toHaveCount(0);
  });

  test('a scope without a released assessment has no gaps section', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, `/samm/scope/${IDENTITY}`, 'samm-view');
    await expect(page.getByTestId('scope-sheet')).toBeVisible();
    await expect(page.getByTestId('gaps-section')).toHaveCount(0);
    await expect(page.getByTestId('gaps-failure')).toHaveCount(0);
  });

  test('a scope whose gaps cannot be read says so in the section', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await refuseRead(page, '**/api/v1/samm/*/gaps', 503, { outcome: 'GIT_UNAVAILABLE' });
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await expect(page.getByTestId('gaps-failure')).toContainText(
      'The Git server cannot be reached',
    );
    await expect(page.getByTestId('gaps-table')).toHaveCount(0);
  });

  test('a scope whose every target is reached says that no gap is left', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await patchRead(page, '**/api/v1/samm/*/gaps', (body) => ({ ...body, gaps: [] }));
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await expect(page.getByTestId('gaps-none')).toContainText(
      'Every practice with a target has reached it.',
    );
    await expect(page.getByTestId('gaps-table')).toHaveCount(0);
  });

  test('the gaps section is written in German', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, `/samm/scope/${PAYMENTS}`, 'samm-view');
    await useLanguage(page, 'de');
    await expect(page.getByTestId('gaps-section')).toContainText('Lücken');
    await expect(page.getByTestId('gap-create-sm')).toHaveText('Risiko anlegen');
    await page.getByTestId('gaps-toggle').click();
    await expect(page.getByTestId('gap-risk-st')).toBeVisible();
    await expectNoSeriousViolations(page, 'scope sheet gaps (de)');
  });
});

test.describe('a new risk from a threat of a threat model (UC-TM-3)', () => {
  const MODEL = threatAddresses.modelAddress('payment-api', 'checkout-flow');

  test('a threat that is open with no countermeasure offers the transfer, a transferred one says where it went', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, MODEL, 'threat-models-view');
    await expect(page.getByTestId('threats-table')).toBeVisible();
    await expect(page.getByTestId('threat-transfer-T-02')).toHaveText('Transfer to risk register');
    await expect(page.getByTestId('threat-transfer-T-02')).toHaveAttribute(
      'href',
      newRiskAddress(THREAT_T02),
    );
    // T-07 was transferred to R-009: it names the risk, with a link, and offers no second transfer.
    await expect(page.getByTestId('threat-transferred-T-07')).toContainText('R-009');
    await expect(page.getByTestId('threat-transferred-T-07').getByRole('link')).toHaveAttribute(
      'href',
      riskAddress(FROM_THREAT),
    );
    await expect(page.getByTestId('threat-transfer-T-07')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'threat model transfer');
  });

  test('the transfer opens the form of a new risk from the threat; the first save writes the transfer', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-threat');
    await clearActs(request);
    await loginTo(page, MODEL, 'threat-models-view');
    await page.getByTestId('threat-transfer-T-02').click();
    await expect(page).toHaveURL(newRiskAddress(THREAT_T02));
    await expect(page.getByTestId('new-risk-origin')).toContainText(
      'A threat of a threat model: Payment API, checkout flow: T-02',
    );
    await expect(page.getByTestId('new-risk-origin-open')).toHaveAttribute('href', MODEL);
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue(
      'Account takeover by credential stuffing at checkout',
    );
    await expect(page.getByTestId('new-document-sheet')).toContainText('Not saved yet.');
    await field(page, '/rating').getByRole('combobox').selectOption({ label: 'High' });
    await field(page, '/treatment').getByRole('combobox').selectOption({ label: 'Mitigate' });
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress(CREATED));
    // The transfer was written: no note in the margin.
    await expect(page.getByTestId('transfer-pending')).toHaveCount(0);
    const created = sentTo(await acts(request), CREATE_RISK_PATH, 'POST');
    expect(created).toHaveLength(1);
    expect(created[0].body.origin).toBe(THREAT_T02);
    await expectNoSeriousViolations(page, 'risk from a threat');
  });

  test('the transfer of a threat of another model opens the form prefilled from that threat, not a page that is not found', async ({
    page,
    request,
  }) => {
    // T-01 of the login flow is open with no countermeasure: no fixed draft of the mock names it, the draft is built from it.
    const threat = 'threat-models/service/identity-provider/model/login-flow/threat/T-01';
    await useScenario(request, 'workshop');
    await loginTo(
      page,
      threatAddresses.modelAddress('identity-provider', 'login-flow'),
      'threat-models-view',
    );
    await expect(page.getByTestId('threat-transfer-T-01')).toHaveAttribute(
      'href',
      newRiskAddress(threat),
    );
    expect(await followAddRisk(page, page.getByTestId('threat-transfer-T-01'))).toBe('form');
    await expect(page).toHaveURL(newRiskAddress(threat));
    await expect(page.getByTestId('not-found-view')).toHaveCount(0);
    await expect(page.getByTestId('new-risk-origin')).toContainText('A threat of a threat model');
    await expect(page.getByTestId('new-risk-origin')).toContainText('T-01');
    await expect(field(page, '/title').getByRole('textbox')).toHaveValue(/.+/);
  });

  test('after the transfer the threat model names the risk', async ({ page, request }) => {
    await useScenario(request, 'workshop#risk-created-from-threat');
    await loginTo(page, MODEL, 'threat-models-view');
    await expect(page.getByTestId('threat-transferred-T-02')).toContainText('R-043');
    await expect(page.getByTestId('threat-transfer-T-02')).toHaveCount(0);
  });

  test('a threat that is no threat to transfer is told in place of the form', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(
      page,
      newRiskAddress('threat-models/service/payment-api/model/checkout-flow/threat/T-03'),
      'risks-view',
    );
    await expect(page.getByTestId('risk-origin-refused')).toContainText(
      'This threat cannot be transferred',
    );
    await expect(page.getByTestId('origin-back')).toHaveAttribute('href', REGISTER_ADDRESS);
    await expect(page.getByTestId('origin-open-risk')).toHaveCount(0);
    await expectNoSeriousViolations(page, 'new risk origin not transferable');
  });

  test('a threat that is a risk already is told in place of the form, with the way to that risk', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop');
    await loginToIsms(page, newRiskAddress(THREAT_T07), 'risks-view');
    await expect(page.getByTestId('risk-origin-refused')).toContainText(
      'This origin is a risk already',
    );
    await expect(page.getByTestId('origin-open-risk')).toHaveText('Open the risk R-009');
  });

  test('a transfer whose threat model could not be written is named in the margin of the risk, and the note goes with a reload', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-not-recorded');
    await loginToNewRisk(page, THREAT_T02);
    await field(page, '/rating').getByRole('combobox').selectOption({ label: 'High' });
    await field(page, '/treatment').getByRole('combobox').selectOption({ label: 'Mitigate' });
    await page.getByTestId('save-everyone').click();
    await expect(page).toHaveURL(riskAddress(CREATED));
    await expect(page.getByTestId('transfer-pending')).toContainText('Threat model');
    await expect(page.getByTestId('transfer-pending')).toContainText(
      'The risk is saved, but the threat model does not name it yet.',
    );
    await expectNoSeriousViolations(page, 'risk transfer pending');
    // The note is kept in the page, not on the server: a reload forgets it.
    await page.reload();
    await expect(page.getByTestId('document-sheet')).toBeVisible();
    await expect(page.getByTestId('transfer-pending')).toHaveCount(0);
  });

  test('a person who may only read gets no transfer, and the reason is said', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'read-only');
    await loginTo(page, MODEL, 'threat-models-view');
    await expect(page.getByTestId('threat-transfer-T-02')).toHaveAttribute('aria-disabled', 'true');
    await expect(page.getByTestId('threat-model-sheet')).toContainText(
      'Transferring a threat needs the edit right in the risk register.',
    );
  });

  test('the transfer is written in German', async ({ page, request }) => {
    await useScenario(request, 'workshop');
    await loginTo(page, MODEL, 'threat-models-view');
    await useLanguage(page, 'de');
    await expect(page.getByTestId('threat-transfer-T-02')).toHaveText(
      'Ins Risikoregister übernehmen',
    );
  });
});

test.describe('the origin of a risk in German', () => {
  test('the refusals of an origin and the form from a gap are written in German', async ({
    page,
    request,
  }) => {
    await useScenario(request, 'workshop#risk-origin-gap');
    await loginToNewRisk(page, GAP_SM);
    await useLanguage(page, 'de');
    await expect(page.getByTestId('new-risk-origin')).toContainText('Entstanden aus');
    await expect(page.getByTestId('new-risk-origin')).toContainText(
      'Eine Lücke eines SAMM-Bereichs',
    );
    await expect(page.getByTestId('new-risk-origin-open')).toHaveText('Praxis öffnen');
    await expectNoSeriousViolations(page, 'new risk from a gap (de)');
    await page.goto(newRiskAddress(GAP_ST));
    await expect(page.getByTestId('risk-origin-refused')).toContainText(
      'Daraus ist schon ein Risiko entstanden',
    );
    await expect(page.getByTestId('origin-open-risk')).toHaveText('Risiko R-015 öffnen');
    await expect(page.getByTestId('origin-back')).toHaveText('Zurück zum Register');
    await expectNoSeriousViolations(page, 'new risk origin refused (de)');
  });
});

test('the draft of a risk that cannot be read is told with a retry', async ({ page, request }) => {
  await useScenario(request, 'workshop');
  let refuse = true;
  await page.route(`**${DRAFT_PATH}**`, (route) =>
    refuse
      ? route.fulfill({ status: 503, json: { outcome: 'GIT_UNAVAILABLE' } })
      : route.continue(),
  );
  await loginToIsms(page, newRiskAddress(GAP_SM), 'risks-view');
  const failed = page.getByTestId('reads-failed');
  await expect(failed).toContainText(/The template of the risk from “.+” could not be read\./);
  await expect(failed).toContainText('The Git server cannot be reached.');
  refuse = false;
  await page.getByTestId('reads-retry').click();
  await expect(page.getByTestId('new-document-sheet')).toBeVisible();
  await expect(page.getByTestId('new-risk-origin')).toBeVisible();
});

test('reading the diff of a risk is a read: nothing is written by looking', async ({
  page,
  request,
}) => {
  await useScenario(request, 'workshop');
  await clearActs(request);
  await loginToRiskCompare(page, COMPARED, 'v2', 'v3');
  await expect(page.getByTestId('compare-result')).toBeVisible();
  const reads = sentTo(await acts(request), riskDiffPath(COMPARED));
  expect(reads.every((read) => read.method === 'GET')).toBe(true);
  expect(changes(await acts(request))).toEqual([]);
});
