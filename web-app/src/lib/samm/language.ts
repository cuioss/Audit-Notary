/**
 * The language of a model text beside the language of the interface.
 *
 * The SAMM model is shown in the installation's content language, whatever language the interface shows, so a page can
 * hold texts of two languages. A text in another language than the page carries its own `lang`, so that assistive
 * technology reads it in its language (WCAG 2.2 SC 3.1.2 Language of Parts,
 * https://www.w3.org/TR/WCAG22/#language-of-parts). `lang` sets the language of an element's contents and of its text
 * attributes (HTML Living Standard, _The lang and xml:lang attributes_,
 * https://html.spec.whatwg.org/multipage/dom.html#the-lang-and-xml:lang-attributes), so it goes on the element that shows
 * the model text on its own, never on one that carries an interface sentence as `title` or `aria-label`.
 */

/**
 * @param textLanguage the language of the text, the model's `language`
 * @param interfaceLanguage the language the interface shows
 * @returns the language to set as `lang` when the two differ, otherwise `undefined`, so no attribute is drawn
 */
export function bindingLang(textLanguage: string, interfaceLanguage: string): string | undefined {
  return textLanguage && textLanguage !== interfaceLanguage ? textLanguage : undefined;
}
