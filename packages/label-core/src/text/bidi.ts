/**
 * Text-direction controls: what the schema refuses, and what the SVG preview leaves out.
 *
 * Framework-free like the rest of `label-core`, so the preview can use it without the schema,
 * which carries Zod (`schema/labelDocument.ts` explains why the web bundle leaves that out).
 */

/**
 * The Unicode bidirectional controls: the embeddings and overrides U+202A to U+202E, the
 * isolates U+2066 to U+2069 (Unicode Standard Annex #9, "Unicode Bidirectional Algorithm",
 * Table 1, "Explicit Directional Formatting Characters"), and the implicit marks U+200E
 * LEFT-TO-RIGHT MARK, U+200F RIGHT-TO-LEFT MARK and U+061C ARABIC LETTER MARK (the same annex,
 * § 2.6, "Implicit Directional Marks"), read on 2026-12-05.
 *
 * **Refused because they break preview equals print.** The rules read a field as the string it
 * is, and a browser draws the SVG preview through the bidirectional algorithm while PDFKit
 * draws the export in stored order. An ingredient named "whey (\u202Emilk)" was judged to
 * declare milk, which the export does print, while the preview on screen read "whey (.)klim":
 * the person looking at the label saw something the rules never judged. These characters
 * have no use on a label in a left-to-right script, which is all the embedded faces cover.
 *
 * **Not covered:** right-to-left letters themselves, which the bidirectional algorithm also
 * reorders. None of the embedded faces has a glyph for one, so such a label cannot print
 * legibly in either renderer (`docs/WHAT-IS-NOT-CHECKED.md`, "Input limits").
 */
export const BIDI_CONTROL = /[\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/

const BIDI_CONTROLS = new RegExp(BIDI_CONTROL.source, 'g')

/**
 * The text with every bidirectional control removed.
 *
 * **For the SVG preview only.** The editor lays out and judges a draft in the browser without
 * the schema, so a control typed into a field reaches the preview before any save or export
 * refuses it. A browser draws the SVG through the bidirectional algorithm, so the preview
 * showed "whey (.)klim" beside an allergen verdict that had read "milk" (portfolio review,
 * 2026-12-05). Without the controls the preview draws the characters in stored order, which is
 * the order the rules read them in and the order PDFKit draws. Removing them cannot make a
 * rule's match look like more than it is: a control inside a word only ever stops a match.
 */
export function withoutBidiControls(text: string): string {
  return text.replace(BIDI_CONTROLS, '')
}
