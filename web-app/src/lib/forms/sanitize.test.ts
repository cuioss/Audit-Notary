import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import { declarationsOf, rulesOf, styleOf } from '../test/styles';
import RenderedHtml from './RenderedHtml.svelte';
import {
  headingLevel,
  safeHref,
  sanitizeHtml,
  shiftHeading,
  SHORT_WORD_CHARACTERS,
  holdsShortWord,
  type SafeElement,
  type SafeNode,
} from './sanitize';
import { useProfile } from './testkit';

describe('the heading offset of a preview (UA-099)', () => {
  it('reads the level of a heading the allow-list keeps, and of nothing else', () => {
    expect(['h2', 'h3', 'h6'].map(headingLevel)).toEqual([2, 3, 6]);
    expect(['h1', 'h7', 'p', 'th'].map(headingLevel)).toEqual([null, null, null, null]);
  });

  it('moves a heading down by the offset, never below h6, and leaves every other element', () => {
    expect(shiftHeading('h2', 2)).toBe('h4');
    expect(shiftHeading('h3', 2)).toBe('h5');
    expect(shiftHeading('h5', 2)).toBe('h6');
    expect(shiftHeading('h6', 3)).toBe('h6');
    expect(shiftHeading('h2', 0)).toBe('h2');
    expect(shiftHeading('p', 2)).toBe('p');
  });

  it('draws the headings of a rendering lower, keeping the level of the source for their size', () => {
    const nodes = sanitizeHtml('<h2>Decision</h2><p>Text</p><h3>Why</h3>');
    const { container } = render(RenderedHtml, { nodes, headingOffset: 2 });
    const headings = [...container.querySelectorAll('h2, h3, h4, h5, h6')];
    expect(headings.map((heading) => heading.tagName)).toEqual(['H4', 'H5']);
    expect(headings.map((heading) => heading.getAttribute('data-level'))).toEqual(['2', '3']);
  });

  it('sizes every heading by the level of its source, so two levels drawn as h6 stay apart', () => {
    const nodes = sanitizeHtml('<h2>A</h2><h3>B</h3><h4>C</h4><h5>D</h5><h6>E</h6>');
    const { container } = render(RenderedHtml, { nodes, headingOffset: 2 });
    const headings = [...container.querySelectorAll('h2, h3, h4, h5, h6')];
    expect(headings.map((heading) => heading.tagName)).toEqual(['H4', 'H5', 'H6', 'H6', 'H6']);
    // jsdom applies no scoped style: each heading is matched against the rules that set a size.
    const sized = rulesOf(styleOf('forms/RenderedHtml.svelte'))
      .filter((rule) => rule.declarations['font-size'])
      .map((rule) => ({
        selector: rule.selector.replace(/:global\(([^)]*)\)/g, '$1'),
        size: rule.declarations['font-size'],
      }));
    const sizes = headings.map((heading) => {
      const matching = sized.filter((rule) => heading.matches(rule.selector));
      expect(matching, heading.textContent ?? '').toHaveLength(1);
      return matching[0].size;
    });
    expect(sizes).toEqual([
      'var(--text-xl)',
      'var(--text-lg)',
      'var(--text-md)',
      'var(--text-base)',
      'var(--text-sm)',
    ]);
  });

  it('keeps the headings as they are without an offset', () => {
    const nodes = sanitizeHtml('<h2>Decision</h2>');
    const { container } = render(RenderedHtml, { nodes });
    expect(container.querySelector('h2')).toHaveTextContent('Decision');
  });
});

describe('a cell of a rendered table keeps a short word whole (the report preview on a phone)', () => {
  const FILE = 'forms/RenderedHtml.svelte';

  /** @returns the cells of the first row of some HTML as the sanitiser leaves them */
  function cellsOf(html: string): SafeElement[] {
    const found: SafeElement[] = [];
    const visit = (node: SafeNode): void => {
      if (node.type !== 'element') return;
      if (node.tag === 'th' || node.tag === 'td') found.push(node);
      else node.children.forEach(visit);
    };
    sanitizeHtml(html).forEach(visit);
    return found;
  }

  it('knows a cell that holds one word of at most nine characters, whatever marks it up', () => {
    const cells = cellsOf(
      '<table><tbody><tr><td>Reference</td><td><strong>MISSED</strong></td><td> Sent </td><td>Recipients</td><td>not sent</td><td></td><td>NIS2 <em>early</em></td></tr></tbody></table>',
    );
    expect(cells.map(holdsShortWord)).toEqual([true, true, true, false, false, false, false]);
    expect(SHORT_WORD_CHARACTERS).toBe(9);
  });

  it('counts the characters of a word as a person reads them, not as UTF-16 units', () => {
    const [nine, ten] = cellsOf(
      '<table><tbody><tr><td>𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ</td><td>𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍</td></tr></tbody></table>',
    );
    expect(holdsShortWord(nine)).toBe(true);
    expect(holdsShortWord(ten)).toBe(false);
  });

  it('marks such a cell in the page and no other, and adds no style of its own', () => {
    const nodes = sanitizeHtml(
      '<table><thead><tr><th>Notice</th><th>Reference</th></tr></thead><tbody><tr><td>NIS2 early warning</td><td><strong>MISSED</strong></td></tr></tbody></table>',
    );
    const { container } = render(RenderedHtml, { nodes });
    const marked = [...container.querySelectorAll('[data-word]')].map((cell) => cell.textContent);
    expect(marked).toEqual(['Notice', 'Reference', 'MISSED']);
    expect(container.querySelectorAll('th, td')).toHaveLength(4);
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('does not break a marked cell, and breaks it like every word where the table does not fit', () => {
    expect(declarationsOf(FILE, '.asciidoc__rendered :global([data-word])')).toEqual({
      'white-space': 'nowrap',
    });
    expect(declarationsOf(FILE, '.asciidoc__rendered :global([data-tight] [data-word])')).toEqual({
      'white-space': 'normal',
    });
    // The rule that gives the words up stands after the rule that keeps them: the same weight would not decide.
    const selectors = rulesOf(styleOf(FILE)).map((rule) => rule.selector);
    expect(
      selectors.indexOf('.asciidoc__rendered :global([data-tight] [data-word])'),
    ).toBeGreaterThan(selectors.indexOf('.asciidoc__rendered :global([data-word])'));
  });

  it('sets the cells of a narrow record in the smallest step for running text, never below it', () => {
    const narrow = rulesOf(styleOf(FILE)).filter((rule) => rule.within !== null);
    expect(narrow).toHaveLength(2);
    expect(narrow[0].within).toContain('sheet');
    expect(narrow[0].within).toContain('20rem');
    expect(narrow[0].declarations['font-size']).toBe('var(--text-xs)');
    expect(narrow[0].declarations['line-height']).toBe('var(--line-height-xs)');
    // Every size of the rendering is a step of the scale: no size is computed from a width.
    for (const rule of rulesOf(styleOf(FILE))) {
      const size = rule.declarations['font-size'];
      if (size !== undefined) expect(size).toMatch(/^var\(--text-[a-z0-9]+\)$/);
    }
  });
});

describe('the room between the columns of a table in a narrow record', () => {
  const FILE = 'forms/RenderedHtml.svelte';

  it('is half the room of a wider record, in the floor of a cell as well, so five short headers stand whole', () => {
    // The width of a word differs between browsers: measured in Chromium on Linux, the five headers of a table of notices
    // need 267 px of a record of 262 px with the wider gap, and 259 px in Chromium on macOS (mobile.spec.js asserts the
    // table in the browser). The narrower gap is what leaves them room in both.
    const wide = declarationsOf(FILE, '.asciidoc__rendered :global(th), .asciidoc__rendered :global(td)');
    expect(wide?.['padding-inline']).toBe('0 var(--space-2)');
    expect(wide?.['min-inline-size']).toBe('calc(7ch + var(--space-2))');
    const [cells, last] = rulesOf(styleOf(FILE)).filter((rule) => rule.within !== null);
    expect(cells.declarations['padding-inline-end']).toBe('var(--space-1)');
    expect(cells.declarations['min-inline-size']).toBe('calc(4ch + var(--space-1))');
    // The last column keeps no room after it: the rule of the narrow record stands later than the one outside it.
    expect(last.selector).toContain(':last-child');
    expect(last.within).toBe(cells.within);
    expect(last.declarations).toEqual({ 'padding-inline-end': '0' });
  });
});

/** @returns the nodes as a compact string for comparison */
function show(nodes: SafeNode[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return node.text;
      const attrs = Object.entries(node.attrs)
        .map(([name, value]) => ` ${name}="${value}"`)
        .join('');
      return `<${node.tag}${attrs}>${show(node.children)}</${node.tag}>`;
    })
    .join('');
}

describe('the allow-list of the preview (AUN-WEB-4, AsciiDoc Preview)', () => {
  it('keeps what the allow-list names', () => {
    expect(
      show(
        sanitizeHtml(
          '<h2>Decision</h2><div><p>We <strong>agree</strong>, <em>see</em> <code>ops/keys</code></p></div><ul><li>a</li></ul>',
        ),
      ),
    ).toBe(
      '<h2>Decision</h2><div><p>We <strong>agree</strong>, <em>see</em> <code>ops/keys</code></p></div><ul><li>a</li></ul>',
    );
  });

  it('keeps the void elements empty and the attributes of tables and lists', () => {
    expect(show(sanitizeHtml('<p>a<br>b</p><hr><ol start="3"><li>x</li></ol>'))).toBe(
      '<p>a<br></br>b</p><hr></hr><ol start="3"><li>x</li></ol>',
    );
    expect(
      show(
        sanitizeHtml(
          '<table><tbody><tr><th scope="col" colspan="2" style="x">h</th><td rowspan="2" colspan="9999" scope="row">c</td></tr></tbody></table>',
        ),
      ),
    ).toBe(
      '<table><tbody><tr><th colspan="2" scope="col">h</th><td rowspan="2">c</td></tr></tbody></table>',
    );
    expect(show(sanitizeHtml('<ol start="x"><li>1</li></ol>'))).toBe('<ol><li>1</li></ol>');
  });

  it('drops script, style, iframe, form, svg and image with everything inside them', () => {
    const html =
      '<p>a</p><script>alert(1)</script><style>p{}</style><iframe src="https://evil.invalid"></iframe>' +
      '<form action="x"><input name="y">text</form><svg><script>alert(2)</script></svg><img src="x" onerror="alert(3)">' +
      '<object data="x">o</object><template><p>t</p></template><!-- c --><p>b</p>';
    expect(show(sanitizeHtml(html))).toBe('<p>a</p><p>b</p>');
  });

  it('removes every attribute that is not named: class, id, style and the handlers', () => {
    expect(
      show(
        sanitizeHtml(
          '<h2 onclick="alert(1)" class="x" id="y" style="position:fixed" data-x="1">T</h2>' +
            '<div class="paragraph" style="a"><p onmouseover="b">x</p></div>',
        ),
      ),
    ).toBe('<h2>T</h2><div><p>x</p></div>');
  });

  it('keeps a link to https, http, mailto or a fragment, with rel and no target, and unwraps the rest', () => {
    const html =
      '<a href="https://example.org/doc" target="_blank" onclick="x">good</a> ' +
      '<a href="http://example.org">http</a> <a href="mailto:a@example.org">mail</a> <a href="#section">fragment</a> ' +
      '<a href="javascript:alert(1)">js</a> <a href="  JaVa\nScRiPt:alert(1)">js2</a> <a href="data:text/html,x">data</a> ' +
      '<a href="//evil.invalid">proto</a> <a href="relative/path">rel</a> <a>none</a> <a href="">empty</a>';
    expect(show(sanitizeHtml(html))).toBe(
      '<a href="https://example.org/doc" rel="noopener noreferrer">good</a> ' +
        '<a href="http://example.org" rel="noopener noreferrer">http</a> ' +
        '<a href="mailto:a@example.org" rel="noopener noreferrer">mail</a> ' +
        '<a href="#section" rel="noopener noreferrer">fragment</a> js js2 data proto rel none empty',
    );
  });

  it('replaces an element it does not know by its content', () => {
    expect(show(sanitizeHtml('<section><h1>Top</h1><font>in</font></section>'))).toBe('Topin');
  });

  it('cuts off what nests deeper than it draws, and answers nothing for nothing', () => {
    const deep = '<div>'.repeat(40) + 'x' + '</div>'.repeat(40);
    expect(show(sanitizeHtml(deep))).not.toContain('x');
    expect(sanitizeHtml('')).toEqual([]);
  });

  it('cuts down the hostile answer of the workshop profile to its harmless part', async () => {
    const kit = useProfile('workshop#preview-hostile');
    const answer = await kit.client.renderAsciiDoc('anything');
    const shown = show(sanitizeHtml(answer.html));
    expect(shown).toContain('<h2>Decision</h2>');
    expect(shown).toContain('<strong>bold</strong>');
    expect(shown).toContain(
      '<a href="https://example.org/doc" rel="noopener noreferrer">good link</a>',
    );
    expect(shown).toContain('<a href="#section" rel="noopener noreferrer">fragment</a>');
    expect(shown).toContain('<td colspan="2">cell</td>');
    for (const forbidden of [
      'script',
      'alert',
      'javascript',
      'data:',
      'iframe',
      'img',
      'form',
      'svg',
      'style',
      'onclick',
      'tracker',
    ]) {
      expect(shown, forbidden).not.toContain(forbidden);
    }
  });
});

describe('the allow-list against the tricks of the mutation XSS', () => {
  const hostile: Record<string, string> = {
    noscript: '<noscript><p title="</noscript><img src=x onerror=alert(1)>">t</p></noscript>',
    'svg style': '<svg><style><img src=x onerror=alert(1)></style></svg>',
    'math mglyph':
      '<math><mtext><table><mglyph><style><!--</style><img title="--&gt;&lt;img src=1 onerror=alert(1)&gt;">',
    'form nesting':
      '<form><math><mtext></form><form><mglyph><svg><mtext><style><path id="</style><img onerror=alert(1) src>">',
    'entity scheme': '<a href="&#106;avascript&colon;alert(1)">x</a>',
    'tab in scheme': '<a href="java&Tab;script:alert(1)">x</a>',
    'data url': '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
    'external image':
      '<p><img src="https://tracker.invalid/pixel.gif"><picture><source srcset="x"></picture></p>',
    'base and meta':
      '<base href="https://evil.invalid/"><meta http-equiv="refresh" content="0;url=x">',
    'event on link': '<a href="https://example.org" onfocus="alert(1)" autofocus>x</a>',
    'style attribute': '<p style="background:url(https://tracker.invalid/x)">x</p>',
    'unknown element':
      '<x-evil onclick="alert(1)">in</x-evil><details open ontoggle="alert(1)">d</details>',
    comment: '<!--><img src=x onerror=alert(1)>-->',
    listing: '<listing><xmp><img src=x onerror=alert(1)></xmp></listing>',
  };

  /** @returns every element of the nodes, deep */
  function elements(nodes: SafeNode[]): SafeElement[] {
    return nodes.flatMap((node) =>
      node.type === 'element' ? [node, ...elements(node.children)] : [],
    );
  }

  it.each(Object.entries(hostile))(
    'turns %s into elements of the allow-list and harmless text',
    (_name, html) => {
      for (const element of elements(sanitizeHtml(html))) {
        expect([
          'img',
          'svg',
          'style',
          'math',
          'script',
          'noscript',
          'form',
          'details',
        ]).not.toContain(element.tag);
        for (const [name, value] of Object.entries(element.attrs)) {
          expect(['href', 'rel', 'colspan', 'rowspan', 'scope', 'start']).toContain(name);
          if (name === 'href') expect(value).toMatch(/^(https?:|mailto:|#)/);
        }
      }
    },
  );
});

describe('the address of a link', () => {
  it('strips what a browser ignores in a scheme before it reads the scheme', () => {
    expect(safeHref('https://example.org')).toBe('https://example.org');
    expect(safeHref('  https://exa mple.org ')).toBe('https://exa mple.org');
    expect(safeHref('\u0001 https://example.org/my\tfile\n')).toBe('https://example.org/myfile');
    expect(safeHref('\u0001javascript:alert(1)')).toBeNull();
    expect(safeHref('java script:alert(1)')).toBeNull();
    expect(safeHref('java\tscript:alert(1)')).toBeNull();
    expect(safeHref('')).toBeNull();
    expect(safeHref('#')).toBe('#');
  });
});
