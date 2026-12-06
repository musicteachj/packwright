/**
 * Characters that draw as nothing: what the schema removes from every field, and what the editor
 * removes from a draft before it is laid out, judged or saved.
 *
 * Framework-free like the rest of `label-core`, so the editor's store and the renderer can use it
 * without the schema, which carries Zod (`schema/labelDocument.ts` explains why the web bundle
 * leaves that out).
 *
 * **The set is Unicode's Default_Ignorable_Code_Point property**, "for programmatic
 * determination of default ignorable code points", generated from "Other_Default_Ignorable_Code_Point
 * + Cf (Format characters) + Variation_Selector", less white space and the format characters
 * "that should be visible" (Unicode Standard Annex #44, Unicode 18.0.0, revision 38, § 5.3,
 * Table 9, read from unicode.org on 2026-12-05). Such a character "usually ... should not be
 * displayed with a visible fallback glyph, but instead simply not be rendered at all" (The Unicode
 * Standard, Version 18.0, § 5.3, "Default Ignorable Code Points", read the same day). It holds
 * the text-direction controls and marks (Unicode Standard Annex #9, revision 52, §§ 2.1 to 2.6),
 * the zero-width characters, the soft hyphen, the byte order mark, the variation selectors and
 * the combining grapheme joiner. All are listed in `docs/SOURCES.md`.
 *
 * **Why they are removed: a label must read the way it was judged.** Three failures, all found by
 * the portfolio review of 2026-12-05:
 * - A browser draws the SVG preview through the bidirectional algorithm, while PDFKit draws the
 *   export and the rules read the string in stored order. An ingredient named
 *   "whey (\u202Emilk)" was judged to declare milk, which the export does print, while the
 *   preview read "whey (.)klim".
 * - A rule that bounds a word by "anything not a letter or digit" counted an invisible character
 *   as a boundary. "May contain egg\u200Bplant" was judged to name egg, while both renderers draw
 *   "eggplant": a false clearance. A variation selector, U+FE0F, did the same while outside the
 *   first set chosen (general category Cf), which is why the set is this property.
 * - A field holding only invisible characters is blank to a reader and drawn as nothing, but not
 *   blank to `trim`, so a rule asking whether the field was filled in could clear it.
 *
 * None of them has a use on a label in the scripts the embedded faces cover.
 */
const INVISIBLE = /\p{Default_Ignorable_Code_Point}/gu

/**
 * The text with every invisible character written as a visible marker, `<U+202E>`.
 *
 * **For a finding's quote.** The one string the rules see as written is a printed Digital Link,
 * where an invisible character is the defect: removed, the quote hid what was wrong; left in, a
 * direction override reordered the rest of the message on screen, and a tag character could
 * carry text nobody can see into an assistant's context through `/mcp` (portfolio review,
 * 2026-12-05). Shown, the defect is visible and nothing hidden travels.
 */
export function withInvisibleCharactersShown(text: string): string {
  return text.replace(
    INVISIBLE,
    (character) => `<U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}>`,
  )
}

/** The text with every invisible character removed. */
export function withoutInvisibleCharacters(text: string): string {
  return text.replace(INVISIBLE, '')
}

/**
 * A copy of a document with every string in it, however deep, passed through
 * `withoutInvisibleCharacters`. Arrays and plain objects are copied; anything else is kept as it is.
 *
 * **For the editor.** The schema cleans what is saved, exported or sent to `check_label`, but the
 * editor lays out and judges a draft in the browser without it, so a character typed or pasted
 * into a field reached the preview and every rule first. Cleaning the draft once, where it is
 * handed to layout, the rules and the save, puts all three on the text the server will hold.
 */
export function withoutInvisibleCharactersIn<T>(value: T): T {
  if (typeof value === 'string') return withoutInvisibleCharacters(value) as T
  if (Array.isArray(value))
    return value.map((item: unknown) => withoutInvisibleCharactersIn(item)) as T
  if (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, withoutInvisibleCharactersIn(item)]),
    ) as T
  }
  return value
}

/**
 * What `String.prototype.trim` removes, less U+FEFF: ECMAScript's WhiteSpace (tab, vertical tab,
 * form feed, the space separators Zs, and U+FEFF) and LineTerminator (line feed, carriage
 * return, U+2028, U+2029), ECMA-262 §§ 12.2 and 12.3.
 *
 * Not Unicode's White_Space property, which a first version used: it adds U+0085, a C1 control
 * that `trim` keeps, so a link ending in one was trimmed clean and cleared (portfolio review,
 * 2026-12-05).
 */
const TRIMMED = /[\t\n\v\f\r\p{Zs}\u2028\u2029]/u

/**
 * The text without white space at either end, as `String.prototype.trim` would leave it except
 * that a byte order mark, U+FEFF, is kept.
 *
 * `trim` removes U+FEFF, and a printed Digital Link that began with one was trimmed clean before
 * its rule could report it, so a QR Code no resolver parses was cleared (portfolio review,
 * 2026-12-05). A loop rather than an anchored pattern, which backtracks on a long run of spaces
 * that does not reach the end.
 */
export function trimWhiteSpace(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && TRIMMED.test(text[start]!)) start++
  while (end > start && TRIMMED.test(text[end - 1]!)) end--
  return text.slice(start, end)
}
