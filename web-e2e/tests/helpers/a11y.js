import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

/** The rule sets of the audit: WCAG 2.1 A and AA (AUN-WEB-2). */
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** The impacts that fail the audit; moderate and minor findings are reported only. */
export const FAILING_IMPACTS = ['serious', 'critical'];

/**
 * Audits the page and fails on a violation of impact serious or critical.
 *
 * @param page the page
 * @param view the name of the view, for the message
 */
export async function expectNoSeriousViolations(page, view) {
  // A colour still in transition is sampled half-way and may miss the contrast ratio: the audit waits until no CSS
  // transition runs. Only transitions are awaited, never a CSS animation, because a spinner runs for ever.
  // `document.getAnimations()` lists the running CSS transitions and animations of the document (MDN, Document:
  // getAnimations(), https://developer.mozilla.org/en-US/docs/Web/API/Document/getAnimations), and a transition is a
  // `CSSTransition` (MDN, CSSTransition, https://developer.mozilla.org/en-US/docs/Web/API/CSSTransition).
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            document
              .getAnimations()
              .filter(
                (animation) =>
                  animation instanceof CSSTransition && animation.playState === 'running',
              ).length,
        ),
      { message: `${view}: CSS transitions still running before the audit` },
    )
    .toBe(0);
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const failing = results.violations.filter((violation) =>
    FAILING_IMPACTS.includes(violation.impact),
  );
  for (const violation of results.violations.filter((entry) => !failing.includes(entry))) {
    console.info(`${view}: ${violation.impact} ${violation.id} (${violation.nodes.length})`);
  }
  const summary = failing.map(
    (violation) =>
      `${violation.impact} ${violation.id}: ${violation.help} → ${violation.nodes
        .map((node) => node.target.join(' '))
        .join(', ')}`,
  );
  expect(summary, `${view}: axe violations`).toEqual([]);
}

/**
 * Sets the theme through the stored choice and reloads.
 *
 * @param page the page
 * @param theme `light` or `dark`
 */
export async function useTheme(page, theme) {
  await page.evaluate((value) => window.localStorage.setItem('audit_notary_theme', value), theme);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

/** The target size of a phone control in pixels (AUN-WEB-2), less the rounding of a box. */
export const PHONE_TARGET = 43.5;

/**
 * The viewport of the phone pass of the accessibility sweep, which runs in the `sweeps` project at 390 px with touch
 * emulation (`a11y-sweep.spec.js`, the block `the phone, 390 px`); the Pixel 7 is the device of the `phone` project, which
 * runs `mobile.spec.js` only.
 */
export const PHONE_VIEWPORT = { width: 390, height: 844 };

/**
 * The controls of a page the user can reach: their selector, and the code the browser runs to find the visible ones. A control
 * is visible when it has a box of more than one pixel (the visually hidden text is one pixel) and is not hidden, inert or
 * disabled; a native radio button or checkbox that is drawn by its label counts with the label.
 */
const REACHABLE = `
  a[href], button, input:not([type="hidden"]), select, textarea, summary, audio[controls], video[controls],
  [contenteditable="true"], [tabindex]:not([tabindex="-1"])
`;

/**
 * Runs in the page: the visible, enabled, reachable controls in document order. `window.__sweepControls` keeps the list so
 * that a later call can say which of them has the focus.
 */
function listControls(selector) {
  const controls = [...document.querySelectorAll(selector)].filter((element) => {
    // A control that a group reaches with the arrow keys (the tabs) is out of the order of Tab on purpose.
    if (element.getAttribute('tabindex') === '-1') return false;
    if (element.disabled || element.closest('[inert], [hidden], [aria-hidden="true"]'))
      return false;
    if (element.closest('dialog:not([open])')) return false;
    // Hidden by display, visibility or content-visibility (the content of a closed disclosure).
    if (!element.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
      return false;
    const label =
      element.type === 'radio' || element.type === 'checkbox' ? element.labels?.[0] : null;
    const box = (label ?? element).getBoundingClientRect();
    return box.width > 1 && box.height > 1;
  });
  window.__sweepControls = controls;
  return controls;
}

/**
 * Runs in the page: a short name for a control, for the message of a failing test.
 */
function nameOf(element) {
  const id = element.getAttribute('data-testid');
  const text = (element.getAttribute('aria-label') ?? element.textContent ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  return `${element.tagName.toLowerCase()}${id ? `[${id}]` : ''}${text ? ` "${text.slice(0, 30)}"` : ''}`;
}

/**
 * Waits until the page of a view is drawn: the view, and nothing that still says it loads.
 *
 * @param page the page
 * @param view the test id of the view
 * @param ready the test id of a part that the view draws only after its own request is answered, or undefined; the audit
 * must not run before it is there, or the controls of the part go unchecked
 */
export async function settle(page, view, ready) {
  await expect(page.getByTestId(view).first()).toBeVisible();
  if (ready) await expect(page.getByTestId(ready).first()).toBeVisible();
  await expect(page.locator('main').getByText(/^(Loading…|Wird geladen…)$/)).toHaveCount(0);
  // The shell draws the title of the lens at once; the rest follows the answers of the mock.
  await page.waitForTimeout(150);
}

/**
 * Fails when the page scrolls sideways.
 *
 * @param page the page
 * @param view the name of the view, for the message
 */
export async function expectNoSidewaysScroll(page, view) {
  const overflow = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    body: document.body.scrollWidth - document.documentElement.clientWidth,
  }));
  expect(overflow.page, `${view}: the page scrolls sideways`).toBeLessThanOrEqual(0);
  expect(overflow.body, `${view}: the body is wider than the screen`).toBeLessThanOrEqual(0);
}

/**
 * The controls of the page smaller than a phone target. A link inside a running text is no target of its own (WCAG 2.5.8,
 * exception "inline"), and a control that is only focusable (a region that scrolls) is no target to press.
 *
 * @param page the page
 * @returns the names and the sizes of the controls that are too small
 */
export function smallTargets(page) {
  return page.evaluate(
    ({ selector, limit, listSource, nameSource }) => {
      const list = new Function(`return (${listSource})`)();
      const name = new Function(`return (${nameSource})`)();
      return list(selector)
        .filter((element) => {
          if (element.matches('[tabindex]:not(a, button, input, select, textarea, summary)'))
            return false;
          if (element.matches('.skip')) return false;
          if (element.tagName === 'A' && getComputedStyle(element).display === 'inline') {
            // A link in a running text has a sentence next to it: two words or more between it and the next link or the
            // end of its parent, or a word next to a single link. In a row of links (a navigation, the actions of a
            // group) only separators, or a word like "or", stand between the links, so every link is a target.
            const parent = element.parentElement;
            const nodes = [...(parent?.childNodes ?? [])];
            const place = nodes.indexOf(element);
            const side = (step) => {
              let text = '';
              for (let at = place + step; at >= 0 && at < nodes.length; at += step) {
                if (nodes[at].nodeName === 'A') break;
                text += nodes[at].textContent;
              }
              return text.match(/\p{L}+/gu)?.length ?? 0;
            };
            const links = parent?.querySelectorAll('a').length ?? 0;
            const around = Math.max(side(-1), side(1));
            if (around >= 2 || (links === 1 && around >= 1)) return false;
          }
          return true;
        })
        .map((element) => {
          const label =
            element.type === 'radio' || element.type === 'checkbox' ? element.labels?.[0] : null;
          const box = (label ?? element).getBoundingClientRect();
          return {
            name: name(element),
            width: Math.round(box.width),
            height: Math.round(box.height),
          };
        })
        .filter((entry) => entry.width < limit || entry.height < limit);
    },
    {
      selector: REACHABLE,
      limit: PHONE_TARGET,
      listSource: listControls.toString(),
      nameSource: nameOf.toString(),
    },
  );
}

/**
 * Walks the page with the Tab key and reports what the keyboard finds: every stop with its place in the document and whether
 * it shows a focus ring, and the controls that no stop reached. A radio button stands for its group, as the browser has it.
 *
 * The walk starts where the focus stands: at the top of a page that nothing holds the focus of, and behind the control
 * that holds it otherwise, so the controls before that one are not reached (the control tests of `a11y-sweep.spec.js`,
 * _the keyboard walk_, assert both). A step of a row that uses a control of the page (it chooses a tag, opens a picker)
 * leaves the focus in it; for such a row the walk is started from the top (`fromTop`), or it would begin behind that
 * control for the pass's own act.
 *
 * @param page the page
 * @param options `fromTop` starts the walk at the top of the page, wherever the focus stands
 * @returns `{ stops, missed, positive, end, jump, total }`: the stops in order (`index` is the place in the document order of the controls,
 * -1 for a stop that is no listed control), the names of the controls that were not reached, and the names of the controls
 * that put themselves in front of the order with a positive tabindex, why the walk ended (`browser`, `wrapped`, `jumped`, `stuck` or
 * `limit`), the control a jump went to and the number of listed controls
 */
export async function walkWithTab(page, { fromTop = false } = {}) {
  const total = await page.evaluate(
    ({ selector, listSource, top }) => {
      const list = new Function(`return (${listSource})`)();
      document.activeElement?.blur?.();
      if (top) {
        // After the blur the Tab key still goes on from where the focus was (the control test "starts behind the control
        // that holds the focus" asserts it). Chrome moves a start point that is removed from the document to its parent
        // (https://developer.chrome.com/blog/focus-start-point: "if the element which was the focus start point is
        // removed from the DOM, its parent becomes the focus start point"), so a start point put into the body and
        // removed again leaves the body; that the next Tab then reaches the first control is asserted by the control test
        // "starts at the top when asked".
        const start = document.createElement('span');
        start.tabIndex = -1;
        document.body.prepend(start);
        start.focus();
        start.remove();
      }
      return list(selector).length;
    },
    { selector: REACHABLE, listSource: listControls.toString(), top: fromTop },
  );
  const stops = [];
  // Why the walk ended: `browser` (the focus left the page), `wrapped` (it went back to the first control), `jumped` (it went back to another control), `stuck` (ten presses on one
  // control) or `limit` (the presses ran out).
  let end = 'limit';
  let jump = '';
  // A date field has three stops, so the round can need more presses than there are controls.
  for (let press = 0; press < Math.min(total * 3 + 10, 600); press += 1) {
    await page.keyboard.press('Tab');
    const stop = await page.evaluate(
      ({ nameSource }) => {
        const name = new Function(`return (${nameSource})`)();
        const element = document.activeElement;
        if (!element || element === document.body) return { body: true };
        const probe = document.createElement('i');
        const colours = ['--color-brand', '--color-rail-focus'].map((token) => {
          probe.style.color = `var(${token})`;
          document.body.append(probe);
          const value = getComputedStyle(probe).color;
          probe.remove();
          return value;
        });
        const ringOf = (candidate) => {
          const style = getComputedStyle(candidate);
          const shadow = colours.some((colour) => style.boxShadow.includes(colour));
          const outline =
            style.outlineStyle !== 'none' &&
            parseFloat(style.outlineWidth) > 0 &&
            !/rgba\(0, 0, 0, 0\)|transparent/.test(style.outlineColor);
          return shadow || outline;
        };
        // A native control that a label draws shows its ring on the label. A control inside a field that draws its ring
        // around the whole field (the combobox, whose box holds the chips and the input) shows it on that frame, which
        // says so with `data-focus-frame`; the frame must show the same ring as any control.
        const frame = element.closest('[data-focus-frame]');
        const ring =
          ringOf(element) ||
          (element.labels?.[0] ? ringOf(element.labels[0]) : false) ||
          ((element.type === 'radio' || element.type === 'checkbox') &&
            !!element.closest('label') &&
            ringOf(element.closest('label'))) ||
          (frame ? ringOf(frame) : false);
        return {
          body: false,
          index: (window.__sweepControls ?? []).indexOf(element),
          name: name(element),
          ring,
          name_: element.getAttribute('name') ?? '',
          type: element.type ?? '',
        };
      },
      { nameSource: nameOf.toString() },
    );
    // After the last control the focus goes to the browser (or stays, in a headless one): the walk is one round, and a
    // control with parts (a date with a time has seven stops) keeps the focus for a few presses only. A trap shows as controls that are not reached.
    const before = stops.at(-1);
    if (stop.body && stops.length > 0) {
      end = 'browser';
      break;
    }
    if (before && !before.body && stop.index >= 0 && stop.index < before.index) {
      // Only the way back to the first control is the end of a round; a jump to any other control is a loop.
      end = stop.index === stops[0]?.index ? 'wrapped' : 'jumped';
      jump = stop.name;
      break;
    }
    const run = stops.slice(-10);
    if (run.length === 10 && run.every((other) => other.index === stop.index && stop.index >= 0)) {
      end = 'stuck';
      break;
    }
    stops.push(stop);
  }
  const reached = new Set(stops.filter((stop) => !stop.body).map((stop) => stop.index));
  const groups = new Set(stops.filter((stop) => stop.type === 'radio').map((stop) => stop.name_));
  const missed = await page.evaluate(
    ({ reachedIndexes, radioGroups, nameSource }) => {
      const name = new Function(`return (${nameSource})`)();
      return (window.__sweepControls ?? [])
        .map((element, index) => ({ element, index }))
        .filter(({ element, index }) => {
          if (reachedIndexes.includes(index)) return false;
          return !(
            element.type === 'radio' && radioGroups.includes(element.getAttribute('name') ?? '')
          );
        })
        .map(({ element }) => name(element));
    },
    { reachedIndexes: [...reached], radioGroups: [...groups], nameSource: nameOf.toString() },
  );
  const positive = await page.evaluate(() =>
    [...document.querySelectorAll('[tabindex]')]
      .filter((element) => Number(element.getAttribute('tabindex')) > 0)
      .map((element) => element.tagName.toLowerCase()),
  );
  return { stops, missed, positive, end, jump, total };
}

/**
 * What holds the focus of the page: nothing on a page that was only visited, the control a person or a step used, or an
 * element the page focused by itself (a heading it moved the focus to).
 *
 * @param page the page
 * @returns the element that holds the focus, as its tag, its test id and the start of its text; `''` when nothing does
 */
export function focusHolder(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return '';
    const testId = element.getAttribute('data-testid');
    const text = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30);
    return `${element.tagName.toLowerCase()}${testId ? `[${testId}]` : ''} "${text}"`;
  });
}

/**
 * Fails when the keyboard does not walk the page well: every control is reached, in the order of the document, each with a
 * visible focus ring, and the focus never sticks.
 *
 * @param page the page
 * @param view the name of the view, for the message
 * @param options `fromTop` for a page on which a step of the pass used a control before the walk (`walkWithTab`)
 */
export async function expectKeyboardWalk(page, view, options) {
  const { stops, missed, positive, end, jump, total } = await walkWithTab(page, options);
  const real = stops.filter((stop) => !stop.body);
  expect(positive, `${view}: a positive tabindex puts a control in front of the order`).toEqual([]);
  const last = real.slice(-3).map((stop) => `${stop.index} ${stop.name}`);
  expect(
    missed,
    `${view}: controls the Tab key does not reach (${real.length} stops, the last: ${last.join(' | ')})`,
  ).toEqual([]);
  // The end of the walk: the focus leaves the page or goes back to the start, or, in a headless browser that does not hand the
  // focus to its chrome, it stays on the last control. It stays anywhere else when a control holds it (a trap), and the presses
  // never run out on a page whose controls all have stops.
  expect(end, `${view}: the focus goes back to ${jump}, not to the first control`).not.toBe(
    'jumped',
  );
  expect(end, `${view}: the walk ended because the presses ran out`).not.toBe('limit');
  if (end === 'stuck') {
    expect(
      real.at(-1)?.index,
      `${view}: the focus sticks on a control that is not the last one`,
    ).toBeGreaterThanOrEqual(total - 1);
  }
  const indexes = real.map((stop) => stop.index).filter((index) => index >= 0);
  expect(indexes, `${view}: the order of the Tab key is the order of the document`).toEqual(
    [...indexes].sort((a, b) => a - b),
  );
  // A control with parts (a date) has several stops; the ring is on the control when one of them shows it.
  const ringed = new Set(real.filter((stop) => stop.ring).map((stop) => stop.index));
  expect(
    real
      .filter((stop) => !stop.ring && !(stop.index >= 0 && ringed.has(stop.index)))
      .map((stop) => stop.name),
    `${view}: controls with no visible focus ring`,
  ).toEqual([]);
}

/**
 * The motion that is running or declared on the page: animations and transitions with a duration, smooth scrolling, and
 * animated SVG. For a page that asked for reduced motion (`prefers-reduced-motion: reduce`) the list is empty.
 *
 * @param page the page
 * @returns the descriptions of the motion
 */
export function motionOnPage(page) {
  return page.evaluate(() => {
    const found = [];
    const seconds = (list) =>
      list.split(',').map((value) => parseFloat(value) * (value.trim().endsWith('ms') ? 0.001 : 1));
    const name = (element) =>
      `${element.tagName.toLowerCase()}${element.getAttribute('data-testid') ? `[${element.getAttribute('data-testid')}]` : ''}${typeof element.className === 'string' && element.className ? `.${element.className.split(' ')[0]}` : ''}`;
    for (const element of document.querySelectorAll('*')) {
      for (const pseudo of [null, '::before', '::after']) {
        const style = getComputedStyle(element, pseudo);
        if (
          style.animationName !== 'none' &&
          Math.max(...seconds(style.animationDuration)) > 0.001
        ) {
          found.push(
            `${name(element)}${pseudo ?? ''}: animation ${style.animationName} ${style.animationDuration}`,
          );
        }
        if (
          style.transitionProperty !== 'none' &&
          Math.max(...seconds(style.transitionDuration)) > 0.001
        ) {
          found.push(
            `${name(element)}${pseudo ?? ''}: transition ${style.transitionProperty} ${style.transitionDuration}`,
          );
        }
      }
      if (getComputedStyle(element).scrollBehavior === 'smooth')
        found.push(`${name(element)}: smooth scrolling`);
    }
    for (const animated of document.querySelectorAll(
      'animate, animateTransform, animateMotion, set',
    )) {
      found.push(`${name(animated)}: animated SVG`);
    }
    for (const animation of document.getAnimations()) {
      if (animation.playState === 'running') {
        found.push(
          `running animation ${animation.animationName ?? animation.transitionProperty ?? animation.id}`,
        );
      }
    }
    return found;
  });
}
